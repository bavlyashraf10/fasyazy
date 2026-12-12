// Fasyazy sync — pulls fixtures, live scores, first scorers and squads from ESPN's public site API
// and stores them in the database. Called only by pg_cron (header x-cron must match the cron secret).
//   ?mode=fixtures  every few hours: next 3 weeks of fixtures + league teams + squads for upcoming games
//   ?mode=live      every 2 minutes while a game match is on: scores, clock, first scorer, points
import { createClient } from "jsr:@supabase/supabase-js@2";

const LEAGUES = ["uefa.champions", "eng.1", "esp.1"];
const BASE = "https://site.api.espn.com/apis/site/v2/sports/soccer";
const TRACKED = new Set([83, 86, 363, 360, 382, 359, 364]);

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

type Json = any;
const UA = { "User-Agent": "Mozilla/5.0 (Fasyazy friends league)", "Accept": "application/json" };

async function getJSON(url: string): Promise<Json | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: UA });
      if (r.ok) return await r.json();
      if (r.status === 400 || r.status === 404) return null;
    } catch (_) { /* retry */ }
  }
  return null;
}

async function pool<T, R>(items: T[], size: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k]); }
  }));
  return out;
}

function ymd(d: Date) {
  return d.toISOString().slice(0, 10).replaceAll("-", "");
}

function mapStatus(st: Json): string {
  const name: string = st?.type?.name ?? "";
  const state: string = st?.type?.state ?? "pre";
  if (name.includes("POSTPONED") || name.includes("DELAYED") || name.includes("SUSPENDED")) return "postponed";
  if (name.includes("CANCELED") || name.includes("ABANDONED")) return "cancelled";
  if (state === "in") return "live";
  if (state === "post") return st?.type?.completed ? "finished" : "postponed";
  return "scheduled";
}

function clockOf(st: Json, status: string): string | null {
  if (status !== "live") return null;
  const name: string = st?.type?.name ?? "";
  if (name.includes("HALFTIME")) return "HT";
  return st?.displayClock ?? null;
}

function hex(c?: string) {
  return c && /^[0-9A-Fa-f]{6}$/.test(c) ? "#" + c : null;
}

type Parsed = { matches: Json[]; teams: Map<number, Json>; comps: Map<string, Json> };

function parseScoreboard(league: string, d: Json, out: Parsed) {
  const lg = d?.leagues?.[0];
  if (lg?.logos?.[0]?.href) out.comps.set(league, { slug: league, logo_url: lg.logos[0].href });
  for (const e of d?.events ?? []) {
    const c = e.competitions?.[0];
    if (!c) continue;
    const home = c.competitors?.find((x: Json) => x.homeAway === "home");
    const away = c.competitors?.find((x: Json) => x.homeAway === "away");
    if (!home || !away) continue;
    for (const side of [home, away]) {
      const t = side.team;
      out.teams.set(Number(t.id), {
        id: Number(t.id), name_en: t.displayName, short_en: t.shortDisplayName ?? null,
        abbr: t.abbreviation ?? null, crest_url: t.logo ?? null, color: hex(t.color),
      });
    }
    const status = mapStatus(e.status);
    const goals = (c.details ?? [])
      .filter((g: Json) => g.scoringPlay && !g.ownGoal && !g.shootout && g.athletesInvolved?.length)
      .sort((a: Json, b: Json) => (a.clock?.value ?? 0) - (b.clock?.value ?? 0));
    const first = goals[0]?.athletesInvolved?.[0];
    const started = status === "live" || status === "finished";
    out.matches.push({
      id: Number(e.id), comp: league,
      home_team_id: Number(home.team.id), away_team_id: Number(away.team.id),
      kickoff_at: e.date, status, clock: clockOf(e.status, status),
      home_goals: started ? Number(home.score ?? 0) : null,
      away_goals: started ? Number(away.score ?? 0) : null,
      first_scorer_id: first ? Number(first.id) : null,
      first_scorer_name: first?.displayName ?? null,
      updated_at: new Date().toISOString(),
    });
  }
}

async function saveTeams(teams: Map<number, Json>) {
  const rows = [...teams.values()];
  if (!rows.length) return;
  const { data: existing } = await sb.from("teams").select("id,color,crest_url").in("id", rows.map((r) => r.id));
  const known = new Map((existing ?? []).map((t: Json) => [t.id, t]));
  // every row carries the same columns (missing ones would be written as null);
  // tracked teams keep their curated colors, Arabic names are never touched here
  const upd = rows.map((r) => {
    const k: Json = known.get(r.id);
    return {
      id: r.id, name_en: r.name_en, short_en: r.short_en, abbr: r.abbr,
      crest_url: r.crest_url ?? k?.crest_url ?? null,
      color: TRACKED.has(r.id) ? (k?.color ?? r.color) : (k?.color ?? r.color),
      updated_at: new Date().toISOString(),
    };
  });
  const { error } = await sb.from("teams").upsert(upd, { onConflict: "id" });
  if (error) throw new Error("teams: " + error.message);
}

async function saveMatches(matches: Json[]): Promise<number[]> {
  const byId = new Map<number, Json>();
  for (const m of matches) byId.set(m.id, m); // de-duplicate
  const rows = [...byId.values()];
  if (!rows.length) return [];
  const { data: before } = await sb.from("matches").select("id,status,home_goals,away_goals,first_scorer_id")
    .in("id", rows.map((r) => r.id));
  const prev = new Map((before ?? []).map((m: Json) => [m.id, m]));
  const changed: number[] = [];
  for (const r of rows) {
    const p: Json = prev.get(r.id);
    if (r.status === "finished" && (!p || p.status !== "finished" || p.home_goals !== r.home_goals ||
        p.away_goals !== r.away_goals || p.first_scorer_id !== r.first_scorer_id)) changed.push(r.id);
  }
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await sb.from("matches").upsert(rows.slice(i, i + 200), { onConflict: "id" });
    if (error) throw new Error("matches: " + error.message);
  }
  return changed;
}

async function fixtures() {
  const out: Parsed = { matches: [], teams: new Map(), comps: new Map() };
  const days: string[] = [];
  for (let k = -2; k <= 21; k++) days.push(ymd(new Date(Date.now() + k * 86400000)));
  const jobs = LEAGUES.flatMap((l) => days.map((d) => ({ l, d })));
  const results = await pool(jobs, 8, async (j) => ({ j, d: await getJSON(`${BASE}/${j.l}/scoreboard?dates=${j.d}`) }));
  for (const r of results) if (r.d) parseScoreboard(r.j.l, r.d, out);

  // full team lists per league (for season picks)
  const comps: { team_id: number; comp: string }[] = [];
  for (const l of LEAGUES) {
    const d = await getJSON(`${BASE}/${l}/teams?limit=100`);
    for (const t of d?.sports?.[0]?.leagues?.[0]?.teams ?? []) {
      const tm = t.team;
      const id = Number(tm.id);
      if (!out.teams.has(id)) {
        out.teams.set(id, { id, name_en: tm.displayName, short_en: tm.shortDisplayName ?? null, abbr: tm.abbreviation ?? null,
          crest_url: tm.logos?.[0]?.href ?? null, color: hex(tm.color) });
      }
      comps.push({ team_id: id, comp: l });
    }
  }
  for (const m of out.matches) {
    comps.push({ team_id: m.home_team_id, comp: m.comp }, { team_id: m.away_team_id, comp: m.comp });
  }

  await saveTeams(out.teams);
  for (const [slug, c] of out.comps) await sb.from("competitions").update({ logo_url: c.logo_url }).eq("slug", slug);
  const uniq = [...new Map(comps.map((c) => [c.comp + ":" + c.team_id, c])).values()];
  if (uniq.length) {
    const { error } = await sb.from("team_comps").upsert(uniq, { onConflict: "comp,team_id", ignoreDuplicates: true });
    if (error) throw new Error("team_comps: " + error.message);
  }
  const changed = await saveMatches(out.matches);
  const { error } = await sb.rpc("svc_after_sync", { p_finished: changed });
  if (error) throw new Error("after_sync: " + error.message);

  const squads = await syncSquads();
  return { fetched: results.filter((r) => r.d).length, of: results.length, events: out.matches.length, teams: out.teams.size, scored: changed.length, squads };
}

async function syncSquads() {
  const soon = new Date(Date.now() + 6 * 86400000).toISOString();
  const { data: games } = await sb.from("matches").select("comp,home_team_id,away_team_id")
    .not("round_id", "is", null).eq("status", "scheduled").lt("kickoff_at", soon);
  const want = new Map<number, string>();
  for (const g of games ?? []) { want.set(g.home_team_id, g.comp); want.set(g.away_team_id, g.comp); }
  if (!want.size) return 0;
  const { data: fresh } = await sb.from("players").select("team_id,updated_at").in("team_id", [...want.keys()])
    .gt("updated_at", new Date(Date.now() - 20 * 3600000).toISOString());
  const skip = new Set((fresh ?? []).map((p: Json) => p.team_id));
  const todo = [...want.entries()].filter(([id]) => !skip.has(id));
  let n = 0;
  await pool(todo, 5, async ([id, comp]) => {
    let d = await getJSON(`${BASE}/${comp}/teams/${id}/roster`);
    if (!d?.athletes?.length) {
      for (const l of LEAGUES) { if (l === comp) continue; d = await getJSON(`${BASE}/${l}/teams/${id}/roster`); if (d?.athletes?.length) break; }
    }
    const rows = (d?.athletes ?? []).map((a: Json) => ({
      id: Number(a.id), team_id: id, name: a.displayName ?? a.fullName ?? "",
      position: a.position?.abbreviation ?? null, jersey: a.jersey ?? null, updated_at: new Date().toISOString(),
    })).filter((r: Json) => r.name);
    if (!rows.length) return;
    await sb.from("players").upsert(rows, { onConflict: "id" });
    n += rows.length;
  });
  return n;
}

async function live() {
  const from = new Date(Date.now() - 5 * 3600000).toISOString();
  const to = new Date(Date.now() + 10 * 60000).toISOString();
  const { data: games } = await sb.from("matches").select("comp,kickoff_at")
    .in("status", ["scheduled", "live"]).gt("kickoff_at", from).lt("kickoff_at", to);
  const keys = new Set<string>();
  for (const g of games ?? []) {
    const k = new Date(g.kickoff_at);
    keys.add(g.comp + "|" + ymd(k));
    if (k.getUTCHours() < 6) keys.add(g.comp + "|" + ymd(new Date(k.getTime() - 86400000)));
  }
  if (!keys.size) return { live: 0 };
  const out: Parsed = { matches: [], teams: new Map(), comps: new Map() };
  const res = await pool([...keys], 4, async (k) => {
    const [l, d] = k.split("|");
    return { l, d: await getJSON(`${BASE}/${l}/scoreboard?dates=${d}`) };
  });
  for (const r of res) if (r.d) parseScoreboard(r.l, r.d, out);
  await saveTeams(out.teams);
  const changed = await saveMatches(out.matches);
  const { error } = await sb.rpc("svc_after_sync", { p_finished: changed });
  if (error) throw new Error("after_sync: " + error.message);
  return { live: out.matches.filter((m) => m.status === "live").length, scored: changed.length };
}

Deno.serve(async (req) => {
  // the shared secret lives in the database (private.app_settings.cron_secret)
  const { data: ok } = await sb.rpc("svc_cron_ok", { p_secret: req.headers.get("x-cron") ?? "" });
  if (ok !== true) return new Response("no", { status: 401 });
  const mode = new URL(req.url).searchParams.get("mode") ?? "live";
  try {
    const result = mode === "fixtures" ? await fixtures() : await live();
    return Response.json({ ok: true, mode, ...result });
  } catch (e) {
    return Response.json({ ok: false, mode, error: String(e) }, { status: 500 });
  }
});

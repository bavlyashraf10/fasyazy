// Fasyazy push — sends web push notifications.
//  mode "remind": called by pg_cron (header x-cron) → automatic reminders before matches lock / season picks lock
//  mode "admin":  an admin sends a message to one member, to "missing" (still haven't predicted) or "all"
//  mode "test":   a member sends a test notification to their own phone(s)
// VAPID keys are created on first use and stored in the database (never in the repo).
import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const APP = "https://bavlyashraf10.github.io/fasyazy/";
const ORIGINS = ["https://bavlyashraf10.github.io", "http://localhost:8090"];
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

function cors(req: Request) {
  const o = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0],
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info, x-cron",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

let vapidReady = false;
async function ensureVapid() {
  if (vapidReady) return;
  let { data } = await sb.rpc("svc_vapid");
  if (!data?.pub || !data?.priv) {
    const k = webpush.generateVAPIDKeys();
    await sb.rpc("svc_set_vapid", { p_pub: k.publicKey, p_priv: k.privateKey });
    ({ data } = await sb.rpc("svc_vapid"));
  }
  webpush.setVapidDetails(APP, data.pub, data.priv);
  vapidReady = true;
}

type Sub = { endpoint: string; keys: { p256dh: string; auth: string } };
// returns true if at least one of the member's phones accepted the message
async function sendTo(subs: Sub[], msg: Record<string, unknown>) {
  let ok = false;
  await Promise.all((subs ?? []).map(async (s) => {
    try {
      const d = webpush.generateRequestDetails(s, JSON.stringify(msg), { TTL: 6 * 3600, urgency: "high" });
      const hd: Record<string, string> = {};
      for (const [k, v] of Object.entries(d.headers)) if (k.toLowerCase() !== "content-length") hd[k] = String(v);
      const r = await fetch(d.endpoint, { method: "POST", headers: hd, body: new Uint8Array(d.body) });
      await r.body?.cancel();
      if (r.status === 404 || r.status === 410) await sb.rpc("svc_push_gone", { p_endpoint: s.endpoint });
      else if (r.ok) ok = true;
      else console.log("push", r.status, new URL(s.endpoint).host);
    } catch (e) {
      console.log("push error", String(e));
    }
  }));
  return ok;
}

Deno.serve(async (req) => {
  const h = cors(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...h, "Content-Type": "application/json" } });
  let body: any;
  try { body = await req.json(); } catch { return json({ error: "net" }, 400); }
  try { await ensureVapid(); } catch (e) { console.log(String(e)); return json({ error: "vapid" }, 500); }

  if (body.mode === "remind") {
    const { data: ok } = await sb.rpc("svc_cron_ok", { p_secret: req.headers.get("x-cron") ?? "" });
    if (!ok) return json({ error: "forbidden" }, 403);
    const { data, error } = await sb.rpc("svc_push_remind");
    if (error) return json({ error: error.message }, 500);
    let sent = 0;
    for (const m of data ?? []) {
      if (await sendTo(m.subs, { title: m.title, body: m.body, tag: m.tag, url: APP })) sent++;
    }
    return json({ ok: true, candidates: (data ?? []).length, sent });
  }

  const text = String(body.body ?? "").trim().slice(0, 180);
  let r;
  if (body.mode === "admin") {
    if (!text) return json({ error: "empty" }, 400);
    r = await sb.rpc("svc_push_admin", { p_token: String(body.token ?? ""), p_target: String(body.target ?? "") });
  } else if (body.mode === "test") {
    r = await sb.rpc("svc_push_self", { p_token: String(body.token ?? "") });
  } else {
    return json({ error: "mode" }, 400);
  }
  if (r.error) return json({ error: r.error.message.includes("admin") ? "admin" : "auth" }, 403);

  const title = body.mode === "test" ? "الإشعارات شغّالة ✅" : String(body.title ?? "📣 فسيازي").slice(0, 60);
  const msgBody = body.mode === "test" ? "كده هيوصلك تنبيه قبل ما الماتشات تقفل." : text;
  const sent: string[] = [], none: string[] = [];
  for (const m of r.data.members ?? []) {
    const ok = await sendTo(m.subs, { title, body: msgBody, tag: body.mode, url: APP });
    (ok ? sent : none).push(m.name);
    if (ok) await sb.rpc("svc_push_log", { p_member: m.id, p_kind: body.mode, p_ref: "", p_title: title, p_body: msgBody, p_by: r.data.by });
  }
  return json({ ok: true, sent, none });
});

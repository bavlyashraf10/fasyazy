// Fasyazy google-auth — verifies a Google ID token (from Google Identity Services in the app) and signs the
// member in, joins them to the league, or links Google to an existing member. Only the public Client ID is
// needed; the token's signature is checked against Google's published keys.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";

const CLIENT_ID = "992962955526-lm551hgc11aaed9a64rrak15g08rodut.apps.googleusercontent.com";
const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const ORIGINS = ["https://bavlyashraf10.github.io", "http://localhost:8090"];
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

function cors(req: Request) {
  const o = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0],
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

Deno.serve(async (req) => {
  const h = cors(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...h, "Content-Type": "application/json" } });
  let body: any;
  try { body = await req.json(); } catch { return json({ error: "net" }, 400); }

  let payload: any;
  try {
    ({ payload } = await jwtVerify(String(body.credential ?? ""), JWKS, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: CLIENT_ID,
    }));
  } catch {
    return json({ error: "google" }, 401);
  }
  if (!payload.sub || payload.email_verified === false) return json({ error: "google" }, 401);
  const sub = String(payload.sub), email = String(payload.email ?? "");

  let r;
  if (body.mode === "link") {
    r = await sb.rpc("svc_google_link", { p_token: body.token ?? "", p_sub: sub, p_email: email });
  } else if (body.mode === "join") {
    r = await sb.rpc("svc_google_join", {
      p_sub: sub, p_email: email, p_invite: body.invite ?? "", p_name: body.name ?? "",
      p_color: body.color ?? "#C6F432", p_admin: body.admin || null,
    });
  } else {
    r = await sb.rpc("svc_google_login", { p_sub: sub, p_email: email });
  }
  if (r.error) return json({ error: r.error.message }, 400);
  const d: any = r.data ?? {};
  if (d.need_join) d.name = String(payload.name ?? payload.given_name ?? "").slice(0, 16);
  return json(d);
});

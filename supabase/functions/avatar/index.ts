// Fasyazy avatar — saves a member's profile photo (already cropped/resized to a small square JPEG by the app).
// A member sets their own; an admin can set anyone's. image = null removes the photo.
import { createClient } from "jsr:@supabase/supabase-js@2";

const ORIGINS = ["https://bavlyashraf10.github.io", "http://localhost:8090"];
const SB_URL = Deno.env.get("SUPABASE_URL")!;
const sb = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

function cors(req: Request) {
  const o = req.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0],
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
const PREFIX = `${SB_URL}/storage/v1/object/public/avatars/`;

Deno.serve(async (req) => {
  const h = cors(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: h });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...h, "Content-Type": "application/json" } });
  let body: any;
  try { body = await req.json(); } catch { return json({ error: "net" }, 400); }

  const t = await sb.rpc("svc_avatar_target", { p_token: String(body.token ?? ""), p_member: body.member || null });
  if (t.error) return json({ error: t.error.message.includes("admin") ? "admin" : "auth" }, 403);
  const member = String(t.data);

  let url: string | null = null;
  if (body.image) {
    let bytes: Uint8Array;
    try {
      const b64 = String(body.image).replace(/^data:image\/[a-z]+;base64,/, "");
      bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    } catch { return json({ error: "image" }, 400); }
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!jpeg || bytes.length > 250_000 || bytes.length < 500) return json({ error: "image" }, 400);
    const path = `${member}/${Date.now()}.jpg`;
    const up = await sb.storage.from("avatars").upload(path, bytes, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
    if (up.error) { console.log(up.error.message); return json({ error: "net" }, 500); }
    url = PREFIX + path;
  }
  const { data: old } = await sb.rpc("svc_set_avatar", { p_member: member, p_url: url });
  if (old && String(old).startsWith(PREFIX)) await sb.storage.from("avatars").remove([String(old).slice(PREFIX.length)]);
  return json({ ok: true, url });
});

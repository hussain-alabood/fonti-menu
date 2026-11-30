import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";

const DEFAULT_HASH = "f049ffc52eec8a8961b137184487620fc3487084ded699f39d0b5b49ea82ff08";
const sha = (t) => createHash("sha256").update(String(t)).digest("hex");
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export default async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/(\.netlify\/functions\/api|api)/, "") || "/";
  const target = process.env.ADMIN_PASSWORD ? sha(process.env.ADMIN_PASSWORD) : DEFAULT_HASH;
  const authed = () => same(sha(req.headers.get("x-admin-key") || ""), target);
  const data = getStore("menu-data");
  const images = getStore("menu-images");

  if (path === "/menu" && req.method === "GET") {
    const d = await data.get("menu", { type: "json" });
    return json(d || {});
  }
  if (path === "/menu" && req.method === "PUT") {
    if (!authed()) return json({ error: "unauthorized" }, 401);
    const body = await req.json().catch(() => null);
    if (!body || !Array.isArray(body.products) || !Array.isArray(body.categories)) return json({ error: "bad data" }, 400);
    await data.setJSON("menu", body);
    return json({ ok: true });
  }
  if (path === "/login" && req.method === "POST") {
    return authed() ? json({ ok: true }) : json({ error: "unauthorized" }, 401);
  }
  if (path === "/upload" && req.method === "POST") {
    if (!authed()) return json({ error: "unauthorized" }, 401);
    const type = req.headers.get("content-type") || "";
    if (!/^image\/(jpeg|png|webp)$/.test(type)) return json({ error: "images only" }, 400);
    const buf = await req.arrayBuffer();
    if (buf.byteLength > 4 * 1024 * 1024) return json({ error: "too large" }, 413);
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    await images.set(id, buf, { metadata: { type } });
    return json({ url: `/api/image/${id}` });
  }
  const m = path.match(/^\/image\/([\w-]+)$/);
  if (m && req.method === "GET") {
    const r = await images.getWithMetadata(m[1], { type: "arrayBuffer" });
    if (!r) return new Response("not found", { status: 404 });
    return new Response(r.data, { headers: { "content-type": r.metadata?.type || "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } });
  }
  return json({ error: "not found" }, 404);
};

export const config = { path: "/api/*" };

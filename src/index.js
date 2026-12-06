const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

function safeName(name = "jingle.mp3") {
  return name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").slice(-100) || "jingle.mp3";
}

async function isAdmin(request, env) {
  // Protect /admin* and /api/admin* with a Cloudflare Access application
  // whose Google identity policy allows only ADMIN_EMAIL.
  const email = request.headers.get("cf-access-authenticated-user-email");
  return !!email && email.toLowerCase() === env.ADMIN_EMAIL.toLowerCase();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/config") {
      return json({ radioName: env.RADIO_NAME, radioStream: env.RADIO_STREAM, whatsapp: env.WHATSAPP_NUMBER, packPrice: "40 $ US" });
    }
    if (url.pathname === "/api/jingles" && request.method === "GET") {
      const listed = await env.JINGLES.list({ prefix: "jingles/", limit: 500 });
      const items = [];
      for (const obj of listed.objects) {
        if (obj.key.endsWith(".json")) continue;
        const metaObj = await env.JINGLES.get(`${obj.key}.json`);
        if (!metaObj) continue;
        try {
          const meta = await metaObj.json();
          if (meta.published) items.push({ key: obj.key, title: meta.title, category: meta.category, description: meta.description || "", filename: meta.filename });
        } catch {}
      }
      return json(items);
    }
    if (url.pathname.startsWith("/api/admin/")) {
      if (!(await isAdmin(request, env))) return json({ error: "Accès administrateur refusé." }, 403);
      if (url.pathname === "/api/admin/upload" && request.method === "POST") {
        const form = await request.formData();
        const file = form.get("audio");
        if (!(file instanceof File) || !file.size) return json({ error: "Sélectionnez un fichier audio." }, 400);
        if (file.size > 30 * 1024 * 1024) return json({ error: "Fichier trop volumineux (maximum 30 Mo)." }, 400);
        const allowed = ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/mp4", "audio/aac", "audio/ogg"];
        if (!allowed.includes(file.type) && !/\.(mp3|wav|m4a|aac|ogg)$/i.test(file.name)) return json({ error: "Format audio non pris en charge." }, 400);
        const id = crypto.randomUUID();
        const key = `jingles/${id}-${safeName(file.name)}`;
        const title = String(form.get("title") || file.name).slice(0, 120);
        const category = String(form.get("category") || "Jingles Radio").slice(0, 60);
        const description = String(form.get("description") || "").slice(0, 500);
        const published = form.get("published") === "on";
        await env.JINGLES.put(key, file.stream(), { httpMetadata: { contentType: file.type || "audio/mpeg" } });
        await env.JINGLES.put(`${key}.json`, JSON.stringify({ title, category, description, filename: file.name, published, createdAt: new Date().toISOString() }), { httpMetadata: { contentType: "application/json" } });
        return json({ ok: true, message: "Jingle ajouté avec succès." });
      }
      if (url.pathname === "/api/admin/jingles" && request.method === "GET") {
        const listed = await env.JINGLES.list({ prefix: "jingles/", limit: 500 });
        const items = [];
        for (const obj of listed.objects) {
          if (obj.key.endsWith(".json")) continue;
          const m = await env.JINGLES.get(`${obj.key}.json`);
          if (m) { try { items.push({ key: obj.key, ...(await m.json()) }); } catch {} }
        }
        return json(items);
      }
      const match = url.pathname.match(/^\/api\/admin\/jingles\/(.+)$/);
      if (match && request.method === "DELETE") {
        const key = decodeURIComponent(match[1]);
        if (!key.startsWith("jingles/") || key.includes("..")) return json({ error: "Clé invalide." }, 400);
        await env.JINGLES.delete([key, `${key}.json`]);
        return json({ ok: true });
      }
      if (match && request.method === "PATCH") {
        const key = decodeURIComponent(match[1]);
        if (!key.startsWith("jingles/") || key.includes("..")) return json({ error: "Clé invalide." }, 400);
        const metaObj = await env.JINGLES.get(`${key}.json`);
        if (!metaObj) return json({ error: "Jingle introuvable." }, 404);
        const meta = await metaObj.json();
        const body = await request.json();
        meta.published = !!body.published;
        await env.JINGLES.put(`${key}.json`, JSON.stringify(meta), { httpMetadata: { contentType: "application/json" } });
        return json({ ok: true });
      }
      return json({ error: "Route inconnue." }, 404);
    }
    if (url.pathname.startsWith("/audio/")) {
      const key = decodeURIComponent(url.pathname.slice("/audio/".length));
      if (!key.startsWith("jingles/") || key.includes("..")) return new Response("Not found", { status: 404 });
      const metaObj = await env.JINGLES.get(`${key}.json`);
      if (!metaObj) return new Response("Not found", { status: 404 });
      const meta = await metaObj.json();
      if (!meta.published) return new Response("Not found", { status: 404 });
      const obj = await env.JINGLES.get(key);
      if (!obj) return new Response("Not found", { status: 404 });
      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set("Accept-Ranges", "bytes");
      headers.set("Cache-Control", "public, max-age=300");
      return new Response(obj.body, { headers });
    }
    if (url.pathname === "/admin" || url.pathname === "/admin/") {
      if (!(await isAdmin(request, env))) return new Response("<h1>Accès réservé à l'administrateur</h1><p>Connectez-vous avec le compte Google autorisé.</p>", { status: 403, headers: { "content-type": "text/html; charset=utf-8" } });
      return env.ASSETS.fetch(new Request(new URL("/admin.html", request.url), request));
    }
    return env.ASSETS.fetch(request);
  }
};

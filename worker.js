const ALLOWED_ORIGIN = "https://marcoslmelgaco-source.github.io";
export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (origin && origin !== ALLOWED_ORIGIN) return new Response("Origin not allowed", { status: 403 });
    const url = new URL(request.url);
    if (url.pathname === "/") return new Response(JSON.stringify({ service: "Nexo Flight Proxy", ok: true, endpoint: "/flight?number=LA3456&date=2026-11-29" }), { headers: { ...cors, "Content-Type": "application/json" } });
    if (url.pathname !== "/flight" || request.method !== "GET") return new Response("Not found", { status: 404, headers: cors });
    const number = (url.searchParams.get("number") || "").trim().toUpperCase();
    const date = (url.searchParams.get("date") || "").trim();
    if (!/^[A-Z0-9]{2,3}\s?\d{1,4}[A-Z]?$/.test(number)) return json({ error: "Informe um número de voo válido, por exemplo LA3456." }, 400, cors);
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ error: "Data inválida. Use AAAA-MM-DD." }, 400, cors);
    if (!env.AVIATIONSTACK_API_KEY) return json({ error: "A chave da Aviationstack ainda não foi configurada no segredo AVIATIONSTACK_API_KEY." }, 503, cors);
    const cacheKey = new Request(url.origin + "/cached/" + encodeURIComponent(number.replace(/\s/g,"")) + "/" + (date || "today"));
    const cache = caches.default;
    let response = await cache.match(cacheKey);
    if (!response) {
      const api = new URL("https://api.aviationstack.com/v1/flights");
      api.searchParams.set("access_key", env.AVIATIONSTACK_API_KEY);
      api.searchParams.set("flight_iata", number.replace(/\s/g,""));
      api.searchParams.set("limit", "10");
      if (date) api.searchParams.set("flight_date", date);
      const upstream = await fetch(api.toString(), { headers: { "Accept": "application/json" } });
      const payload = await upstream.json().catch(() => ({}));
      if (!upstream.ok || payload.error) return json({ error: payload.error?.message || "Falha ao consultar Aviationstack.", provider: payload.error || null }, 502, cors);
      const data = Array.isArray(payload.data) ? payload.data : [];
      const simplified = data.map(f => ({
        flight: f.flight?.iata || f.flight?.number || number,
        airline: f.airline?.name || null,
        status: f.flight_status || null,
        departure: { airport: f.departure?.airport || null, iata: f.departure?.iata || null, scheduled: f.departure?.scheduled || null, estimated: f.departure?.estimated || null, terminal: f.departure?.terminal || null, gate: f.departure?.gate || null },
        arrival: { airport: f.arrival?.airport || null, iata: f.arrival?.iata || null, scheduled: f.arrival?.scheduled || null, estimated: f.arrival?.estimated || null, actual: f.arrival?.actual || null, terminal: f.arrival?.terminal || null, gate: f.arrival?.gate || null },
        flight_date: f.flight_date || date || null,
        updated_at: new Date().toISOString()
      }));
      response = new Response(JSON.stringify({ data: simplified, count: simplified.length, source: "Aviationstack" }), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } });
      ctx.waitUntil(cache.put(cacheKey, response.clone()));
    }
    const headers = new Headers(response.headers);
    Object.entries(cors).forEach(([k,v]) => headers.set(k,v));
    return new Response(response.body, { status: response.status, headers });
  }
};
function json(body, status, cors) { return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } }); }

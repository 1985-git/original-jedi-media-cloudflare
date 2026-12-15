const destination = "info@originaljedimedia.com";
const json = (body, status = 200) => Response.json(body, {status, headers: {"Cache-Control": "no-store"}});
const configured = env => !!(env.CONTACT_TURNSTILE_KEY && env.CONTACT_TURNSTILE_SECRET && env.CONTACT_CF_ACCOUNT && env.CONTACT_EMAIL_TOKEN && env.CONTACT_FROM);
async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("missing body");
  const decoder = new TextDecoder("utf-8", {fatal: true});
  let total = 0, raw = "";
  while (true) {
    const item = await reader.read();
    if (item.done) break;
    total += item.value.byteLength;
    if (total > 16384) { await reader.cancel(); throw new Error("body too large"); }
    raw += decoder.decode(item.value, {stream: true});
  }
  return JSON.parse(raw + decoder.decode());
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/contact") return env.ASSETS.fetch(request);
    if (request.method === "GET") return configured(env) ? json({sitekey:env.CONTACT_TURNSTILE_KEY}) : json({sent:false},503);
    if (request.method !== "POST") return json({sent:false},405);
    if (request.headers.get("origin") !== url.origin || !/^application\/json(?:;|$)/i.test(request.headers.get("content-type") || "")) return json({sent:false},403);
    if (!configured(env)) return json({sent:false},503);
    let data;
    try { data = await readBody(request); } catch { return json({sent:false},400); }
    const field = key => typeof data?.[key] === "string" ? data[key].trim() : "";
    const name = field("name"), email = field("email"), message = field("message"), token = field("token");
    if (!name || name.length > 100 || /[\r\n]/.test(name) || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message || message.length > 3000 || !token || token.length > 2048) return json({sent:false},400);
    try {
      const check = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method:"POST", body:new URLSearchParams({secret:env.CONTACT_TURNSTILE_SECRET,response:token}), signal:AbortSignal.timeout(7000)
      });
      const bot = await check.json();
      if (!check.ok || !bot.success || bot.hostname !== url.hostname || bot.action !== "contact") return json({sent:false},403);
      const sent = await fetch("https://api.cloudflare.com/client/v4/accounts/" + encodeURIComponent(env.CONTACT_CF_ACCOUNT) + "/email/sending/send", {
        method:"POST", headers:{"Authorization":"Bearer " + env.CONTACT_EMAIL_TOKEN,"Content-Type":"application/json"},
        body:JSON.stringify({from:env.CONTACT_FROM,to:destination,subject:"Original Jedi Media website enquiry",text:"Name: " + name + "\nEmail: " + email + "\n\n" + message}),
        signal:AbortSignal.timeout(10000)
      });
      if (!sent.ok || !(await sent.json()).success) return json({sent:false},502);
      return json({sent:true});
    } catch { return json({sent:false},502); }
  }
};

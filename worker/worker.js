// Cloudflare Worker. Settings > Variables and Secrets (add all four as secrets):
//   DEEPL_KEY        your DeepL API Free key (ends in :fx)
//   FIREBASE_API_KEY the apiKey from your Firebase web config
//   SERVICE_ACCOUNT  the full JSON of a Firebase service account key
//   SITE_URL         your site address, e.g. https://lingo.dpdns.org/ . You can list two separated by a comma while moving
//                    (e.g. https://yourname.github.io/lingo/,https://lingo.dpdns.org/); the first is used in notification links
// Email code step (sign-in / sign-up confirmation). Add these too; without MAIL_URL (or RESEND_KEY) the step is off:
//   MAIL_FROM        sender on a domain you onboarded, e.g. login@yourdomain.com (or Lingo <login@yourdomain.com>)
//   CF_ACCOUNT_ID    your Cloudflare account id   } send the code with Cloudflare Email Service (Workers Paid plan)
//   CF_EMAIL_TOKEN   an API token with "Email Sending: Edit"  }  (or add an email binding named EMAIL instead of these two)
//   MAIL_URL         (alternative) Web app URL of the Gmail relay script (worker/gmail-relay.gs), ends with /exec
//   MAIL_KEY         the same KEY text you put in that script
//   (Or, if you own a domain: RESEND_KEY + MAIL_FROM, e.g. Lingo <login@yourdomain.com>, instead of MAIL_URL + MAIL_KEY)
//   OTP_PEPPER       any long random text (keeps stored code hashes private)
//   TURNSTILE_SECRET (recommended) secret key of a free Cloudflare Turnstile widget: stops bots from triggering emails
//   OTP_DAILY        (optional) most codes emailed per day for the whole app, default 80 (Resend free allows 100)
const J = { "content-type": "application/json" };
const b64 = (s) => btoa(String.fromCharCode(...new Uint8Array(s))).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
const enc = (o) => b64(new TextEncoder().encode(JSON.stringify(o)));

async function googleToken(env) {
  const sa = JSON.parse(env.SERVICE_ACCOUNT), n = Math.floor(Date.now() / 1e3);
  const head = enc({ alg: "RS256", typ: "JWT" });
  const body = enc({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: n, exp: n + 3600 });
  const pem = sa.private_key.replace(/-----[^-]+-----|\s/g, "");
  const k = await crypto.subtle.importKey("pkcs8", Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", k, new TextEncoder().encode(head + "." + body)));
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=" + head + "." + body + "." + sig });
  return (await r.json()).access_token;
}

const claimsOf = (t) => { try { return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch { return {}; } };
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");
const fsUrl = (env) => `https://firestore.googleapis.com/v1/projects/${JSON.parse(env.SERVICE_ACCOUNT).project_id}/databases/(default)/documents/otp/`;
const fsNum = (n) => ({ integerValue: String(Math.floor(n || 0)) });
async function otpGet(env, at, uid) {
  const r = await fetch(fsUrl(env) + uid, { headers: { authorization: "Bearer " + at } });
  if (!r.ok) return null;
  const f = (await r.json()).fields || {}, n = (k) => Number(f[k]?.integerValue || 0);
  return { h: f.h?.stringValue || "", exp: n("exp"), tries: n("tries"), sent: n("sent"), n: n("n"), w: n("w") };
}
const otpPut = (env, at, uid, d) => fetch(fsUrl(env) + uid, { method: "PATCH", headers: { authorization: "Bearer " + at, ...J }, body: JSON.stringify({ fields: { h: { stringValue: d.h || "" }, exp: fsNum(d.exp), tries: fsNum(d.tries), sent: fsNum(d.sent), n: fsNum(d.n), w: fsNum(d.w) } }) });

// Email code: /otp/send emails a 6-digit code to the signed-in user's own address; /otp/verify checks it and
// marks this sign-in (its auth_time) as confirmed in the user's token claims. Firestore rules check that claim.
// Counts one use of a limit ("5 per hour for this IP"). Returns false when the limit is already reached.
async function bump(env, at, key, limit, ms) {
  const now = Date.now(), d = (await otpGet(env, at, key)) || {};
  let w = d.w || now, n = d.n || 0; if (now - w > ms) { w = now; n = 0; }
  if (n >= limit) return false;
  await otpPut(env, at, key, { n: n + 1, w }); return true;
}

const mailOn = (env) => !!(env.EMAIL || (env.CF_ACCOUNT_ID && env.CF_EMAIL_TOKEN) || env.MAIL_URL || env.RESEND_KEY);
const fromParts = (s) => { const m = /^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/.exec(String(s || "")); return m ? { email: m[2].trim(), name: m[1].trim() } : { email: String(s || "").trim(), name: "" }; };
// Sends one email. Returns null when it worked, or a short error text. Order: Cloudflare binding, Cloudflare REST API, Gmail relay, Resend.
async function sendMail(env, to, subject, text, html) {
  const from = fromParts(env.MAIL_FROM);
  if (env.EMAIL) { // Cloudflare Email Service through a Workers binding named EMAIL
    try { await env.EMAIL.send({ to, from: from.name ? from : from.email, subject, text, html }); return null; }
    catch (e) { return String((e && (e.code || e.message)) || e).slice(0, 80); }
  }
  if (env.CF_ACCOUNT_ID && env.CF_EMAIL_TOKEN) { // Cloudflare Email Service through the REST API
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/email/sending/send`, { method: "POST", headers: { authorization: "Bearer " + env.CF_EMAIL_TOKEN, ...J }, body: JSON.stringify({ to, from: from.email, subject, text, html }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.success !== false) return null;
    return String(((j.errors || [])[0] || {}).message || "cloudflare " + r.status).slice(0, 80);
  }
  if (env.MAIL_URL) { // Gmail relay script (worker/gmail-relay.gs)
    const r = await fetch(env.MAIL_URL, { method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify({ key: env.MAIL_KEY, to, subject, text, html }) });
    const raw = await r.text(); let j = {}; try { j = JSON.parse(raw); } catch {}
    if (j.ok === true) return null;
    if (j.error) return ("relay: " + j.error).slice(0, 80);
    return raw.trim().startsWith("<") ? "relay sent a web page: set Who has access to Anyone, use the /exec address" : ("relay status " + r.status);
  }
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: "Bearer " + env.RESEND_KEY, ...J }, body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, text, html }) });
  return r.ok ? null : "resend " + r.status;
}

async function unbump(env, at, key) { // gives one use of a limit back
  const d = await otpGet(env, at, key); if (d && d.n > 0) await otpPut(env, at, key, { n: d.n - 1, w: d.w });
}

async function otp(path, b, env, user, claims, out, ip) {
  if (!mailOn(env) || !env.OTP_PEPPER) return out({ error: "email codes are not set up" }, 501);
  const uid = user.localId, at = await googleToken(env), now = Date.now(), pid = JSON.parse(env.SERVICE_ACCOUNT).project_id;
  const d = (await otpGet(env, at, uid)) || {};
  if (path === "/otp/send") {
    if (!user.email) return out({ error: "no email" }, 400);
    if (env.TURNSTILE_SECRET) { // human check: a bot cannot get this token
      const v = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: String(b.ts || ""), remoteip: ip || "" }) });
      if (!(await v.json().catch(() => ({}))).success) return out({ error: "human check" }, 403);
    }
    if (d.sent && now - d.sent < 45e3) return out({ error: "wait", wait: Math.ceil((45e3 - (now - d.sent)) / 1e3) }, 429);
    let w = d.w || now, n = d.n || 0; if (now - w > 36e5) { w = now; n = 0; }
    if (n >= 5) return out({ error: "too many", wait: Math.ceil((36e5 - (now - w)) / 1e3) }, 429);
    // Limits, cheapest first: this address (3 a day), this connection (5 an hour), the whole app (80 a day)
    const em = (await sha(user.email.toLowerCase())).slice(0, 20);
    const keys = [["em_" + em, 3, 864e5], ...(ip ? [["ip_" + (await sha(ip)).slice(0, 20), 5, 36e5]] : []), ["day", Number(env.OTP_DAILY || 80), 864e5]], used = [];
    for (const [k, lim, ms] of keys) {
      if (!(await bump(env, at, k, lim, ms))) { for (const u of used) await unbump(env, at, u); return out({ error: "limit" }, 429); }
      used.push(k);
    }
    const refund = async () => { for (const u of used) await unbump(env, at, u); }; // a failed send must not use up anyone's allowance
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, "0");
    const text = `Your Lingo code is ${code}\n\nIt expires in 10 minutes. If you did not try to sign in, ignore this email.`;
    const html = `<div style="font-family:system-ui,sans-serif;color:#111"><p>Your Lingo code is</p><p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:8px 0">${code}</p><p>It expires in 10 minutes. If you did not try to sign in, ignore this email.</p></div>`;
    const rec = { h: await sha(code + ":" + uid + ":" + env.OTP_PEPPER), exp: now + 6e5, tries: 0, sent: now, n: n + 1, w };
    const saved = await otpPut(env, at, uid, rec); // save first, so a code that was emailed can always be checked
    if (!saved.ok) { await refund(); return out({ error: "store failed", detail: "firestore " + saved.status }, 502); }
    const bad = await sendMail(env, user.email, "Your Lingo code: " + code, text, html);
    if (bad) { await otpPut(env, at, uid, { ...rec, h: "", exp: 0, sent: 0 }); await refund(); return out({ error: "mail failed", detail: bad }, 502); } // no waiting time after a failure
    return out({ ok: true });
  }
  // /otp/verify
  if (!d.h || now > d.exp) return out({ error: "expired" }, 400);
  if (d.tries >= 5) return out({ error: "locked" }, 429);
  if ((await sha(String(b.code || "").trim() + ":" + uid + ":" + env.OTP_PEPPER)) !== d.h) {
    await otpPut(env, at, uid, { ...d, tries: d.tries + 1 });
    return out({ error: "wrong", left: 4 - d.tries }, 400);
  }
  let old = []; try { const o = JSON.parse(user.customAttributes || "{}").otp; if (Array.isArray(o)) old = o; } catch {}
  const list = [...old.filter((x) => x !== claims.auth_time), claims.auth_time].slice(-5); // up to 5 devices stay confirmed
  const u = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${pid}/accounts:update`, { method: "POST", headers: { authorization: "Bearer " + at, ...J }, body: JSON.stringify({ localId: uid, customAttributes: JSON.stringify({ otp: list }) }) });
  if (!u.ok) return out({ error: "could not verify", detail: "identity " + u.status }, 502);
  await otpPut(env, at, uid, { ...d, h: "", exp: 0 }); // a code works only once
  return out({ ok: true });
}

export default {
  async fetch(req, env) {
    const sites = String(env.SITE_URL).split(/[\s,]+/).filter(Boolean), origins = sites.map((s) => new URL(s).origin);
    const origin = origins.includes(req.headers.get("origin")) ? req.headers.get("origin") : origins[0];
    const cors = { "access-control-allow-origin": origin, "access-control-allow-headers": "authorization,content-type", "access-control-allow-methods": "POST" };
    const out = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...J, ...cors } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST" || req.headers.get("origin") !== origin) return out({ error: "forbidden" }, 403);

    // Only signed-in Firebase users may use the Worker
    const idToken = (req.headers.get("authorization") || "").slice(7);
    const who = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + env.FIREBASE_API_KEY, { method: "POST", headers: J, body: JSON.stringify({ idToken }) });
    if (!who.ok) return out({ error: "not signed in" }, 401);

    const path = new URL(req.url).pathname, b = await req.json();
    const claims = claimsOf(idToken), user = (await who.json()).users?.[0] || {};
    if (path === "/otp/send" || path === "/otp/verify") try { return await otp(path, b, env, user, claims, out, req.headers.get("cf-connecting-ip") || ""); }
      catch (e) { return out({ error: "server error", detail: String((e && e.message) || e).slice(0, 100) }, 500); }
    // With email codes on, translate and push are only for confirmed sign-ins (email/password and Google alike)
    if (mailOn(env) && !(Array.isArray(claims.otp) && claims.otp.includes(claims.auth_time))) return out({ error: "verify first" }, 403);

    if (path === "/translate") {
      // Accepts several texts at once (paragraphs or interface strings), capped for the free quota
      let budget = 4000;
      const clipped = (b.texts || [b.text]).map(String).slice(0, 50).map((t) => { const c = t.slice(0, Math.max(0, budget)); budget -= c.length; return c; });
      const idx = [], arr = [];
      clipped.forEach((t, i) => { if (t.trim()) { idx.push(i); arr.push(t); } });
      if (!arr.length) return out({ texts: clipped, text: clipped.join("\n") });
      const r = await fetch("https://api-free.deepl.com/v2/translate", {
        method: "POST", headers: { authorization: "DeepL-Auth-Key " + env.DEEPL_KEY, ...J },
        body: JSON.stringify({ text: arr, target_lang: b.target, ...(b.source ? { source_lang: b.source } : {}) }),
      });
      if (r.status === 456) return out({ error: "quota" }, 429);
      if (!r.ok) return out({ error: "translation failed" }, 502);
      const t = (await r.json()).translations, res = [...clipped];
      idx.forEach((k, j) => { res[k] = t[j].text; });
      return out({ texts: res, text: res.join("\n"), src: t[0].detected_source_language });
    }

    if (path === "/push") {
      const at = await googleToken(env), pid = JSON.parse(env.SERVICE_ACCOUNT).project_id;
      await Promise.all((b.tokens || []).slice(0, 10).map((t) =>
        fetch(`https://fcm.googleapis.com/v1/projects/${pid}/messages:send`, {
          method: "POST", headers: { authorization: "Bearer " + at, ...J },
          body: JSON.stringify({ message: { token: t, notification: { title: "New message from " + String(b.name).slice(0, 40) }, webpush: { fcm_options: { link: sites[0] } } } }),
        })));
      return out({ ok: true });
    }
    return out({ error: "not found" }, 404);
  },
};

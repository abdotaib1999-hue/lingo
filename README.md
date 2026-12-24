# Lingo

A free chat web app where friends who speak different languages talk to each other. Every message is translated into the reader's language.

**Stack:** plain HTML, CSS and JavaScript (no build step) on GitHub Pages, Firebase (sign-in and database), a Cloudflare Worker (DeepL translation and push), DeepL API Free.

## Folder map

```
index.html                 Page markup only (screens, sheets, popups) and the opening splash
manifest.webmanifest       Home-screen install info
firebase-messaging-sw.js   Push notifications (must stay at the site root)
.nojekyll                  Tells GitHub Pages to serve files as they are
assets/icons/              App icons (web files here; assets/icons/source/ has the Android, iOS dark and iOS glass versions for native apps)
css/                       Styles, loaded in this order (later files override earlier ones)
  base.css                 Tokens, reset, core components
  theme-glass.css          Frosted-glass layer
  theme-chatloop.css       Blue theme: home, chat list, bubbles, tab bar
  features.css             Switches, profile hub, reactions, presence
  pinui.css                Create New Group card and popup
  login.css                Login card and shiny button
  profile.css              Profile tab pages
  a11y.css                 Tap areas, focus rings, dialogs, empty states
  tabbar.css               Tab bar guards and the sliding glass pill (loaded last)
  splash.css               Opening splash (loaded first)
js/
  splash.js                Opening splash animation (starts at once, before the app loads)
  loader.js                Loads Firebase, then every file below in order
  config.js                YOUR SETTINGS (Firebase config, push key, Worker address)
  core/                    firebase, utils, api, icons, state, users
  i18n/                    languages, strings, i18n engine
  features/                one file per feature (auth, chat list, conversation, groups ...)
  main.js                  Starts the app, loaded last
legal/                     Privacy Policy, Terms, Cookie Policy (+ operator.js to fill in)
  (features/profile-hub.js is the Profile tab; features/dialogs.js has the confirm dialogs)
worker/worker.js           Cloudflare Worker (paste into Cloudflare)
firebase/firestore.rules   Database rules (paste into Firebase)
PROJECT_CONTEXT.md         Architecture notes for developers
```

## Set up

1. **Firebase:** create a project (free Spark plan). Turn on Authentication (Google, Email/Password) and Firestore. Paste `firebase/firestore.rules` into Firestore > Rules and publish.
2. **Settings:** put your Firebase web config, web push key and Worker address in `js/config.js`, and the Firebase values in `firebase-messaging-sw.js`.
3. **Cloudflare:** create a Worker, paste `worker/worker.js`, and add the secrets `DEEPL_KEY`, `FIREBASE_API_KEY`, `SERVICE_ACCOUNT`, `SITE_URL`.
4. **GitHub Pages:** upload everything in this folder to a repo and turn on Pages (Deploy from a branch, main, root).
5. In Firebase Authentication > Settings > Authorized domains, add `yourname.github.io`.

## Custom address (lingo.dpdns.org)

The file `CNAME` holds the address. In GitHub: Settings > Pages > Custom domain. At your DNS add four A records for `@`: 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 (grey cloud if on Cloudflare). Firebase > Authentication > Authorized domains: add the domain. Worker secret `SITE_URL`: `https://lingo.dpdns.org/` (two addresses separated by a comma work while moving).

## Email code on sign-in, free method (Gmail)

The code is emailed from your own Gmail through a small Google script. About 100 emails a day; no paid plan and no domain.

1. script.google.com > New project > paste `worker/gmail-relay.gs`. Change `KEY` to a long random text.
2. Pick the function `testSend` and click Run, allow the permissions. You must receive the "Lingo test" email. Do not go on until you do.
3. Deploy > New deployment > Web app. Execute as: **Me**. Who has access: **Anyone**. Deploy. Copy the URL ending in `/exec`; open it in a browser, it must show `"Lingo mail relay is running"`.
4. Cloudflare Worker: paste `worker/worker.js` and deploy. Secrets: `MAIL_URL` (the /exec URL), `MAIL_KEY` (the same text as `KEY`), `OTP_PEPPER` (any long random text), `TURNSTILE_SECRET`. `SITE_URL` must contain your site address.
5. Cloudflare Turnstile widget: add your site address as a hostname. Put its site key in `turnstile` and set `otp: true` in `js/config.js`.
6. Last: paste `firebase/firestore.rules.with-email-code` into Firebase > Firestore > Rules and publish. To switch off: `otp: false` and paste `firebase/firestore.rules`.

Test the relay alone (PowerShell): `Invoke-RestMethod -Method Post -Uri "YOUR_MAIL_URL" -ContentType "text/plain" -Body '{"key":"YOUR_KEY","to":"you@gmail.com","subject":"test","text":"hello"}'` must print `ok : True` and send an email.
If the code screen shows a reason in brackets, it tells you which part failed (`501` = a Worker secret is missing, `403 human check` = Turnstile hostname or secret, `relay: wrong key` = MAIL_KEY differs from KEY, `relay sent a web page` = deployment access is not "Anyone" or the URL is not the /exec one, `firestore 403` = the service account may not write to the database).

## Email code on sign-in, paid method (sent by Cloudflare)

The Worker makes and checks the code; Cloudflare Email Service sends it. Sending to ordinary users needs the **Workers Paid** plan ($5 a month; the free plan only reaches addresses you verified yourself).

1. Cloudflare dashboard: upgrade to Workers Paid.
2. Compute > Email Service > Email Sending > **Onboard Domain** (a domain on Cloudflare DNS; it adds the mail records for you).
3. My Profile > API Tokens > Create Token > Custom: **Account > Email Sending > Edit**. Copy the token.
4. Worker secrets: `CF_ACCOUNT_ID` (your account id), `CF_EMAIL_TOKEN` (the token), `MAIL_FROM` (for example `login@yourdomain.com`), `OTP_PEPPER` (any long random text), `TURNSTILE_SECRET`. Paste `worker/worker.js` and deploy.
5. Cloudflare Turnstile widget: add your site address as a hostname. Put its site key in `turnstile` and set `otp: true` in `js/config.js` (keep your own config file).
6. Last: paste `firebase/firestore.rules.with-email-code` into Firebase > Firestore > Rules and publish. To switch the step off: set `otp: false` and paste `firebase/firestore.rules` again.

If sending fails, the code screen shows the reason in brackets, for example `(502 mail failed: E_RECIPIENT_PLAN_RESTRICTED)` means the free plan is still active.
(`worker/gmail-relay.gs` is a free alternative that sends from your own Gmail; set `MAIL_URL` and `MAIL_KEY` instead.)

## Legal pages

`legal/privacy.html`, `legal/terms.html` and `legal/cookies.html` are linked from the login card, the Profile > About page and the "Before you start" screen that every user accepts once.
**Before publishing, open `legal/operator.js` and fill in your name, contact email and country** (anything left in [brackets] shows yellow on the pages). When you change the documents in an important way, update the date on the pages and raise `LEGAL_VERSION` in `js/features/legal.js` so everyone has to accept again.

## Updating the site

Upload the changed files. When you change CSS or JS, also raise the version number (`VER` in `js/loader.js`, and `?v=` in the `<link>` tags in `index.html`) so phones fetch the new files instead of old cached ones.

## Secrets

Public by design (safe in the repo): the Firebase web config and the web push key.
Never commit: the DeepL key and the Firebase service account `.json`. They live only in Cloudflare secrets. `.gitignore` blocks common secret file names.

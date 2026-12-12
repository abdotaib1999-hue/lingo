# Lingo

A free chat web app where friends who speak different languages talk to each other. Every message is translated into the reader's language.

**Stack:** plain HTML, CSS and JavaScript (no build step) on GitHub Pages, Firebase (sign-in and database), a Cloudflare Worker (DeepL translation and push), DeepL API Free.

## Folder map

```
index.html                 Page markup only (screens, sheets, popups) and the opening splash
manifest.webmanifest       Home-screen install info
firebase-messaging-sw.js   Push notifications (must stay at the site root)
.nojekyll                  Tells GitHub Pages to serve files as they are
assets/icons/              App icons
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
  (features/otp.js is the email code screen)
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

## Email code on sign-in (optional)

Needs no domain: the code is emailed from your own Gmail through a small Google script.

1. Go to script.google.com > New project, paste `worker/gmail-relay.gs`, and change `KEY` to a long random text.
2. Deploy > New deployment > Web app (Execute as: Me, Access: Anyone). Allow it when Google asks. Copy the Web app URL (ends with `/exec`).
3. Cloudflare Worker: paste `worker/worker.js` and add the secrets `MAIL_URL` (that URL), `MAIL_KEY` (the same text as `KEY`), `OTP_PEPPER` (any long random text) and `TURNSTILE_SECRET`.
4. Cloudflare dashboard > Turnstile > Add widget (hostname `yourname.github.io`, mode Managed). Put its site key in `turnstile` in `js/config.js`.
5. Upload the project and set `otp: true` in `js/config.js`.
6. Last: paste `firebase/firestore.rules.with-email-code` into Firebase > Firestore > Rules and publish. To switch the step off, paste `firebase/firestore.rules` again and set `otp: false`.

Limit: a normal Gmail account can send roughly 100 emails a day through a script. If you own a domain you can use Resend instead (`RESEND_KEY` and `MAIL_FROM` instead of `MAIL_URL` and `MAIL_KEY`).

## Custom address (lingo.dpdns.org)

1. GitHub repo > Settings > Pages > Custom domain: type `lingo.dpdns.org` and Save (the file `CNAME` in this project does the same).
2. Where you manage the domain's DNS, add four **A** records for `@`: 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 (and, if you like, four **AAAA** records: 2606:50c0:8000::153 to 2606:50c0:8003::153). On Cloudflare, set them to DNS only (grey cloud).
3. Wait until GitHub shows the DNS check as successful (up to 24 hours), then tick **Enforce HTTPS**.
4. Firebase > Authentication > Settings > Authorized domains: add `lingo.dpdns.org`.
5. Worker secret `SITE_URL`: `https://yourname.github.io/lingo/,https://lingo.dpdns.org/` (both while moving, later just the new one). Turnstile widget: add the hostname `lingo.dpdns.org`.
6. On every phone: open the new address, sign in again, add it to the Home Screen again and re-enable notifications (a new address is a new app for the browser).

## Updating the site

Upload the changed files. When you change CSS or JS, also raise the version number (`VER` in `js/loader.js`, and `?v=` in the `<link>` tags in `index.html`) so phones fetch the new files instead of old cached ones.

## Secrets

Public by design (safe in the repo): the Firebase web config and the web push key.
Never commit: the DeepL key and the Firebase service account `.json`. They live only in Cloudflare secrets. `.gitignore` blocks common secret file names.

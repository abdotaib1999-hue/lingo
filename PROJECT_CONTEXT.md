# Lingo - project context

Keep this file current when the architecture changes.

## Architecture decisions

- **No build step.** Static files on GitHub Pages. No npm, no bundler.
- **Classic scripts sharing one global scope.** `js/loader.js` (a module) imports the Firebase SDK and copies the functions it needs onto `window`, then adds each file in its list with a `<script>` tag, one at a time, in order. Top-level `const`/`let`/`function` in one file are visible to the files after it, exactly like the old single file. This is a stepping stone: moving to real ES modules later means adding `import`/`export` per file.
- **Load order matters** only for code that runs at load time (wiring `onclick`s, building DOM). Functions are only called later, so cross-file calls are safe.
- **Add a feature:** create `js/features/name.js`, then add its path to `FILES` in `js/loader.js` (before `main.js`).
- **Config lives in `js/config.js`.** Secrets never go in the repo.

- **Opening splash.** `css/splash.css` and `js/splash.js` are linked straight from `index.html` (not through the loader) so the splash shows at once. `js/main.js` calls `window.splashReady()` when the first screen is ready; the splash then assembles the logo and fades out (at least ~3.5 s, longer if the app is slow; it gives up waiting after 20 s).

- **Profile tab** is a hub of pages routed by the address bar: `#profile`, `#profile/account`, `#profile/look`, ... (`js/features/profile-hub.js`). Browser Back and the edge swipe move between pages; Back from the hub returns to the chat list. Account changes save as you go (name when you leave the field, language and photo at once).
- **Delete account** removes `users/{uid}`, `usernames/{name}` and the Firebase sign-in (needs a sign-in within the last ~5 minutes; the rules allow owners to delete their own two documents). Chats and messages stay for the other person.
- **Tab bar pill:** `js/features/tab-bubble.js` slides the active pill between tabs with a spring (watches the `on` class, so no other file needs to know about it).
- **App shell:** `css/shell.css` and `js/shell.js` (linked from `index.html`) stop page dragging, pinch/double-tap zoom and text selection outside input fields. Scrollable areas still scroll. New scrollable areas need `overflow:auto` (the script checks it).
- **Email code step** (`js/features/otp.js`, Worker routes `/otp/send` and `/otp/verify`): after every sign-in (email or Google) the Worker emails a 6-digit code (Cloudflare Email Service, or Gmail relay / Resend). 10 minutes, 5 tries, 1 email per 45 s, 5 per hour per account, 3 per day per address, 5 per hour per IP, `OTP_DAILY` (default 80) per day for the app, plus a Turnstile human check. Only a hash is stored (`otp/{uid}`, written by the Worker). A correct code adds the sign-in's `auth_time` to the user's custom claim `otp` (last 5 devices); `firebase/firestore.rules.with-email-code` requires it and the Worker refuses translate/push without it. Off unless `CFG.otp` is true and the Worker has a mail provider.
- **Legal and consent:** the pages are in `legal/` (fill `legal/operator.js`). After sign-in `js/features/legal.js` shows "Before you start" until `users/{uid}.consent.v` equals `LEGAL_VERSION`; new users accept before the profile setup and the consent is saved when the profile is created. The policy text must match what the app really does (what is stored, who receives it): update it when you add features or services.
- **Sounds:** `js/features/sounds.js` plays the files in `assets/sounds/` (login, message sent, message deleted, new conversation, incoming message, button taps). Switch: Profile > Appearance > Sounds (`PR.snd`). Elements with `data-nosound` do not play the tap sound. Phones need a first tap to unlock audio (done once, silently).
- **Dialogs:** never use `alert`, `confirm` or `prompt`; use `askDialog`, `confirmAsk` or `askText` from `js/features/dialogs.js`.

## Load order (js/loader.js)

config, core/firebase, core/utils, core/api, core/icons, i18n/languages, i18n/strings, i18n/i18n, core/state, core/users, then features: appearance, auth, login-card, profile, chat-list, conversation, composer, message-sheet, chat-settings, intro, app-lock, groups, pin-ui, group-popup, add-friend, presence, notifications, emoji, and last main.js (starts the sign-in listener).

## Data model (Firestore)

- `users/{uid}`: name, username, lang, photo (small data URL), tokens (push), lastActive, showOnline
- `usernames/{name}`: { uid } (created once, keeps names unique)
- `chats/{id}`: members, status (pending|active), from, last, lastFrom, updated, seen.{uid}, unread.{uid}, typing.{uid}, muted.{uid}, hidden.{uid}, blocked; groups add group:true, name, admin
  - one-to-one id = the two uids sorted and joined with "_"
  - `messages/{id}`: from, text, lang, t, tr.{LANG}, src, rx.{uid}, re, img, loc, edited
  - `photos/{id}`: from, data (data URL), expireAt (deleted after 15 days)
- `invites/{gid_uid}`: group invitations (gid, gname, from, fromName, to)

Rules: `firebase/firestore.rules`.

## Translation

The reader's own device asks the Worker (`/translate`) to translate a message into the reader's language, then saves the result on the message (`tr.{LANG}`), so each language is translated once. Free limit: 500K characters a month (DeepL API Free).

## Worker (worker/worker.js)

`/translate` (batch, capped at 4000 characters), `/push` (Firebase Cloud Messaging). Every request needs a signed-in Firebase user and the site's origin. Secrets: DEEPL_KEY, FIREBASE_API_KEY, SERVICE_ACCOUNT, SITE_URL.

## Conventions and quirks

- Interface text goes through `_("English text")`; add new strings to `js/i18n/strings.js` (rows with only the English text are translated on demand).
- Element ids are global. Keep them unique (several files look elements up with `$("#id")`).
- The function that opens a chat is `openChat()`. Never name a global function `open`, `close`, `print` or anything else the browser already has: it replaces the browser's own and breaks things (Firebase's Google sign-in window did).
- Free-plan limits: Firestore 50K reads and 20K writes a day, 1 GiB storage. Photos are small data URLs inside Firestore.
- Animations use the Motion library from a CDN (`index.html`); the app works without it, just without animation.

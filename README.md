# Little Chat

Self-hosted Instagram comment-to-DM automations for one Business or Creator account. When someone comments a keyword on your reel, Little Chat sends them a private reply. It can also post a public reply and send one follow-up message after they answer.

Each installation serves **one owner**. You run your own copy with your own Meta app, secrets and database. There is no public signup, no multi-account management and no hosted service. Little Chat isn't affiliated with Meta or Instagram.

The admin interface lives at `/admin`, behind a single password. The site has no public homepage (`/` returns 404), and the public privacy pages never link to the admin.

## Requirements

- Node.js 22.16 or newer
- An Instagram **Business or Creator** account
- A [Meta for Developers](https://developers.facebook.com/apps/) app you create yourself
- A public HTTPS URL for Instagram's webhooks: either an always-on server with a domain (Docker + Caddy) or a Vercel project with a Turso database

## Install with an AI agent

You can let a coding agent such as Claude Code or Codex do the setup. Open this repository with your agent and paste:

> Install Little Chat from this repository. Read AGENTS.md and README.md first. Get it running locally, then help me deploy it. Ask which hosting option I want before creating paid resources. Generate fresh secrets without printing them in chat. Guide me through the Meta account steps you cannot complete. Verify a real comment-to-DM delivery before saying the integration works.

[AGENTS.md](AGENTS.md) gives the agent the install steps and the rules for changing the code safely. You'll still need to do some steps yourself: signing in to Meta, accepting the tester invitation in Instagram, and sending a real test comment from a second account.

## Try it locally

```sh
npm ci
npm run setup
npm start
```

Open **http://127.0.0.1:3000/admin**. Your generated password is in **LOCAL_ACCESS.md**. No username or registration is needed. Save the password in a password manager, change it under **Instagram setup** if you like, then delete `LOCAL_ACCESS.md`.

`npm run setup` creates `.env` with freshly generated secrets, and it refuses to overwrite an existing `.env`. Keep `.env`, the encryption key and the database private and backed up. Neither `.env` nor the password file is served by the website or included in Docker images.

`npm start` builds the admin interface first. Instagram can't reach `127.0.0.1`, so live comments only arrive once you deploy. You can still create draft automations locally.

## Deploy

Pick one:

| | Docker + Caddy | Vercel + Turso |
| --- | --- | --- |
| Runs on | Any always-on server you control (VPS, home server) | Vercel serverless functions |
| Database | SQLite file in a Docker volume | Turso (hosted libSQL) |
| HTTPS | Caddy gets a certificate automatically | Provided by Vercel |
| Background work | A worker process inside the app | Vercel Queues (currently beta) and a daily cron |

Never point a serverless deployment at a local SQLite file: Vercel's filesystem is temporary. Check each provider's current pricing and limits before you create resources.

### Option A: Docker + Caddy

You need a server with Docker Compose, ports 80 and 443 open, and a domain (e.g. `chat.yourdomain.com`) whose DNS points at the server.

1. Clone this repository on the server. Generate secrets: `node scripts/setup.js` needs only Node 22.16+, with no `npm ci`. Alternatively, run `npm run setup` on your own computer and copy the resulting `.env` to the server.
2. Edit `.env`:
   - `APP_URL=https://chat.yourdomain.com` (your exact HTTPS origin, no trailing path)
   - `PRIVACY_CONTACT`: how people can reach you about their data, e.g. `@yourhandle on Instagram`
   - `PRIVACY_PROVIDERS` (optional): one sentence naming where it runs, e.g. `Hetzner hosts the server and its database.`

   `compose.yaml` sets `NODE_ENV=production`, `HOST`, `PORT`, `DATABASE_PATH` and `TRUST_PROXY=1` for you.
3. Start it:

   ```sh
   docker compose up -d --build
   ```

4. Check `https://chat.yourdomain.com/health`, then log in at `/admin` with the password from `LOCAL_ACCESS.md`.

To update later, pull the new code and run `docker compose up -d --build` again. The database lives in the `app-data` volume; back it up together with `.env` (see [Backups](#backups)).

### Option B: Vercel + Turso + Vercel Queues

1. Import your copy of this repository as a new Vercel project.
2. Create a Turso database (for example from the project's **Storage** tab) and connect it, so that `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are set. Use a **new, empty** database for a fresh install.
3. Generate secrets by running `npm run setup` on your computer, then copy these values from the new `.env` into the Vercel project's environment variables for Production:
   - `SESSION_SECRET`, `ENCRYPTION_KEY`, `ADMIN_PASSWORD_HASH`, `WEBHOOK_VERIFY_TOKEN`
   - `CRON_SECRET`: a separate random value of at least 32 characters, e.g. from `node -e "console.log(crypto.randomBytes(32).toString('hex'))"`
   - `APP_URL`: your deployment's HTTPS origin (e.g. `https://your-project.vercel.app` or your custom domain)
   - `NODE_ENV=production`
   - `PRIVACY_CONTACT`: how people can reach you about their data

   On Vercel, `TRUST_PROXY` defaults to `1` and `PRIVACY_PROVIDERS` defaults to naming Vercel and Turso. Your admin password is the one in the local `LOCAL_ACCESS.md`.
4. Deploy. `vercel.json` configures a private queue consumer and a daily maintenance cron. Webhooks store events and enqueue a wakeup before acknowledging Meta; if the queue fails, the webhook returns 503 so Meta retries. Queue messages contain no Instagram data.
5. Check `/health`, then log in at `/admin`.

Never point preview deployments or tests at your production database.

## Connect Instagram

Live delivery needs your own Meta app, your account's authorization and the deployed HTTPS URL. No Instagram credentials are bundled. Meta changes its dashboard and access rules over time, so check the [official setup guide](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/get-started/) if a step looks different.

1. Use an Instagram **Business or Creator** account.
2. Create an app at [Meta for Developers](https://developers.facebook.com/apps/) and add **Instagram API with Instagram Login**. This implementation doesn't use Facebook Page access tokens.
3. Add your Instagram account to the app and accept any tester invitation in Instagram. In Instagram's settings, allow connected tools to access messages.
4. Configure `instagram_business_basic`, `instagram_business_manage_comments` and `instagram_business_manage_messages`. Standard access can serve accounts that have a role on your own app; Meta's restrictions and any required review still apply.
5. In the Meta app dashboard, open **Instagram → API setup with Instagram business login** and click **Generate token** next to your account. These tokens are long-lived (60 days). Paste the token and the app secret into **Instagram setup** in Little Chat. The app verifies the account and encrypts the stored credentials with AES-256-GCM.
6. In Meta's Instagram webhook settings, enter the callback URL and verify token shown on Little Chat's setup screen. Verify and save, then subscribe to the `comments` and `messages` fields.
7. Add your deployment's `/privacy` and `/data-deletion` URLs to the Meta app.
8. Refresh Little Chat's setup screen and click **Enable Instagram webhooks** to subscribe the account.
9. Create an automation, paste a reel or post link from the same account, and click **Save & turn on**. The app checks the link against your account's media before activating it.
10. From a **different** Instagram account, leave a new comment containing the keyword. Check that the DM, the optional public reply and Little Chat's **Activity** screen all show it. Reply to the DM to test an optional follow-up. A successful test webhook in Meta's dashboard doesn't prove live comments are delivered; only a real comment does. If you're moving from another automation tool, pause its matching rule so both don't reply.

Long-lived tokens are refreshed automatically once a day. They must be at least 24 hours old and unexpired. Revoked tokens and refresh failures are shown in the app and require reconnecting.

## What an automation does

- Matches comma-separated keywords as whole words/phrases, ignoring case. `GUIDE please!` matches `guide`; `guideline` does not.
- Sends one initial private reply per matching comment, addressed with Meta's `recipient.comment_id`.
- Optionally posts a public reply only after Instagram accepts the DM.
- Optionally sends one follow-up after that person's first text reply. It must be sent within Meta's 24-hour reply window. If the person triggered multiple automations, the most recent successfully sent initial DM determines the follow-up.
- Ignores owner comments, reply comments with a parent ID, message echoes, expired incoming events, and duplicate webhook event IDs.
- Uses the oldest matching automation if more than one keyword rule matches. Exact duplicate keyword rules for a reel cannot both be activated.
- Drafts and paused automations do not send. Editing cancels queued/failed/uncertain deliveries for the previous copy and resets pending follow-up state. An already in-flight request may finish.

## Delivery and recovery

Webhook requests must pass SHA-256 signature verification. Incoming events and outgoing jobs are stored in the database before acknowledging Meta. A background worker sends them (a persistent process with Docker, queue-triggered functions on Vercel), with backoff for definite rate-limit rejections.

“Sent” means Meta accepted a request, not that the recipient saw it. Instagram may put an initial DM in Message Requests. A private reply has a seven-day limit from the comment; Instagram is the final authority on eligibility. Follow-ups require the recipient to reply first.

Timeouts, server errors and interrupted sends have an unknown outcome. They appear as **Check Instagram**, and are not automatically sent again. Check the account before retrying and confirm it was not already sent. Dismiss sends you do not want retried. Failed DMs block their public comment reply. Event IDs and delivery records survive server restarts.

Workers claim each delivery atomically in the database. In-flight sends are left alone across cold starts. Claims older than five minutes are moved to manual review, never blindly resent. Definite throttling rejections get delayed wakeups. The daily maintenance run refreshes credentials and recovers pending work if a queue notification was lost. Database failures during a send remain ambiguous and require checking Instagram.

## Email alerts (optional)

Once a day, during the maintenance run, Little Chat checks the Instagram token and emails you if:

- Instagram rejects the token, so nothing can be sent (reminders every three days until it is fixed, then one "working again" email);
- the token still works but its daily refresh failed, or it expires within 14 days;
- any DM or comment reply failed or moved to manual review since the previous check.

Emails contain no tokens, secrets or commenter data, only what is wrong and a link to the admin page. Brief network or Instagram server errors do not trigger an alert.

To turn alerts on, create a [Resend](https://resend.com) account, create an API key with sending access, and set:

- `ALERT_EMAIL_TO`: your email address. With Resend's default test sender this must be the email you signed up to Resend with.
- `RESEND_API_KEY`: the Resend API key.
- `ALERT_EMAIL_FROM` (optional): a sender on a domain you verified in Resend. Defaults to `Little Chat <onboarding@resend.dev>`.

Set both of the first two, or neither. Restart (Docker) or redeploy (Vercel) after changing them.

## Backups

Instagram credentials in the database are encrypted with `ENCRYPTION_KEY`. A database backup is useless without that key, and the key without the database restores nothing, so **back up the database and `.env` together**. Never reset or wipe a running installation to fix setup problems.

## Password recovery

With shell access and the correct `.env`:

```sh
npm run reset-password
```

This resets the password in the configured database, signs out all sessions, and writes the new password into `LOCAL_ACCESS.md`. Changing `ADMIN_PASSWORD_HASH` in `.env` alone does not reset an existing database; it only seeds the first login.

For Docker, reset inside the app container, then read its password file:

```sh
docker compose exec app node scripts/reset-password.js
docker compose exec app cat data/LOCAL_ACCESS.md
```

## Moving an existing local database to Turso

This is only for migrating an installation that already has data. A fresh Vercel install starts with an empty database and doesn't need it.

Put the destination Turso credentials in a separate file such as `.env.production.local`, then run:

```sh
node --env-file=.env --env-file=.env.production.local scripts/migrate-to-turso.js
```

The script refuses a non-empty destination, copies encrypted credentials without printing them, skips sessions and pauses all automations. Production must use the **same** `ENCRYPTION_KEY` as the source database, or the stored credentials can't be decrypted.

## Configuration reference

| Variable | Required | Notes |
| --- | --- | --- |
| `SESSION_SECRET`, `ENCRYPTION_KEY`, `ADMIN_PASSWORD_HASH`, `WEBHOOK_VERIFY_TOKEN` | Yes | Generated by `npm run setup`. Unique per installation. |
| `APP_URL` | Yes | Your exact public origin. Must be HTTPS when `NODE_ENV=production`. |
| `PRIVACY_CONTACT` | In production | Shown on `/privacy` and `/data-deletion`. |
| `PRIVACY_PROVIDERS` | No | One sentence naming your hosting and database providers. |
| `TRUST_PROXY` | No | `1` behind exactly one trusted reverse proxy. Defaults to `1` on Vercel, `0` elsewhere. |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `CRON_SECRET` | On Vercel | |
| `DATABASE_PATH` | No | Local SQLite path. Defaults to `./data/little-chat.sqlite`. |
| `META_API_VERSION` | No | Defaults to `v24.0`. Use a version your Meta app supports. |
| `ALERT_EMAIL_TO`, `RESEND_API_KEY`, `ALERT_EMAIL_FROM` | No | Email alerts, see above. |

## Development

The admin is a React app in `web/`, built with Vite, Tailwind CSS and [shadcn/ui](https://ui.shadcn.com) into `public/app/` (ignored by Git). The server is Express in `src/`, and the admin talks to it through a JSON API under `/admin/api`. See `DESIGN.md` for the design system.

```sh
npm run dev        # rebuilds the admin once, then restarts the server on changes
npm run dev:web    # in a second terminal: rebuilds the admin on changes
npm run check
npm test
npx playwright install chromium
npm run test:browser
```

The backend suite covers authorization, CSRF, password attempts, signed webhooks, duplicate deliveries, matching, activation, pausing, message windows, restart recovery, retries, credential storage and the Graph API adapter. The browser checks run the full login → draft → preview → validation → settings → logout flow at desktop and mobile widths, using an isolated database and fake API responses; they never send messages. Screenshots go to `test-results/` (ignored by Git).

Passing tests doesn't prove that a deployment is live. Only a real comment from another account does.

## API references

- [Meta's Instagram setup guide](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/get-started/)
- [Meta's maintained Instagram API collection](https://github.com/fbsamples/messenger-platform-samples/blob/main/postman/instagram-platform-api.postman_collection.json), including private replies, comment replies, webhook formats and account subscriptions
- [Refresh long-lived access tokens](https://developers.facebook.com/docs/instagram-platform/reference/refresh_access_token/)

## Security

See [SECURITY.md](SECURITY.md) to report a vulnerability privately.

## License

[MIT](LICENSE)

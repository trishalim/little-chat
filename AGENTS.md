# Installing and maintaining Little Chat

Little Chat is a self-hosted, single-owner Instagram automation app. Each operator runs their own installation with their own Meta app, professional Instagram account, secrets and database. It is not a multi-user service. Keep the interface simple.

## Suggested prompt for operators

> Install Little Chat from this repository. Read AGENTS.md and README.md first. Get it running locally, then help me deploy it. Ask which hosting option I want before creating paid resources. Generate fresh secrets without printing them in chat. Guide me through the Meta account steps you cannot complete. Verify a real comment-to-DM delivery before saying the integration works.

## Install workflow

1. Read README.md, .env.example, package.json and the chosen deployment configuration (`compose.yaml`/`Caddyfile` or `vercel.json`). Check that Node.js is at least 22.16.
2. Run `npm ci`, `npm run setup`, `npm run check` and `npm test`. Setup refuses to overwrite `.env`; never delete existing configuration to work around that. Do not source `.env` as shell code.
3. Run `npm start` (it builds the React admin in `web/` into `public/app/` first), then check `/health` and `/admin/login`. `/` returns 404 on purpose. The generated password is in the git-ignored `LOCAL_ACCESS.md`. Don't paste credentials into logs, commits, issues or chat unless the operator asks for them.
4. Choose a deployment with the operator: Docker + Caddy on an always-on server, or Vercel + Turso + Vercel Queues. Never put local SQLite on a serverless filesystem. Follow the matching README section. Check provider pricing and beta status at deployment time.
5. Generate unique secrets for every installation. Migrating an existing encrypted database must keep its `ENCRYPTION_KEY`; a new empty database doesn't need the migration script. Never point tests or preview deployments at a production database.
6. Set `PRIVACY_CONTACT` (required in production) and, where needed, `PRIVACY_PROVIDERS` to accurate public information. Meta authorization, tester acceptance, business verification and app review may require the operator. Don't claim that publishing a Meta app grants every permission; consult Meta's current documentation.
7. Verify the HTTPS webhook and the account subscription. Keep new automations paused until the operator is ready. Get an authorized real test comment from another Instagram account and check the private reply, the public reply and Activity. Synthetic tests don't prove live delivery.

## Maintenance rules

- Check `git status` before editing. Use the existing async database and queue interfaces.
- Never log tokens, app secrets, webhook verify tokens, session cookies or raw webhook payloads.
- Keep atomic job claims and duplicate-event protection. An ambiguous send must stay in manual review; never retry it blindly.
- Back up the database and encryption key together. Never reset or wipe a running installation as part of setup.
- The admin UI is React + shadcn/ui in `web/`; follow `DESIGN.md`. The Content-Security-Policy allows only same-origin scripts, styles and fonts, so self-host everything and avoid components that inject `<style>` tags. Never send tokens or app secrets to the browser.
- Run `npm run check` and `npm test` after backend changes, and `npm run build` after admin changes. `npm run test:browser` uses isolated test data and needs Playwright Chromium (`npx playwright install chromium`).

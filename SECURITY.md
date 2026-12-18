# Security policy

## Reporting a vulnerability

Please report security problems privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability**. Don't open a public issue for anything that could put installations at risk.

Include what you found, how to reproduce it and which version or commit you tested. Never include real access tokens, passwords or other people's Instagram data in a report.

This is a small volunteer project, so there is no guaranteed response time. Confirmed issues are fixed on the main branch and noted in the release notes.

## Scope

In scope: the code in this repository, including authentication, webhook signature checks, credential encryption, job delivery and the Docker/Vercel configuration it ships.

Out of scope: the security of your own server, hosting account, Meta app or Instagram account, and vulnerabilities in Meta's platform itself (report those to Meta).

## Operating an installation safely

- Generate fresh secrets with `npm run setup` for every installation and never share them.
- Keep `.env`, `LOCAL_ACCESS.md` and the database private. Back up the database and `ENCRYPTION_KEY` together.
- Serve the app only over HTTPS, and set `TRUST_PROXY=1` only behind one trusted reverse proxy.
- Keep dependencies and your Node.js runtime up to date.

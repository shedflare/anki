# Shedflare Anki

A calm, self-hosted spaced-repetition app deployed to your own Cloudflare account. Anki is a standalone Shedflare project; the optional Shedflare suite is not required.

## Requirements

- Node.js 22.12 or newer
- pnpm 11.9
- A Cloudflare account
- An external Shedflare Auth issuer for the initial `0.1.x` release

## Setup

```sh
git clone git@github.com:shedflare/anki.git
cd anki
pnpm install
cp shedflare.config.example.jsonc shedflare.config.jsonc
cp .dev.vars.example .dev.vars
pnpm check
pnpm test
pnpm build
```

Set `appUrl`, `ownerEmail`, and the external Auth issuer in `shedflare.config.jsonc`. The same values can be supplied non-interactively with `SHEDFLARE_APP_URL`, `SHEDFLARE_OWNER_EMAIL`, `SHEDFLARE_AUTH_MODE=external`, and `SHEDFLARE_AUTH_ISSUER_URL`.

## Deploy

Review a temporary-stage plan before deploying:

```sh
pnpm plan --stage pilot
pnpm deploy:stage --stage pilot
pnpm destroy:stage --stage pilot
```

Non-production stages receive derived subdomains. For example, a configured `https://anki.example.com` becomes `https://anki-pilot.example.com` for stage `pilot`.

Production deployment is explicit:

```sh
pnpm deploy
```

Alchemy owns the Worker and D1 lifecycle. Never point a test stage at production resource names.

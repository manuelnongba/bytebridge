# Cloudflare server

ByteBridge's hosted backend uses Workers and SQLite-backed Durable Objects.

**Server:** https://bytebridge-server.eanongba19.workers.dev

## Setup

From the repository root, install dependencies with `npm install`, then sign in and add secrets through the prompts:

```sh
npx wrangler login
npx wrangler secret put OPENROUTER_API_KEY --config cloudflare/wrangler.jsonc
```

Secrets only need to be set initially or when rotated. AI is enabled in `wrangler.jsonc`; set `AI_ENABLED` to `"0"` to disable it. The model and request limits are configured there too.

## Deploy updates

```sh
npm run cloudflare:typecheck
npm run cloudflare:build
npm run cloudflare:deploy
```

`cloudflare:build` checks the deployment bundle without publishing. Keep the Durable Object migrations in `wrangler.jsonc`.

Open the server's `/health` endpoint and confirm `ok: true` and `configured: true`. In ByteBridge, choose **New room**, enter a display name, and share the invitation. No signup or server creation key is required.

Room creation limits persist in the `CREATION_LIMITER` Durable Object. Keep both migrations; `v2` adds this limiter while existing rooms stay intact. Configure `ROOMS_PER_DEVICE_PER_HOUR` (default `5`), `ROOMS_PER_IP_PER_HOUR` (`50`), and `ROOMS_PER_HOUR` (`200`) in `wrangler.jsonc`. These are rolling-hour limits on creation attempts. Device IDs are random, resettable identifiers saved per app profile and server; network and global limits also apply. Clients without a device ID use a network-scoped fallback. Counter storage hashes identifiers rather than saving raw IP addresses.

Room owners and invitation holders still need their private room credentials to connect. Saved rooms, folder access, and ownership remain on the local app profile; clearing it can lose access. This version does not offer account recovery or cross-device session syncing. AI request limits and room storage limits remain in place.

Keep Cloudflare Access protection off for this endpoint; ByteBridge handles room access itself.

## Local development

Copy `.dev.vars.example` to `.dev.vars` inside this folder and fill in local secrets, then run:

```sh
npm run cloudflare:dev
```

Use the localhost URL printed by Wrangler. Local rooms are separate from deployed rooms; existing Node-server rooms are not migrated automatically.

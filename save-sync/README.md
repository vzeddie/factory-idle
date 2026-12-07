# Foundry Floor save service

This Cloudflare Worker stores the current factory save and hashes of its linked-device tokens. Pairing codes are single-use and expire after five minutes. Disconnecting the last device removes its hosted save. A linked device can disconnect all other devices and invalidate the outstanding pairing invitation while keeping its own link. The service operator can read hosted saves.

## Deploy from Cloudflare

In **Workers & Pages**, create a Worker from this GitHub repository:

- Project name: `foundry-floor-save-sync`
- Production branch: `main`
- Root directory: repository root
- Build command: leave blank
- Deploy command: `npx wrangler@4 deploy --config save-sync/wrangler.toml`
- Preview builds and Cloudflare Access: off

The Worker creates its Durable Object storage on deployment. The configuration allows browser requests from `https://vzeddie.github.io`. If the game moves, set `SAVE_ORIGIN` to its new origin.

To deploy from a terminal, use the same deploy command after signing in with `npx wrangler@4 login`.

The official Pages workflow uses the deployed `foundry-floor-save-sync.vzeddie.workers.dev` address. Set the GitHub Actions repository variable `SAVE_SYNC_URL` to use a different HTTPS origin, or to `off` to disable sync on the next Pages deployment. Save sync is opt-in. Players can transfer saves using **Download save** and **Import save** in the game menu.


## Daily signup cap

The Worker can create up to 100 new save slots per day across all locations. The counter resets at midnight UTC. The cap applies when players first enable sync. Reading or updating a linked save and pairing another device still work at the cap.

Change `SIGNUPS_PER_DAY` in `save-sync/wrangler.toml` to adjust the cap, then deploy the Worker. Set it to `"0"` to pause new signups.

## Test locally

1. In one terminal, run `npx wrangler@4 dev --config save-sync/wrangler.toml --port 8790 --var SAVE_ORIGIN:http://127.0.0.1:8791`.
2. In another terminal, run `node save-sync/smoke-test.mjs`. It creates a disposable save and verifies pairing, stale-write rejection, unlinking, and remote device revocation.

To exercise the cap, start Wrangler with a fresh temporary state directory and add `--var SIGNUPS_PER_DAY:1 --persist-to /tmp/foundry-signup-test`. Run `node save-sync/smoke-test.mjs --signup-cap` against that instance. Use a new state directory each time to start with a fresh counter.

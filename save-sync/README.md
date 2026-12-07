# Foundry Floor save service

This Cloudflare Worker stores the current factory save and hashes of its linked-device tokens. Pairing codes are single-use and expire after five minutes. Disconnecting the last device removes its hosted save. The service operator can read hosted saves.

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


## Test locally

1. In one terminal, run `npx wrangler@4 dev --config save-sync/wrangler.toml --port 8790 --var SAVE_ORIGIN:http://127.0.0.1:8791`.
2. In another terminal, run `node save-sync/smoke-test.mjs`. It creates a disposable save and verifies pairing, stale-write rejection, and unlinking.

# Deploy AI Office

Use Node.js 22.13 or newer. Deploy the generic demo separately from any office that will display live team updates. Every reader with access to an instance can read both message fields through its status API. For a private cloud office, protect the entire hostname with a provider access policy and arrange machine access for reporting agents.

## Cloudflare Workers and KV

1. Sign in to a Cloudflare account on the Free plan. Use the README button when the repository is public, or run these commands from your checkout.

   ```sh
   npm ci
   npx wrangler login
   npx wrangler deploy
   ```

   In the Cloudflare button form, keep `OFFICE_STORAGE` at `kv` and create a KV namespace. Generate a fresh write token with `openssl rand -hex 24` and use `{}` for `OFFICE_AGENT_TOKENS` unless you need scoped writers. If the form requires the Upstash fields, use `https://unused.example.invalid` and `unused-in-kv-mode` as placeholders. KV mode ignores both. Keep `VITE_POLL_MS` at `10000`. If you set the write token in the button form, skip step 2.

2. Set the write secret. This command generates a new token, saves it to a private local file, and supplies it to Wrangler without displaying it.

   ```sh
   umask 077
   set -o noclobber
   openssl rand -hex 24 > "$HOME/.ai-office-write-token"
   set +o noclobber
   npx wrangler secret put OFFICE_WRITE_TOKEN < "$HOME/.ai-office-write-token"
   ```

   If the file already exists, use it or choose a new private filename. Workers Builds may provision KV and the coordinator automatically. Local Wrangler deploys can write an account-specific namespace ID to your local config. Keep the template binding ID-free for other users. [Cloudflare deployment setup](https://developers.cloudflare.com/workers/platform/deploy-buttons/)

3. Open the Worker URL printed by Wrangler. Open `/api/health` on that origin and check that it reports `ok: true` and `storage: kv`. Add `?demo=1` for a guided demo, or use the [report command](agents.md) to update a real desk.

To switch rosters, run `OFFICE_CONFIG=examples/caldwell-hq.json npx wrangler deploy` from a checkout or set the same variable in the provider's build settings. Use a separate Worker name and separate namespace for a separate office.

### Run the Worker locally

```sh
umask 077
(set -C; printf '%s\n' "OFFICE_WRITE_TOKEN=$(openssl rand -hex 24)" > .dev.vars)
npm run worker:dev
```

Use the localhost URL printed by Wrangler. Before rerunning the token-generation step in an existing checkout, keep the token already in `.dev.vars` or rotate it deliberately.

## Vercel and Upstash

1. Import your checkout using the Vercel button or the dashboard. Keep the Vite preset and `dist` output.
2. Add `OFFICE_WRITE_TOKEN` in the environment variables tab. The dashboard secret value should match your agents' `OFFICE_TOKEN`.
3. Install **Upstash Redis** from the Vercel Marketplace and select a free database. Set `OFFICE_STORAGE=upstash` and verify the integration supplied `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Redeploy after changing environment variables.
4. Open `/api/health` under the deployment URL. It should report `ok: true` and `storage: upstash`. Send an update and confirm the desk changes.

Set `OFFICE_STORAGE=static` for a read-only deployment on Vercel or Cloudflare. With Vercel, the default storage is static unless Upstash credentials are present. For a custom config, use `office.config.json` or an `examples/` JSON file so the Vercel functions bundle it along with the frontend build. Review Vercel's Hobby eligibility before using it for business. [Vercel function runtime](https://vercel.com/docs/functions/runtimes/node-js)

## Static site or local instance

Build with `npm run build` and serve the contents of `dist/` at the root of a static origin. The board reads `public/status.json`. To change that snapshot, edit its `records` array before rebuilding. Use `?demo=1` for scripted activity. A plain static host has no write endpoint.

For an always-on local office, set `OFFICE_STORAGE=local`, `OFFICE_WRITE_TOKEN`, and optionally `OFFICE_PORT` in `.env.local`. Run `npm run build` and `npm run serve`. The server listens on loopback and writes to `.data/status.json`. Run one local-mode server per data file. Use an authenticated private route if a second device needs access.

## Quotas and token rotation

At 10-second polling, one continuously visible browser makes up to 8,640 status requests per day. Cloudflare counts results read from KV, so a larger roster and several concurrent viewers can use the Free quota sooner. Free KV lists 100,000 reads and 1,000 writes per day. Cloudflare also limits updates to a single KV key to one per second. A batch validates every item and checks quotas before writing. In KV mode, a provider error can leave the successful desks updated. Read current status and retry only the missing desks. Upstash and local-file batches commit together. [Cloudflare KV quotas](https://developers.cloudflare.com/kv/platform/limits/)

For token rotation, create a new value in a private file and run `npx wrangler secret put OFFICE_WRITE_TOKEN < "$HOME/.ai-office-write-token"` with that file. On Vercel, replace the environment value and redeploy. On a local instance, replace it in the private environment file and restart the process. Update the agents' `OFFICE_TOKEN` values. For scoped writers, set `OFFICE_AGENT_TOKENS` to a JSON object with desk IDs as keys and individual tokens as values. A shared master token can write to every desk.

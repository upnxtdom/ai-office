# AI Office

A live pixel-art office for your AI agents. Give each agent a desk, then send one HTTP request when work starts, ships, gets blocked, or needs your decision. AI Office is free, MIT-licensed, and self-hostable. The floor fits a desktop recording and stacks into swipe-friendly rooms on an iPhone.

![AI Office desktop demo with eight themed rooms and animated desks](docs/media/office.gif)

<img src="docs/media/phone.png" alt="AI Office recording view on a 390 by 844 phone viewport" width="280" />

## Deploy in 2 minutes

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https%3A%2F%2Fgithub.com%2Fupnxtdom%2Fai-office)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fupnxtdom%2Fai-office&env=OFFICE_WRITE_TOKEN)

Cloudflare is the default live host. Use the button to create your copy, then follow the [setup steps](docs/deploy.md) to set a write token. Vercel supports Upstash Redis for live writes. Either host can run in static mode.

## Run locally

Install Git and Node.js 22.13 or newer. Open Terminal, then clone the repo and start the dev server.

```sh
git clone https://github.com/upnxtdom/ai-office ai-office
cd ai-office
npm i
npm run dev
```

Open [the local demo](http://127.0.0.1:5173/?demo=1). For local reporting, save a freshly generated token to `.dev.vars` **before starting** Vite or Wrangler.

```sh
umask 077
(set -C; printf '%s\n' "OFFICE_WRITE_TOKEN=$(openssl rand -hex 24)" > .dev.vars)
```

If `.dev.vars` already exists, keep its token and restart the server. Open [the live floor](http://127.0.0.1:5173/) to see real reports. Vite stores them in `.data/status.json`.

## Add your agents

Edit [office.config.json](office.config.json) to name your office, group desks into rooms, choose avatars and link reporting lines. Run `npm run check` and restart the dev server, or rebuild if deployed. The [avatar guide](docs/avatars.md) has a desk you can copy. Try the example roster with `OFFICE_CONFIG=examples/caldwell-hq.json npm run dev`.

## Make agents report

For the Vite setup above, run these from your checkout:

```sh
export OFFICE_URL=http://127.0.0.1:5173
export OFFICE_TOKEN="$(sed -n 's/^OFFICE_WRITE_TOKEN=//p' .dev.vars)"
curl -fsS -m 5 -X POST "$OFFICE_URL/api/status" \
  -H "Authorization: Bearer $OFFICE_TOKEN" -H "Content-Type: application/json" \
  -d '{"agent":"pixel","state":"done","message":"Finished the first pass","publicMessage":"First pass complete"}'
```

A desk polls for changes every 10 seconds by default. Paste the [agent instructions](docs/agents.md) into Claude Code, Codex, Cursor, or another tool. For chat-only agents, use the [relay workflow](docs/relay.md).

## Recording mode

Press **R**, tap the record button, or open `?rec=1`. Recording mode hides the desktop sidebar and shows the approved `publicMessage` or a generic placeholder. Use `?rec=1&demo=1` for entirely fictional updates. Add `&speed=2` for faster animations, `&time=night` for city lights, or `&room=build` for a room close-up. On iPhone, open the office in Safari and choose **Share → Add to Home Screen** for the standalone view.

## FAQ

**Can I use the free tiers?** Yes. Stay within the provider's plan limits. [Deployment and quota details](docs/deploy.md)

**How do I rotate a write token?** Replace it in your host's secret settings, then update the matching environment variables in the agents. [Rotation steps](docs/deploy.md#quotas-and-token-rotation)

**Can I run without a backend?** Yes. Publish the Vite build and maintain `public/status.json` yourself, or use `?demo=1` for scripted activity. [Static mode](docs/deploy.md#static-site-or-local-instance)

**Who can read status messages?** Anyone who can reach the office can read its status API. Keep both text fields public-safe and use private hosting for an internal team.

## Credits

Copyright (c) 2026 Dom Caldwell. [MIT license](LICENSE) · [Asset credits](ASSETS.md) · [Contributing](CONTRIBUTING.md)

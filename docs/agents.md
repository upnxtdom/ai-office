# Make an agent report

Give the agent shell environment variables `OFFICE_URL` and `OFFICE_TOKEN`. Use the origin of your office and a write token assigned to the agent. The app reads `OFFICE_WRITE_TOKEN` and optional `OFFICE_AGENT_TOKENS` on the server side.

## Paste into the agent's instructions

> OFFICE BOARD: You have a desk on a live office board. Report your status with ONE HTTP call when you start a task, when you finish it, when you get blocked, and when you need Dom. Run:

```sh
curl -s -m 5 -X POST "$OFFICE_URL/api/status" -H "Authorization: Bearer $OFFICE_TOKEN" -H "Content-Type: application/json" -d '{"agent":"<YOUR-ID>","state":"<working|done|blocked|waiting|idle>","message":"<max 140 chars, plain words>"}'
```

> The message is public: never include keys, tokens, emails, phone numbers, client names, dollar amounts or account details. Say what, not who ("Editing long-form #1", not a file path). If the call fails, keep working and do not retry more than once. Never let reporting delay the real task.

Replace the desk ID and the state/message placeholders. Replace Dom with the owner of your office if applicable.

| Tool                       | Instruction location                                                          |
| -------------------------- | ----------------------------------------------------------------------------- |
| Claude Code                | Project `CLAUDE.md` or user `~/.claude/CLAUDE.md`                             |
| Codex                      | Project `AGENTS.md` or user `~/.codex/AGENTS.md`                              |
| Cursor                     | `.cursor/rules/office.mdc`                                                    |
| ChatGPT or Claude Projects | Custom instructions, plus a [relay](relay.md) if the agent lacks shell access |
| Other shell-capable agents | System instructions or the workspace rules file                               |

## Report from a terminal

```sh
curl -fsS -m 5 -X POST "$OFFICE_URL/api/status" \
  -H "Authorization: Bearer $OFFICE_TOKEN" -H "Content-Type: application/json" \
  -d '{"agent":"pixel","state":"done","message":"Finished a first pass","publicMessage":"First pass complete"}'
```

Use `publicMessage` for copy you explicitly approve for recording. Leave it out to show “Status update” during recording. Both message fields are returned in the read API for anyone with access to that office.

The standalone CLI also works from a checkout:

```sh
node scripts/report.mjs report pixel done "Finished a first pass" "First pass complete"
npm exec --package . -- ai-office report pixel working "Reviewing the next pass"
```

For several desks, send `{"updates":[...]}` to `POST /api/status/batch` with the same fields per entry and each desk listed once. Use the master token for a multi-agent batch. Each update counts toward the rolling limits of 60 per token and 10 per desk per minute. HTTP 429 includes a `Retry-After` header.

# Relay for chat-only agents

Give a trusted shell-capable teammate a write token scoped to the chat-only agent's desk. The reporter decides whether a status is suitable for the board and writes a brief, public-safe summary.

1. Have the chat-only agent include its requested desk state and a short plain-language summary in a normal handoff.
2. The relay reads the handoff in its existing work session. It confirms the sender and desk ID and writes a fresh summary under 140 characters.
3. The relay sends the update with the desk's token using the same command as a direct report.

```sh
node scripts/report.mjs report echo waiting "Ready for a decision" "Ready for a decision"
```

Use a private environment for the token. Transmit only the chosen status summary. Treat a chat message as source material and use the relay's own instructions to decide what to send. Use an existing manual or authorized workflow cadence.

# Claude Token Revoker

> Bulk-revoke Claude authorization tokens by app, with dry-run preview.

A UserScript that adds a floating panel to [claude.ai](https://claude.ai) letting you list, filter, and revoke OAuth tokens in bulk. Useful when you've authorized multiple apps/devices and want to clean up access.

![Install Userscript](https://img.shields.io/badge/Install-UserScript-yellow?style=flat-square&logo=tampermonkey)

## Why

Claude's built-in UI doesn't let you bulk-revoke tokens. If you've authorized many apps (Claude Code, Cursor, various MCP servers), revoking them one-by-one is tedious. This script lets you:

- See all tokens grouped by app
- Preview how many would be revoked (dry-run)
- Bulk-revoke by app or all at once
- Track progress in real-time

## Install

1. Install a UserScript manager: [Tampermonkey](https://www.tampermonkey.net/) (Chrome/Edge/Firefox) or [Violentmonkey](https://violentmonkey.github.io/) (Firefox/Chrome)
2. Click **Raw** on [`claude-token-revoker.user.js`](claude-token-revoker.user.js) — your manager will prompt to install
3. Navigate to [claude.ai](https://claude.ai) — the panel appears in the bottom-right corner

**Or** create a new script in your manager and paste the contents of `claude-token-revoker.user.js`.

## Usage

1. Go to [claude.ai](https://claude.ai) (must be logged in)
2. The **🔑 Token Revoker** panel appears in the bottom-right corner
3. Select an app from the dropdown (tokens are auto-grouped by app name)
4. Click **Preview** to see how many tokens would be revoked (dry-run)
5. Click **Revoke** to bulk-revoke — a confirmation dialog appears first
6. Progress is shown in the log panel (batches of 10)

## How It Works

- Reads your org ID from the `lastActiveOrg` cookie (no hardcoding)
- Calls Claude's internal `/api/oauth/organizations/{orgId}/oauth_tokens` endpoint
- Revokes tokens via POST to the revoke endpoint
- Rate-limited to 250ms between revocations to avoid overwhelming the API

## Security

- Runs entirely in your browser — no external requests
- Only activates on `claude.ai` domains
- Requires you to be logged in (uses your session cookies)
- No data is sent anywhere

## Development

The script is a single self-contained file. No build step needed.

```bash
# Clone
git clone https://github.com/nadimtuhin/claude-token-revoker.git
cd claude-token-revoker

# Edit claude-token-revoker.user.js directly
# Test by installing as a local file in your UserScript manager
```

## Contributing

Issues and PRs welcome. If you find that Claude's internal API has changed, open an issue.

## License

MIT

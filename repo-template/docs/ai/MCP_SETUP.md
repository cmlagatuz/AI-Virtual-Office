# MCP and connector setup — opt in, one at a time

MCP is a tool interface, not a guarantee of agent communication or a permissions boundary by itself. Review each server, provider auth, repository scope, exposed tool list, data policy and quotas. Start read-only and local/synthetic. Never commit API keys or tokens. Use client-managed OAuth/secret storage. The `.example` files below are inert; inspect and enable only the required server. Confirm current syntax against official docs.

## VS Code
Use Command Palette `MCP: Add Server` or open the MCP customization UI. Workspace configuration is `.vscode/mcp.json`. Copy selected entries from `config/vscode-mcp.json.example` only after review; replace `APPROVED_DEV_PROJECT_REF` for Supabase. Authenticate GitHub/Supabase/Context7 only through supported sign-in. Review the actual available tools and use client approvals/sandbox. For read-only roles, keep write tools absent; use a separately authorized reporting channel. Do not assume another harness respects Copilot's `tools` allowlist. See [VS Code MCP docs](https://code.visualstudio.com/docs/agent-customization/mcp-servers).

## OpenCode
OpenCode reads project `opencode.json`. Optional MCP settings must be merged into that file, not pasted over existing permissions. See [OpenCode MCP docs](https://opencode.ai/docs/mcp-servers/). Use the config example in `config/opencode-mcp.json.example`; review each server and set `enabled` true only after approval. Start new session and check actual tool list. Do not grant broad permissions or bypass external-directory errors.

## Server notes
- GitHub: official remote read-only endpoint; verify repo scope and auth, read an issue, then test a separate approved report publisher with one synthetic comment/readback. Read-only MCP cannot publish. [GitHub configuration](https://github.com/github/github-mcp-server/blob/main/docs/server-configuration.md).
- Supabase: scope to explicitly approved nonproduction project and read-only. No production connector by default. [Supabase MCP](https://supabase.com/docs/guides/ai-tools/mcp). Read-only mode does not guarantee privacy; avoid sensitive data retrieval.
- Playwright: use a separate isolated browser with synthetic fixtures on authorized local/staging origins. Review package and pin version before launching; no browser extensions that grant existing user sessions, no unrestricted filesystem/evaluate/code-execution tools for untrusted clients. [Playwright MCP](https://github.com/microsoft/playwright-mcp). The example uses `@latest` for discovery only; replace with approved version before use.
- Context7: public framework documentation only; confirm current OAuth/key setup and rate limits. [VS Code setup](https://github.com/upstash/context7/blob/master/docs/clients/vscode.mdx).
- Firecrawl: optional, only for approved public URLs and budget; official OAuth setup [documentation](https://github.com/firecrawl/firecrawl-docs/blob/main/mcp-server.mdx). No recursive broad crawl or private-data upload. Configure manually via official docs rather than bundling a credential-bearing config.
- Context Mode: optional local plugin, see upstream README; inspect retention, SQLite/log storage and compatible client. Keep secrets out of captured context and follow workspace access policy.

## Capability test
For every server: verify identity, scope, allowed tools, one harmless read, no unexpected write tools, token redaction and stop/disconnect procedure. Record PASS/BLOCKED with receipt in project handoff. If unavailable, use documented manual workflow; never claim connected or use a different account to bypass limits.

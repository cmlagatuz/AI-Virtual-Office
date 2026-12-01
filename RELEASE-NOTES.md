# AI Virtual Office 1.1.0-preview.3

Setup validation identifies the exact employee and field, highlights incomplete rows, shows the count of configured employees, blocks progress to Instructions when fields are incomplete, and validates all roles before registration. Existing project selections retain their verified status. No provider calls are introduced. Windows/n8n and autonomous AI execution remain unqualified.

# AI Virtual Office 1.1.0-preview.2

Corrects the Fastify Owner authorization hook so successful authentication completes instead of hanging. Includes all preview.1 features. Still a testing candidate: live n8n, Windows and autonomous coding execution are not qualified.

# AI Virtual Office 1.1.0-preview.1 — execution workflow candidate

Includes atomic individual and selected-batch Owner approvals, n8n-triggered GitHub issue dispatch and PR reconciliation, optional existing local Ollama text analysis, workflow downloads, local credential reveal and guided portable ngrok setup/launcher. No automatic paid provider calls or GitHub merges. Coding-worker invocation still requires a separately authorized worker; GitHub issue creation alone does not execute AI. Windows/Docker/n8n integration remains to be tested. Preserve existing configuration and data.

# AI Virtual Office v1.0.1

Patch release: visible Owner and n8n runner token guidance, optional private phone monitoring, separate read-only viewer and Windows launcher. Preserve existing .env and project data when upgrading. For mobile setup see [PHONE-VIEW.md](docs/PHONE-VIEW.md). This does not add autonomous provider execution, public hosting or remote control. Actual phone/tailnet verification remains user-dependent.

# AI Virtual Office v1.0.0

First public distribution of AI Virtual Office. The Owner has authorized Version 1.0.0 for release with local installation, credentials, service availability and optional execution configured by each user. Release designation does not assert production qualification or support for unimplemented adapters.

## Install and start

1. Download the versioned source ZIP from GitHub and extract it to a new folder.
2. Install Node.js 24 LTS if not already installed.
3. Double-click `Start-AI-Office.cmd`. It prepares missing local configuration and application dependencies only. It does not install Docker or n8n or overwrite an existing .env file.
4. Open http://localhost:5173 (or the address printed by the server).
5. The wizard detects existing healthy Docker/n8n services and skips their installation page. If they are stopped, start the existing services; do not create a second container.
6. Register an authorized GitHub repository or local directory, choose the models for all 11 roles and save. Open office/.env privately to obtain the generated local Owner token. Download the role instructions.
7. At Step 5 click Download AI Office workflow JSON. Import in n8n, configure Header Auth with Authorization: Bearer followed by the separate OFFICE_RUNNER_TOKEN from office/.env, and activate the workflow. Verify project access and n8n, then enter the office.

See [SETUP.md](docs/SETUP.md). Preserve existing data and credentials; never share or commit .env.

## Included

- Owner's enhanced HTML and embedded artwork, unchanged.
- Live local office, task board, organization and Owner task decisions.
- Six-step wizard with automatic prerequisite skipping and direct n8n JSON download.
- Project-specific employee/provider settings and character-bounded instruction files.
- Local authenticated directive receipts and optional explicitly enabled metadata-only Ollama analysis.

## Verification and capability boundaries

The preceding revision passed 13 isolated infrastructure/wizard assertions with mocked Docker and HTTP. Previous standalone demo and local-runner tests covered subsets of behavior. Actual Windows launcher execution, live Fastify startup, Docker/n8n workflow import and end-to-end browser integration have not been qualified. The imported workflow acknowledges directives; it does not invoke ChatGPT/Codex/Claude Code or write repositories. Provider choices are configuration only until authenticated execution adapters exist. No production deployment or automatic spending is enabled.

Users are responsible for following the installation guide and authorizing only their own repositories, providers and execution permissions. Start with a nonproduction project and no destructive permissions. Never expose the local server or commit credentials.

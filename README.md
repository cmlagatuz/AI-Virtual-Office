# AI Virtual Office

**Development preview (1.1.0-preview.3)** — provisional, not a release. [Historical release notes](RELEASE-NOTES.md).

A local-first, animated workspace for monitoring AI engineering teams. Register GitHub repositories or local project folders, assign recorded directives and follow agent-reported task states from a furnished isometric office.

## Interactive offline demo

Download [demo.html](demo.html) using GitHub's Raw/Download raw file control, save it as an HTML file and open it in your browser. No installation is required. The standalone demo adapts the application renderer, adds simulated Docker/n8n switches and includes Office, Task Board, Approvals and Organization. All tasks and decisions are synthetic; it cannot control Docker or execute agents. Demo script was exercised with a mocked DOM/Canvas (startup, task review, approval, partial outage, shutdown and recovery); actual browser rendering has not been verified.

## Features

- Office, Task Board, Approvals (Owner task decisions), and Organization views.
- Dedicated Owner, PM and External PM rooms, development desks, server racks, bookshelves, planning and lounge areas.
- Tile-based walking routes around furniture and walls through defined doorways, with seated work and illustrative rest animations.
- GitHub URL and existing absolute local folder registration.
- Persistent local project/task records and real-time Server-Sent Events (SSE).
- Authenticated local agent event ingestion; stale reports become unconfirmed.

## Windows quick start

1. Download the complete Owner-authorized candidate source ZIP containing office/package-lock.json and extract it.
2. Install Node.js 24 LTS with bundled npm if necessary.
3. Double-click `Start-AI-Office.cmd`. It installs office dependencies from the committed lockfile when needed and creates local configuration only if absent.
4. Open **http://localhost:5173**. The wizard checks your existing Docker and n8n installation and skips installation when both are healthy.
5. Complete project and employee configuration, download role instructions and import the n8n workflow directly from Step 5.

See [installation guide](docs/SETUP.md) and [release notes](RELEASE-NOTES.md). If prerequisites are missing, follow the wizard. Do not reinstall or replace an existing container or volume. Each user supplies their own authorized credentials and configures their environment.

The local server binds to loopback only. Do not expose it publicly or via a tunnel. Local OS access is the current trust boundary. Run regression checks using `npm test` from the office directory.

## Agent integration

This application is a monitoring and directive-recording foundation, **not an autonomous agent runner**. Project registration does not clone or modify a repository. Task assignment records a queue item; a separate authorized local adapter is required to execute it. See [office integration details](office/README.md).

The interface only treats a fresh authenticated working report as confirmed work. Rest animations are illustrative. Queued work is not evidence of actual execution.

## Stack and status

React 19, Vite 8, Canvas 2D, Fastify 5, local JSON persistence and SSE. PostgreSQL, isolated execution, multi-user authentication, production release approval enforcement and deployment are not yet implemented. The current geometry is a custom reference-inspired illustration rather than a pixel-identical replica. Routing checks do not establish browser visual acceptance or crowd collision avoidance.


## Owner decisions and infrastructure interruptions

The task board and Approvals tab expose review items; Approve/Reject requires an explicitly configured OFFICE_OWNER_TOKEN and a reason. Decisions record task review only, not deployment permission. Set the token in the local server environment before startup. Workers visually move to the lounge on partial/unknown outages, and walk to the exit when both dependencies are unavailable. Initial offline remains empty. Avatar identities are shared between cards and Canvas. Movement is serialized to reserve occupied tiles; browser and full runtime verification remain outstanding.

## Owner-supplied dashboard and seated employees

The enhanced HTML supplied by the Owner is now the visual basis for the demo and live React UI. The four supplied PNG character illustrations and Owner avatar are preserved, with role mapping shared across cards and Canvas. The seated renderer anchors hips to the chair, bends legs toward the desk and positions hands near the keyboard; standing artwork is used for walking. The demo starts with synthetic infrastructure ready and all 11 employees seated; the real application still starts empty until actual Docker/n8n readiness. Demo UI uses a simulated runner label, not a live claim. Chromium demo checks covered seated startup, task board, approval, organization, partial outage, full timeout, recovery and mobile width; the live React build and actual infrastructure were not exercised. Four source illustrations are reused across 11 roles, and true directional sprite animation remains outstanding.

## Owner-enhanced live interface and first-run setup

Open http://localhost:5173 after starting the local server. First run redirects to `/setup`. Configure your project and all 11 employee providers/models, download bounded role instructions, import the n8n workflow, and verify the authenticated handshake. The default live route uses the Owner's unchanged `demo.html` as its visual source, replacing simulated controls and telemetry with local API/SSE wiring. The old React interface remains in source for rollback; the server does not expose it or arbitrary project files. `npm run dev` is the supported local entry point; the previous static Vite build is not the live wizard.

Before launching the server, set distinct strong local `OFFICE_OWNER_TOKEN` and `OFFICE_RUNNER_TOKEN` environment variables. In n8n import `n8n/ai-office-workflow.json`, configure Header Auth with `Authorization: Bearer <runner token>`, and publish/activate the workflow locally. The workflow is a receipt-only intake; it does not authenticate or invoke AI models or modify repositories. Assigning or dispatching a directive never marks it as executing. Use the instructions for manual handoff; actual repository-writing runners remain pending. No paid service is enabled. ChatGPT instruction cap is 8000 characters per Owner requirement; other limits are explicitly configured, not assumed official. No real Docker/n8n import or browser test was run for this change.

The six-step wizard supports a bulk model default and independent overrides. For persistent local settings, copy `office/.env.example` to `office/.env` and configure unique tokens. Existing environment variables take precedence.

Project setup now verifies read-only repository metadata or directory existence. Optional explicitly enabled Ollama analysis uses only local metadata, a bounded model request and Owner approval; it does not modify files, run tools or automatically install models. Other AI integrations remain manual. See docs/SETUP.md.

## Existing Docker/n8n installation

Run the office before installing any prerequisites. The wizard automatically discovers standard local n8n containers and skips the installation page once both services are healthy. Step 5 downloads the committed workflow directly from the office server and opens n8n. Existing installations are never reinstalled or modified by detection. See [setup guide](docs/SETUP.md).

Windows quick start: extract the complete Owner-authorized candidate archive containing office/package-lock.json and double-click `Start-AI-Office.cmd`. Existing Docker/n8n services are detected; the launcher does not install them or modify their data. It creates missing local configuration only and installs or repairs office dependencies from the committed lockfile. See [setup guide](docs/SETUP.md).

## Private phone monitoring
Use `Start-Phone-Viewer.cmd` and private Tailscale Serve HTTPS to view the animated office away from your PC. The viewer is opt-in, separately authenticated and read-only, with sensitive project and task contents omitted. See [phone setup](docs/PHONE-VIEW.md).

## Real GitHub work handoff (development)
Owner-authorized issue creation and verified worker PR evidence are available on the development branch. See [worker handoff](docs/GITHUB-WORKER.md). No private chat automation, merge, deployment or provider spending is enabled.

## Owner-only approvals and n8n scheduling (development)
Four approval actions, selected-project atomic batch decisions, n8n-triggered task processing, and built-in portable ngrok setup/credential retrieval. No paid provider calls or automatic merge/deployment. See docs/SETUP.md. Actual provider engineering is not yet autonomous.

For no-admin remote monitoring, use the wizard's portable ngrok instructions and `Start-Ngrok-Viewer.cmd` after configuring the existing account and policy. No public management endpoints are exposed.

## Employee profiles and learning (draft review branch)
Step 3 selects providers and web/API channels with optional codenames; no character-limit field. Private experience records Owner decisions and attested correction lessons. Draft Markdown profiles and proposed worker retrieval remain inactive pending Claude and Owner review. See `employee-profiles/README.md` and `employee-profiles/PROVIDER-AND-LEARNING.md`. API selections do not grant provider access; cloud API execution remains blocked.

## Reproducible setup (development draft)

The office npm lockfile pins the resolved dependency graph without changing the existing package major-version ranges. Windows launchers use the locked installer, preserve existing configuration/data and reuse a verified previous install when possible. Installer policy: Node.js 22.16+ within 22.x or 24.x, npm 10 or 11. Exact tested pairs: Linux 22.16.0/10.9.2 and Linux/Windows 24.22.3/11.19.1; other patches and combinations are not qualified by these tests. See [setup](docs/SETUP.md) for the no-unlocked-fallback policy, qualification and troubleshooting. Node 26 migration and Owner-PC runtime acceptance remain separate work.

Use `npm run dev`, `npm run preview` or the Windows launchers for the shared runtime/maintenance reservation. Direct `node server.mjs` or manual `npm ci` bypasses the guard and is unsupported outside isolated CI; never run those in an active installation. See [safe recovery](docs/SETUP.md#runtime-reservation-and-credential-recovery). No release or physical-PC acceptance is claimed.

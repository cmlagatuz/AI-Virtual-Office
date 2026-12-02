# Windows 11 — installation and existing infrastructure

Start the office first; the wizard detects Docker and n8n. If both are healthy, it automatically advances to project registration. Do not reinstall or create a second n8n container. If the engine or container is stopped, start the existing one using Docker Desktop. The wizard downloads the workflow JSON directly in Step 5, then opens the existing n8n UI. Existing workflows and data are not changed by detection.

The office can open before the infrastructure is ready, but it stays empty and server LEDs remain off. Docker must respond, the configured n8n container must be running with a loopback port mapping, and its readiness endpoint must return 200. These checks are automatic. After success, the office lights activate and workers visually time in one at a time. If one prerequisite becomes unavailable or health is unknown after opening, employees walk to the lounge; if both are unavailable they walk to the exit. Old telemetry is invalidated. No workflow is started automatically.

## 1. Install Docker Desktop

Download from https://docs.docker.com/desktop/setup/install/windows-install/ and review licensing for your organization. Docker Desktop includes Docker Compose. Choose WSL 2, restart Windows if requested, launch Docker Desktop and wait for the engine. If WSL needs installation or updating, open PowerShell as Administrator and run:

```powershell
wsl --install
wsl --update
```

Restart if required. In a normal PowerShell window:

```powershell
docker info
docker compose version
```

Do not continue if Docker reports a connection or engine error.

## 2. Start n8n

Download or check out this repository. Open its root folder in File Explorer, type powershell in the address bar and press Enter. The supplied compose.yaml pins the n8n image and stores its database and generated encryption key in a named Docker volume.

```powershell
docker compose config
docker compose pull
docker compose up -d
docker compose ps
Invoke-WebRequest http://127.0.0.1:5678/healthz/readiness
```

Open http://localhost:5678 and complete the first-run local owner account setup. Never publish credentials. The container port is bound only to localhost. Reference: https://docs.n8n.io/hosting/logging-monitoring/monitoring/

### Existing n8n installation / port conflict

Do not delete an existing container or volume. If it already listens on 5678, either use your existing local container with a verified 127.0.0.1 port mapping, or choose another port for this project. To use port 5679, run in the same PowerShell session:

```powershell
$env:OFFICE_N8N_PORT = "5679"
docker compose up -d
```

To use an existing container called n8n instead of starting the supplied Compose stack:

```powershell
$env:OFFICE_N8N_CONTAINER = "n8n"
docker port n8n 5678/tcp
```

The port must explicitly bind to 127.0.0.1, not 0.0.0.0. If not, back up and safely reconfigure your existing installation before using it. Set OFFICE_N8N_PORT to its mapped host port. Environment variables must be set in the shell that launches the office. Do not run a second instance against the same existing data directory.

### Storage

The default named volume lives in Docker Desktop's Linux disk image. To move Docker's data to another drive, use Docker Desktop Settings > Resources > Advanced > Disk image location where supported; this affects all Docker data, so back up first. A named volume is not an independent backup. Avoid moving an existing n8n data directory blindly or changing its encryption key. Never run docker compose down -v unless you intend to delete the volume.

## 3. Start AI Virtual Office

Installer policy: Node.js 22.16+ within 22.x or 24.x, npm 10 or 11. Exact tested pairs are Linux 22.16.0/10.9.2 and Linux/Windows 24.22.3/11.19.1; other patches/combinations are not independently qualified. The 22.x floor is raised above Vite's native minimum to avoid the optional WASM engine mismatch. From the repository root, in the same PowerShell session:

```powershell
cd office
node prepare-local.mjs --install
npm run dev
```

Open http://localhost:5173. The Setup panel shows the actual Docker/n8n check results and check timestamp. Rack LEDs pulse only while readiness is verified. The office periodically checks local readiness, not external model execution. Registration remains available offline, and directives can be queued, but agent reports are rejected while infrastructure is unavailable.

## 4. Stop and troubleshoot

From the repository root:

```powershell
docker compose logs --tail 50 n8n
docker compose stop
docker compose start
```

Use the logs locally; redact secrets before sharing. The office should automatically pause on failed or expired checks and reopen when both services recover. If you see an error about the node user, inspect the image and Docker Desktop's Linux container mode; do not run the container as root to bypass the issue.

## 5. What is and is not connected

The Compose configuration starts n8n and the office validates its readiness. n8n workflow import, provider authentication, task dispatch, execution isolation and per-agent heartbeats still require a supported adapter. Do not confuse n8n infrastructure readiness with a connected AI workforce. No paid service or autonomous workflow is enabled.

## Owner task approvals
Set a strong local-only token before launching the office (PowerShell):

```powershell
$env:OFFICE_OWNER_TOKEN = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
```
Keep it private. Enter it when confirming a task approval or rejection. It is never saved in browser storage. This is a local single-owner prototype, not full RBAC.

## First-run AI team wizard (new default)

From the repository root, even before Docker and n8n are ready, open PowerShell and run the following in one shell. Keep the generated values private; if you already have tokens configured, preserve them rather than rotating blindly.

```powershell
$env:OFFICE_OWNER_TOKEN = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
$env:OFFICE_RUNNER_TOKEN = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
cd office
node prepare-local.mjs --install
npm run dev
```

Open http://localhost:5173. Register the repository or local folder, configure all eleven providers/models and instruction limits, then download role-specific instructions. Use the Owner token to save settings. Configure n8n Header Auth with name Authorization and value Bearer followed by a space and the runner token. Import the workflow file from the wizard, attach that credential to the Office webhook, and publish locally. Click Verify authenticated n8n workflow, then Open AI Virtual Office. The office only receives real backend telemetry. The workflow acknowledges a directive without executing it; no paid model API or GitHub writer is included. The server serves only its explicitly listed application routes, not the working directory.

### Persistent local settings
Copy `office/.env.example` to `office/.env` (File Explorer). Fill in distinct long random Owner and runner tokens; do not use the example's blank values. Node loads `.env` when starting `npm run dev`; existing environment variables take precedence. Preserve the same runner token in the n8n credential. The `.env` file is ignored by Git and is not served by the application. Keep it in a protected local account and back it up securely. The wizard has six navigation steps and an optional apply-to-all model setting; every role remains independently editable.

## Read-only project access and optional local model test

Verification checks actual repository metadata (public GitHub or an authorized private repository with OFFICE_GITHUB_READ_TOKEN) or local folder existence before the n8n handshake. A GitHub fine-grained token should have only Metadata read for selected repositories; no write scope is required. The token stays on the local server. A separate OFFICE_AGENT_EVENT_TOKEN is required for external agent telemetry; the n8n intake token cannot submit work status. For an optional bounded local test, install Ollama yourself, disable its cloud functionality (OLLAMA_NO_CLOUD=1 in Ollama's environment, restart Ollama), and install a suitable local model only if storage permits. Set OFFICE_LOCAL_INFERENCE=1 in office/.env, choose Ollama and the exact installed model for one employee, save and verify setup. Assign a text-analysis directive, send it to n8n, then click Run local Ollama analysis and explicitly authorize. The result is text based on project metadata only, not code edits. No cloud model is intended, no model download is automatic, and no other provider is executed. Review the result in Approvals. This adapter is not a code execution sandbox.

The final verification request rechecks repository/directory access and the n8n handshake on the server against the saved team. Saving team settings invalidates verification for that project only. Select a registered project in the office to see its own task and model assignments.

### Automatic discovery
With OFFICE_N8N_CONTAINER unset or set to auto, the office checks existing containers created from standard n8nio/n8n images. It requires the existing container to be running, mapped only to 127.0.0.1 at OFFICE_N8N_PORT (default 5678), and to return HTTP 200 at /healthz/readiness. For a custom image or explicit container name, configure OFFICE_N8N_CONTAINER in office/.env. If a different port or non-loopback mapping is detected, the wizard will ask you to correct configuration instead of reinstalling. An already installed but stopped service is not considered ready. No automatic Docker commands that change containers are executed.

## Quick Windows test without reinstalling Docker

Download the complete Owner-authorized development candidate ZIP (verify office/package-lock.json exists; historical v1.0.1 archives lack this installer), extract it to a new folder, and double-click `Start-AI-Office.cmd`. Node.js 24 LTS is recommended. The launcher creates office/.env with random local tokens only if it does not exist, installs from the committed lockfile on first use or when the local dependency tree needs repair, and starts the local server. It does not install Docker or n8n, modify their settings, or start any model. Open http://localhost:5173 after the server starts. If upgrading an older copy whose .env fixes OFFICE_N8N_CONTAINER=ai-office-n8n, change only that setting to auto to discover your existing standard n8n container; preserve your tokens and data. For Step 4 open office/.env locally in Notepad to copy OFFICE_OWNER_TOKEN; in n8n use the separate OFFICE_RUNNER_TOKEN for Header Auth. Do not share this file. If your PORT is customized, use the URL printed by the server.

### Finding the two setup tokens in Windows

After running `Start-AI-Office.cmd`, open the extracted application folder, then `office`, and open `.env` in Notepad (not `.env.example`). In File Explorer, enable View → Show → Hidden items and File name extensions if necessary. Copy only the value after `OFFICE_OWNER_TOKEN=` for wizard Step 4. In Step 5, create n8n Header Auth with the name `Authorization` and value `Bearer ` followed by the distinct value after `OFFICE_RUNNER_TOKEN=`. Do not share the file or either token. The launcher creates `.env` if missing and preserves existing files. If a token is blank, set a unique random value and restart the server. An existing environment variable overrides the file.

## Phone access
See [private phone viewing](PHONE-VIEW.md). The normal launcher remains local-only; the optional phone launcher starts a separate read-only port with its own password.

## GitHub worker handoff
See [GitHub worker handoff](GITHUB-WORKER.md) for real issue dispatch and PR evidence collection. This is a user-directed bridge, not autonomous execution.

## Owner approval and zero-cost scheduler

Use Approvals in the local office: Approve/Reject for one request, Approve All/Reject All for checked requests in the selected project. Decisions are atomic and never made by n8n. Import both the intake and scheduler JSON from Step 5. Use Start-Automated-Office.cmd or Start-Automated-Phone-Viewer.cmd, configure Header Auth for the scheduler with office/.automation-token (separate from intake/Owner/viewer tokens), manually test the tick and activate. No changes to Docker/n8n installations or paid services. The scheduler uses host.docker.internal:5175, loopback listener; Docker Desktop reachability must be verified. Do not widen the bind or tunnel it to work around restrictions. Each directive must be explicitly opted in to automation. GitHub tasks are dispatched and PRs discovered automatically; an authorized coding agent still must do the work. Optional local Ollama text analysis needs existing model, no-cloud configuration and OFFICE_LOCAL_INFERENCE=1. Step 6 has portable ngrok instructions, policy download, copy command, local viewer password reveal. Keep .env and token files private.

### One-click portable ngrok
After the initial ngrok account setup, place the official standalone executable and wizard-generated policy.yml at the application root. Start the phone viewer, then double-click Start-Ngrok-Viewer.cmd. It verifies the exact restricted policy format and the local viewer authentication challenge before launching ngrok on port 5174. It never downloads a binary, changes UAC, or installs software. If the executable is blocked, contact the authorized administrator. Stop the tunnel with Ctrl+C. This launcher does not independently verify OAuth enforcement on the live endpoint; test with an unauthorized account before relying on it.

### Employee configuration errors
Step 3 shows the selected provider count and highlights invalid fields. Web model names are optional; API model names must be exact. No instruction character-limit field. Use the PM settings button for common choices. Invalid settings return to Step 3. No additional paid execution is enabled.

## Draft employee profiles (review branch)
Step 3 holds optional codenames, provider and Web/API channel selection. Step 5 is reserved for n8n setup. The eleven draft Markdown files and shared charter in `employee-profiles/` are pending Claude and Owner review; not loaded as active instructions or runtime memory. Existing configured roles retain their settings. Unconfigured employees cannot dispatch. Do not activate draft profiles before exact revision approval.

## Web/API provider selection and experience (review branch)
Step 3 selects provider, Web or API, optional codename and optional web model; API requires exact model. No instruction-length setting. Unconfigured is allowed but cannot dispatch. Web GitHub handoff remains manual worker execution; API selection does not authenticate or enable cloud calls. Existing local Ollama HTTP API remains opt-in; cloud API scheduler is blocked until verified. Private local experience records Owner decisions and Owner-attested lessons linking a rejected task to its later approved correction within the same project and role. Read and write via Owner-authenticated POST /api/experience and /api/experience/lesson. Journal excluded from normal state/SSE and remote viewer. Do not store secrets or personal data in lessons. No automatic injection into public GitHub or provider requests. Profiles remain drafts.

Open Setup → Step 4 → Employee experience journal to select an employee, inspect recent outcomes, record a reviewed correction, or explicitly copy private context for an authorized worker. No auto-publishing to GitHub or model provider. Step 3 links the draft profile review library. Web-mode handoff uses the existing issue/PR mechanism; API mode other than existing opt-in local Ollama is blocked. Existing handoffs can still be reconciled.

## Reproducible application installation (development draft)

Double-click the existing Windows launchers; no additional installer or Docker/n8n changes are required. The application uses the committed npm v3 lockfile and a clean `npm ci --ignore-scripts --no-audit --no-fund --engine-strict --include=dev --include=optional` when needed. Registry access may be required on first use or repair. A previously successful install is reused only when the manifest/lock, Node/npm versions, platform and architecture fingerprint match and installed direct versions and npm's dependency tree check pass. This is a stale-install check, not a complete local tamper audit. A change in runtime, lock or missing dependency triggers a clean reinstall of the office's node_modules only. A missing or mismatched lock fails closed; do not use npm install as a repair shortcut.

The standard launcher and optional phone/automation launchers preserve existing .env, viewer and automation tokens, .office-data, external project folders and n8n storage. They do not install Docker, create containers or start a provider. The stable application-local operation reservation covers preparation and normal server lifetime. See safe recovery below; never remove an active or unknown reservation. A linked node_modules directory is rejected rather than modified.

For qualification only, the existing launchers accept `--prepare-only`: perform the dependency/configuration preparation without starting the server. The normal double-click behavior is unchanged. CI pins the Node runtime and exercises clean locked installs, regressions, actual Fastify HTTP integration, build and lock immutability; the Windows runner additionally exercises launcher reuse/repair and synthetic data preservation. A CI pass does not replace testing on the Owner's actual PC.

## Runtime reservation and credential recovery

Use the Windows launchers or `npm run dev` / `npm run preview` from office. They hold a single exclusive office/.office-operation.lock in the canonical application directory across dependency preparation, credential validation and actual server lifetime. This is independent of TEMP/TMPDIR. Configuration-only and --install operations refuse while the reservation exists. Stop the running office normally before maintenance; do not kill another process to force an update. Direct node server.mjs and manual npm ci bypass this cooperative launcher guard and are unsupported except isolated CI. Separate copies have separate guards; do not share OFFICE_DATA or ports between copies.

Required Owner/runner credentials in existing .env and effective environment must each be 32–512 ASCII token characters (letters, digits, period, underscore, tilde, plus, slash, equals, hyphen), distinct from one another and any configured agent-event, viewer and automation credentials. Viewer/automation files require 64 lowercase hex characters; existing malformed files are rejected even when their optional service is disabled. Duplicate token assignments are rejected. Never paste secrets into logs or GitHub. Restore existing valid credentials from private backup or repair explicitly in a private editor; if a credential must change, update the corresponding authorized n8n or viewer configuration deliberately. The launcher never silently overwrites or rotates an existing file. Environment overrides are validated separately; use matching persistent credentials for the wizard. Missing files are created exclusively after validation/installation using a private same-directory staging file, fsync and an atomic no-replace hard link. NTFS or another filesystem supporting hard links is required; exFAT/FAT32 or unsupported shares fail closed. An interruption may leave private .office-credential-stage-* files; after confirming no operation is active, inspect/clean these privately, never publish them. A valid existing target is preserved and missing files can be recreated; if restoring an existing installation, restore lost tokens from backup before launching to avoid breaking existing credentials.

If a crash leaves office/.office-operation.lock, the launcher reports mode, PID, start time and best-effort process status when metadata is valid. A PID may be reused and a missing PID does not prove npm children stopped. Close office windows and verify no office/Node/npm processes for this installation remain (Task Manager or an authorized administrator); only then manually remove that exact reservation. Incomplete metadata requires the same verification. There is no timeout-based or automatic stale-lock deletion. Normal exit releases the owned reservation; forced termination may require manual recovery. This is not a security boundary against other local processes with filesystem write access.

The existing fully pinned GitHub Actions revisions target deprecated Node 20 and run on the runner's forced Node 24 runtime. Keep the verified pins until a separately verified compatible upgrade; no floating action tags. The actual tested matrix is documented above; Node 26, physical Owner PC and browser acceptance remain separate gates.

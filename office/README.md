# Local integration

Start with the [main README](../README.md). The local server stores data in `.office-data/state.json`. Set `OFFICE_DATA` to relocate it. Back up this directory to an independent storage device when the application is stopped.

A trusted local runner can send `POST /api/agent-event` with `Authorization: Bearer <OFFICE_RUNNER_TOKEN>` and JSON `{agent,task,status}`. Set the token in the server environment; do not put it in frontend code or commit it. Obtain task IDs via `GET /api/state`. Supported statuses: working, completed, blocked, review, idle. Refresh active reports within 90 seconds. No runner is bundled.

Static obstacle routing is defined in `layout.mjs` and rendered by `Office.jsx`. Walkers follow adjacent tile centers and replan at tile boundaries. Dynamic avoidance of other walkers and full browser acceptance are outstanding. This is a local prototype; do not expose it to the internet.

Docker/n8n infrastructure readiness is required for authenticated event ingestion. A new readiness epoch invalidates older telemetry. See [setup](../docs/SETUP.md). No Docker socket is mounted into n8n or exposed to the browser.

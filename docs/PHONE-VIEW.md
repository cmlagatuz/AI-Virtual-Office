# Private phone viewing (optional)

Version 1.0.1 includes a separate, read-only viewer. It uses the Owner's original animated office and a minimized live snapshot: infrastructure, employee activity, anonymous project and directive labels, task states and approval counts. Repository names, paths, task text, model names, evidence, decision reasons and credentials are not returned. Approvals and task execution remain local-only.

1. Complete setup on your Windows PC. Close the normal launcher, then double-click Start-Phone-Viewer.cmd. This starts the normal office (5173) and optional loopback-only viewer (5174). The launcher creates office/.viewer-token if missing. Open that file privately in Notepad; it contains a separate random password.
2. Install Tailscale on your Windows PC and phone from https://tailscale.com/download. Use the same authorized private tailnet, limit access to your own devices. Personal use has a free plan; check eligibility for business use before proceeding.
3. In an Administrator terminal on Windows, run:

```powershell
tailscale serve --bg 5174
```

Follow the HTTPS activation prompt if shown. Copy the private HTTPS address from the output or `tailscale serve status`. Do not use Tailscale Funnel or forward router ports. Never share the main office port 5173.
4. Connect Tailscale on your phone, open that HTTPS address in its browser, and authenticate with username **owner** and the password from office/.viewer-token. Bookmark the address; no password in the URL.
5. Keep the Windows PC awake and the office launcher and Tailscale running. The viewer refreshes every 5 seconds. If the host sleeps, shuts down or loses internet, remote access stops. The viewer does not start Docker, n8n or agents.
6. To disable sharing, use `tailscale serve off` (check existing Serve configuration before disabling other services), close the phone viewer launcher and use the normal launcher. Do not expose the plain HTTP viewer over the public internet.

The optional viewer is disabled by default. Its only authenticated GET routes are / and /api/viewer-state; it has no management API. Local authentication is HTTP Basic over the private HTTPS proxy; use a unique generated password and private tailnet policy. No phone login or live tailnet test has been performed by the authoring environment.

## Updating from 1.0.0

Stop the launcher and back up office/.env and office/.office-data (or the custom OFFICE_DATA directory) privately. Extract 1.0.1 to a new folder; copy your existing .env and data folder into the same relative location in the new installation before starting it. Preserve custom data location settings and the original n8n runner token. Do not reinstall Docker or n8n, and do not delete the older application folder until the updated setup is verified.

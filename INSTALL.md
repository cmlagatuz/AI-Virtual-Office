# Installation and operating guide

## 1. Prerequisites

Install or use Git, a GitHub account and an authorized repository. Choose VS Code with a supported agent extension/harness or OpenCode Desktop/CLI. Python 3.9+ is needed only for the optional local copy installer; Node/npm only for optional JS skills/MCP or product tooling. Confirm actual model entitlement and billing; do not assume API usage is included with chat subscriptions.

## 2. Add to a project (Windows, macOS, Linux)

Extract this ZIP to a normal local directory, e.g. `D:\AI-Team-Starter` on Windows. Do not extract directly into an existing repository without review. Use a new Git branch for configuration changes. The installer copies only `repo-template/` files, preserves hidden directories, refuses conflicting files by default, and performs no network or Git operations.

Windows PowerShell (adjust paths):

```powershell
cd D:\AI-Team-Starter\AI-Engineering-Team-Starter
py -3 install.py --target "D:\Projects\MyProduct"
py -3 install.py --target "D:\Projects\MyProduct" --apply
```

macOS/Linux:

```sh
cd /path/to/AI-Engineering-Team-Starter
python3 install.py --target /path/to/MyProduct
python3 install.py --target /path/to/MyProduct --apply
```

First command is a dry run. If conflicts are listed (e.g. AGENTS.md or opencode.json already exists), merge governance and settings manually. Or use `--skip-conflicts --apply` to install only nonconflicting files, then manually reconcile the skipped files. Do not replace an existing README or instructions indiscriminately. Manual alternative: copy **contents** of `repo-template/` including `.github`, `.agents` and `.opencode` into project root, carefully merge conflicts. Existing app source stays intact.

## 3. Set up GitHub

For new projects, initialize Git and create the repository using your normal authorized workflow. For existing projects, inspect `git status` and current branch; use an approved configuration branch. Review and commit only intended template files, then open a draft PR for owner review. Do not commit credentials. Configure branch protections/review requirements and exact project CI as supported by your plan. Issue templates and PR template are included; no generic CI is enabled because test commands differ by project. Create an existing issue for team coordination, record its URL in PROJECT_PROFILE.md, and use issue/PR comments as evidence bus. GitHub comments do not launch private chat agents. If using GitHub Copilot agent features, verify actual availability, scope, approvals and supported trigger before relying on it.

## 4. VS Code / GitHub Copilot

Open the **project root** in VS Code, not the extracted template directory. Install/sign into the agent client of your choice; for Copilot use the supported GitHub Copilot experience. In Chat/Agent Customizations, select the Project Manager from `.github/agents/`. Open separate role sessions as needed. The custom role files use `tools` aliases for Copilot; other harnesses may ignore them. Verify actual read/write/terminal permissions; use OS/workspace isolation and approval controls. Agent Skills discover `.agents/skills/` in supported current versions; if not discovered, use the client's supported `.github/skills/` or equivalent path (move/copy once, avoid duplicates). Restart/new session after adding skills. See [custom agents](https://code.visualstudio.com/docs/agent-customization/custom-agents) and [Agent Skills](https://code.visualstudio.com/docs/agent-customization/agent-skills). Select models in the actual client catalog, not a hard-coded ID.

## 5. OpenCode Desktop / CLI

Open project root. Use a new session and choose the desired named primary agent (`project-manager`, `deputy-project-manager`, `backend`, `frontend`, `security`). OpenCode reads `.opencode/agents/` and `.agents/skills/`; the included `opencode.json` sets explicit approval rules. For Backend/Frontend, shell and edits require confirmation; PM/Security are read-only by profile, Deputy QA has shell approval but no product edit. Tools and MCP permissions must be enforced by the actual runtime; agent text is not a security sandbox. If a local operator needs to maintain reporting files outside the repo, open a separate project rooted in that approved directory and set a separate scoped operator configuration after owner review. Do not disable external-directory restrictions globally. Check [agents](https://opencode.ai/docs/agents/), [skills](https://opencode.ai/docs/skills/) and [permissions](https://opencode.ai/docs/permissions/).

If the agent is missing, verify working directory, file names, loaded configuration and installed version, restart session, inspect errors. If tool blocked, record exact capability and correct environment; do not just switch models. If usage limit occurs, checkpoint and stop until eligible; no bypass or paid fallback without approval.

## 6. Other AI chats

See `repo-template/docs/ai/CHATGPT_PROJECT_SETUP.md`. Copy the relevant role charter and shared instructions into each project/session. Do not copy sensitive data. Use GitHub evidence instead of repeatedly pasting reports when authorized publisher is available. Manual launch remains supported.

## 7. Start team operations

Fill PROJECT_PROFILE.md and run PM kickoff prompt in FIRST_TASK.md. PM verifies baseline and routes one bounded task to each eligible role. Backend and Frontend can work in isolated worktrees against the same approved contracts; Deputy and Security review the delivered exact candidate. Use REPORT.md, DIRECTIVE.md, HANDOFF.md and the PR/issue templates. Keep the handoff compact, exact and current. Apply the release gates and ask owner for protected actions. See SOP.md.

## 8. Optional upstream tools

Read UPSTREAM_SKILLS.md and MCP_SETUP.md inside `docs/ai/`. Install selectively after reviewing upstream source/license/version/permissions. Use `.example` configurations only after review; none is activated by the kit. Create a separate least-privilege reporting identity or authorized operator if reviewers lack write access. Verify one harmless comment readback before relying on report delivery.

## 9. Automation acceptance

Default OFF. Follow AUTOMATION.md and AUTOMATION_ACCEPTANCE.md. Qualify report-only before any supported handoff. Schedule only within an owner-approved window with stop/cutoff and independent receipts. Shared provider does not give access to private sessions. Do not claim this kit includes a running orchestrator. If automatic handoff cannot be established, continue manual launches and GitHub evidence. No unapproved production actions, credential exposure or paid usage.

## 10. Verification checklist

- Correct project root, repo and exact SHA verified.
- All five role files discovered; test role's available tools without protected actions.
- A bundled skill loads on demand; agent can cite project rules.
- Optional external tools authenticated only in approved scope.
- One harmless GitHub reporting receipt verified, if approved.
- Test task has exact acceptance and no duplicate active owner.
- Project-specific CI and independent review gates recorded.
- Automation remains OFF unless separately accepted.

## Troubleshooting / removal

Conflicting files: merge manually; never overwrite existing config blindly. Skill not found: check case-sensitive `SKILL.md` and matching directory/frontmatter name. Reviewer cannot publish: separate approved reporting operator, not blanket write access. Model unavailable: use eligible lower effort/model or pause. Unknown project state: read-only verification. Remove kit via a reviewed Git revert or delete only files you added; preserve preexisting project data and configuration. Disconnect optional MCP servers via client and revoke only appropriate authorization, with owner approval.

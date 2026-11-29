# AI Engineering Team Starter Kit

**Version 1.0 · 24 November 2026 · Project-neutral**

A portable, five-role AI engineering operating system for a new or existing GitHub repository. It packages original role charters, agent profiles, reusable skills, governance, handoffs, QA/security/release procedures, optional MCP examples and a non-overwriting installer. It does not install third-party software, connect accounts, spend money, deploy anything or start autonomous agents.

## Organization

Owner (human final approval) → Project Manager (strategy, directives, priorities, release governance) → Deputy Project Manager (coordination, automation, functional QA) → Backend, Frontend, Security (independent assurance). PM controls routing; the Deputy coordinates approved tasks without replacing independent specialist responsibilities.

## Start here

1. Read [INSTALL.md](INSTALL.md).
2. Install `repo-template/` into your selected project root (copy hidden directories too, or use the installer).
3. Fill `docs/ai/PROJECT_PROFILE.md` with actual repo, environment, paths, tests, budget and approvals.
4. Start Project Manager using `docs/ai/FIRST_TASK.md`.
5. Add only selected optional skills and MCP connections after capability and safety checks.

## Included in repo-template

- `AGENTS.md`, `SKILLS.md`, `agents/`: canonical shared instructions and five role charters.
- `.github/agents/`: five VS Code / GitHub Copilot role profiles; `.github/prompts/`: status/resume prompts; issue and PR templates.
- `.opencode/agents/` and `opencode.json`: five OpenCode profiles and conservative approval defaults.
- `.agents/skills/`: 15 original portable Agent Skills (uppercase `SKILL.md` in each folder).
- `docs/ai/`: SOP, project profile, release gates, automation, model policy, handoff, templates, source catalog, MCP setup and ChatGPT project setup.
- `config/`: inert optional MCP examples; no credentials, live connection or auto-approval.

The package is not an app scaffold; it adapts to the product's existing stack. For GitHub, the files become version-controlled team policy, not a guarantee of agent execution. For VS Code/OpenCode, actual tool capabilities depend on client, version, subscription and runtime policy. The optional skill packages remain upstream and are not redistributed here.

## Release philosophy

One task owner; one source of truth; exact commit evidence; independent functional and security reviews; explicit owner GO. Source-ready, preview, staging and live are separate states. Prefer reliable work and verified acceptance over raw agent count or maximum model effort.

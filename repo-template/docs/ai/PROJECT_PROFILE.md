# Project profile — complete before onboarding

Status: TEMPLATE / NOT AUTHORIZED. Do not execute product changes until owner fills the mandatory fields.

| Field | Owner-approved value |
|---|---|
| Project name / business outcome | TODO |
| GitHub repository (`owner/repo`) | TODO |
| Default branch / baseline SHA | TODO |
| Local workspace root | TODO |
| Project owner / approval channel | TODO |
| Release goal / deadline / timezone | TODO |
| Budget ceiling / allowed subscriptions | $0 incremental unless approved |
| Frontend / backend / database versions | TODO: inspect lockfiles |
| Production / staging / local environment identities | TODO: separate, no credentials |
| Approved public domain / staging URL | TODO |
| Data classes / privacy obligations | TODO |
| GitHub coordination issue and reporting channel | TODO |
| CI commands (lint, type, unit, integration, browser, build) | TODO |
| Recovery / rollback owner and evidence | TODO |
| Automation window, cutoff, stop owner | OFF by default |

## Ownership boundaries (replace with actual paths)
- Backend: server, API contracts, migrations, backend tests, CI integration.
- Frontend: application UI, style system, browser fixtures, public metadata/SEO.
- Deputy: QA evidence, coordination logs, approved local reporting tools only.
- Security: review-only; redacted reports.
- PM: plans, approvals, routing, handoffs. README and shared docs assigned to one owner per change.

## Product definition
Target users and jobs to be done: TODO.
Must-have release journeys: TODO (include acceptance outcomes and failure states).
Out of scope / prohibited features: TODO.
Design direction and accessibility standard: TODO (recommend WCAG 2.2 AA where relevant).
Performance budgets and SEO policy: TODO.
Nonfunctional availability, backup and retention requirements: TODO.

## Connector scope
Record client, authenticated identity, permitted repo/environment and tool names, read/write scope, rate limits, approval rules, credential custodian and proof of capability. Never store tokens or actual secrets here.

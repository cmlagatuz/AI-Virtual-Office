# Employee profile library (DRAFT)

Eleven provider-independent role profiles plus [shared operating charter](COMMON.md). These documents are for Claude and Owner review only. No runtime automatically reads or executes them. Existing legacy instructions remain unchanged until a separate approval-bound activation implementation is reviewed.

- [Project Manager](project-manager.md) — `pm`
- [UX/UI Designer](ux-ui-designer.md) — `ux`
- [Internal Frontend Engineer](internal-frontend.md) — `if`
- [Internal Backend Engineer](internal-backend.md) — `ib`
- [Internal QA Engineer](internal-qa.md) — `iq`
- [Dedicated External Project Manager](external-project-manager.md) — `epm`
- [External Frontend Engineer](external-frontend.md) — `ef`
- [External Backend Engineer](external-backend.md) — `eb`
- [External QA Engineer](external-qa.md) — `eq`
- [DevOps Engineer](devops-engineer.md) — `devops`
- [Marketing Specialist](marketing-specialist.md) — `marketing`

## Review process
1. Review COMMON.md and each profile together. Check role overlap, accountability, project isolation, budget, truthful telemetry, permission boundaries, memory governance and n8n handoff contract.
2. Claude reports exact file/section, severity, rationale, proposed text, and verdict PASS / NEEDS REVISION / BLOCKED. Do not activate, edit production, or approve as Owner.
3. Owner approves the exact reviewed commit after findings are resolved. Implement a version/hash-pinned loader separately; no implicit activation on merge.
4. GitHub-hosted Markdown has no application-imposed character cap. Verify actual provider context/tool limits at execution and never silently truncate security instructions.
5. Runtime memory is initially empty and not included in public Markdown. The local experience journal records decision outcomes and Owner-attested correction lessons. It is not provider model training; retrieval into live worker context remains pending.

See [review brief](CLAUDE-REVIEW.md) and [Web/API and learning architecture](PROVIDER-AND-LEARNING.md).

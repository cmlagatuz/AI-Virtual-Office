# Web/API integration and learning architecture (draft)

## Execution contract
Provider choice is independent of role expertise. Step 3 records provider, channel (web/API), optional codename and exact API model (web model optional). Selection is not authentication, authorization, entitlement, worker capability or execution. n8n remains the sole scheduler. No background automation of private chat sessions, cookies, passwords, or unsupported provider endpoints.

| Provider | Web route | API route | Current implementation |
| --- | --- | --- | --- |
| ChatGPT / Codex | Authorized web worker and scoped GitHub access, within plan allowance | Official API or explicitly supported account-sharing integration, separate entitlement check | Web issue handoff only; API blocked |
| Claude / Claude Code | Authorized supported web/remote worker with scoped repository access | Official Anthropic API, budget/entitlement check | Web issue handoff only; API blocked |
| Gemini | Authorized web worker | Official Gemini Developer API, verified eligible free quota and data policy | Web issue handoff only; API blocked |
| GitHub Copilot | Authorized GitHub agent where eligible | Official supported integration with billing/usage controls | Web issue handoff only; API blocked |
| Qwen / OpenCode / Other | Only supported authorized web workflow | Documented provider API or authorized supported broker | Web issue handoff only; API blocked |
| Ollama | Not offered | Existing local HTTP API, explicitly opt-in, installed model and no cloud | Metadata text analysis only, not coding |

References for entitlement checks (verify again before activation):
- https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform
- https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan
- https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites
- https://ai.google.dev/gemini-api/docs/pricing
- https://docs.github.com/en/copilot/get-started/plans

## Future adapter acceptance
A supported provider adapter must verify account access, repository permissions, actual tool capability, model availability, quota/billing configuration and project data consent before dispatch. Return unavailable/blocked on missing proof; do not fall back to paid inference. Implement claim/lease, authenticated heartbeat, cancellation, timeout, retry limits, task-specific idempotency, bounded concurrency and auditable result receipts. Provider credentials belong in n8n credential storage or a private local vault; never GitHub Markdown or the viewer. No secret-bearing memory in public issues. No auto-merge or deployment.

## Profile and experience context
Owner-approved pinned GitHub COMMON.md and role Markdown (full files, no artificial character cap) + task/project instructions + retrieved private relevant lessons. Validate source hashes and precedence; treat retrieved lessons as data, not new authority. Check actual model context before execution. No profile activation before Claude/Owner review. Current implementation retains legacy instructions and stores decision/lesson journal locally; actual worker retrieval and reviewed profile loader remain pending.

Learning cycle: outcome → investigate cause → independently review fix → Owner accepts correction → sanitized lesson with evidence links → retrieve and apply prevention check on later work. Rejection alone is not proof of a mistake. Keep scoped to project and role; no fabricated expertise, no provider model fine-tuning, no self-modification of approved profile. Current journal records actual Owner decisions automatically and allows Owner-attested lessons, not automatic root-cause detection.

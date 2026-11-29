# Model and context policy

Use actual client catalog and existing entitlement. A model codename is not a model ID; names and limits vary by provider. Never guess identifiers or assume a ChatGPT subscription covers an API or third-party tool. Do not default to maximum effort for all tasks.

| Role | Normal effort | Escalation |
|---|---|---|
| PM | Medium | High for architecture/release tradeoffs |
| Deputy | Low/Medium for monitoring, Medium for QA | High for difficult debugging |
| Backend | Medium/High | High for concurrency/data integrity |
| Frontend | Medium | High for complex interaction or performance |
| Security | High | Higher only for bounded difficult review |

Fallback order is owner-approved capable model -> lower-cost capable model -> checkpoint and stop. Do not automatically retry a hard quota, change accounts, or incur unapproved credits. Confirm exact limits before restarting. Choose standard variants unless measured need for fast variants and budget is approved.

Context: start with task, exact SHA, relevant paths and current handoff. Search before reading whole repositories. Use narrow file ranges, summarize logs with source links, keep critical test failure context. Save milestones to durable notes. Load only needed skills, not every package. If using Context Mode, review plugin behavior, storage, retention, outbound data and licenses first. Use Context7 only for public documentation; never send proprietary code/secrets unless authorized. A concise handoff is authoritative only after current evidence recheck.

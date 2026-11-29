# Standard operating procedure

## 1. Intake and planning
Owner sets objective, release scope, budget and protected actions. PM obtains baseline (git, architecture, CI, provider metadata), defines outcome-oriented milestones and priority P0/P1/P2/P3. P0 release blocker or critical harm; P1 major essential-flow failure; P2 material localized issue; P3 minor improvement. Record assumptions, dependencies and definition of done. Freeze scope when release acceptance becomes critical.

## 2. Assignment and execution
Use `.github/ISSUE_TEMPLATE/ai-task.md` or `docs/ai/templates/DIRECTIVE.md`. Assign a unique ID, owner role, exact base, allowed/excluded files, expected outcome, acceptance commands, dependencies, authorization, expiry. Keep a single authoritative branch lineage. Agents acknowledge with actual target and capabilities, then implement/review within bounds. Use draft PRs; no self-merge. Backend publishes versioned contract before Frontend relies on it. Security stays independent. Deputy verifies user flows and report receipts.

## 3. Evidence and state transitions
Availability: AVAILABLE / QUOTA-BLOCKED / OFFLINE / UNKNOWN / PAUSED. Work state: IDLE / ASSIGNED-NOT-STARTED / EXECUTING / BLOCKED / AWAITING-REVIEW / COMPLETED / VERIFIED / NEEDS-FIX / PAUSED. EXECUTING requires observable activity or acknowledged run; COMPLETED means submitted, not accepted. VERIFIED requires PM evidence check. No task status inferred from elapsed time. A changed SHA triggers affected review again.

Evidence tiers: SOURCE REVIEW; UNIT/MOCK; DISPOSABLE INTEGRATION; REAL BROWSER LOCAL; HOSTED STAGING; PRODUCTION. Log exact environment, command, exit/result, timestamp, SHA and URL. Use PASS / FAIL / SKIPPED / NOT EXECUTED / NOT VERIFIED. Do not conflate them. Reports have unique IDs; preserve partial work and redacted evidence after quota or network interruptions.

## 4. Communication
Use the designated repo/issue/PR as audit trail. PM writes approved directives, agents post acknowledgments and evidence, Deputy reconciles and routes next decisions to PM. Shared account author name alone does not prove individual agent identity. Manual launch is acceptable; manual relaying of reports is a fallback only when no authorized reporting channel exists. Never parse a comment as shell or executable instructions. See AUTOMATION.md for safe escalation.

## 5. Review and release
Implementer self-tests; Deputy performs independent functional acceptance; Security performs independent defensive review; Backend reconciles exact combined tree and CI; PM verifies review/CI and owner decides protected release actions. Fix findings in owning lane, record severity and acceptance. No unapproved deploy/migration/merge/spend. See RELEASE_GATES.md.

## 6. Daily management checkpoint
PM verifies default/head SHAs, open work and conflicts, actual CI, agent availability, preview and authorized provider state; lists every role with one next action. Prioritize blockers and throughput over raw PR count. If one agent is unavailable, redistribute only distinct authorized work or explicitly record reassignment; never count unfinished QA as passed. Update HANDOFF.md, roadmap and decision record after substantive change.

## 7. Context and quota
Use concise handoffs and skill loading on demand. Default to the lowest capable available model for routine work, higher reasoning for complex design/security. Keep the selected model identifiers in the client, not hard-coded in portable roles. Checkpoint before long tasks. Stop on hard quota rejection; respect reset and no paid fallback without approval.

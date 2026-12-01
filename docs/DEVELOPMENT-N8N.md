# Development n8n coordinator — initial pilot (DRAFT)

This workflow is separate from the office-runtime intake and scheduler. It monitors the development of this repository, not projects registered inside the office. Development control queue: https://github.com/cmlagatuz/AI-Virtual-Office/issues/8.

## Windows GUI import
1. Start your existing Docker Desktop and n8n container. Open http://localhost:5678. Do not replace the existing container or data.
2. Create a new workflow, use the editor menu (...) > Import from File or Import from URL. Import n8n/development-coordinator.json from this branch. Leave existing workflows untouched.
3. Click Execute Workflow using Manual test. Inspect the final PM evidence report node. It must report the exact PR #7 head and CI result, dispatchPerformed=false, modelCalls=0, workerExecution=unconfirmed. Do not publish if any node fails.
4. Only after a successful manual run, optionally publish for the five-minute metadata-only fallback. This is polling GitHub metadata (three public GETs per run), not prompting AI workers; no inbound public webhook or token is required for the public repository. Shared unauthenticated GitHub rate limits may cause failures; pause or use an independently created repository-scoped read-only credential in n8n if needed. Retain execution records only as needed; use n8n pruning. No secrets are in the export.
5. Keep the development queue issue open. Send an eligible directive to an authorized worker manually until a supported provider trigger is qualified. Record acknowledgments and actual evidence in the issue. Do not publish secret or private project data.

## Limitations
Pinned target PR #7 and queue #8; the exact head is read on each run. No automatic task claims, comments, AI calls, notifications, provider session access, merge, release, or deployment. The final node outputs a recommendation, not a task authorization or independent QA verdict. It cannot establish worker activity. CI run list is bounded to 10 matches and absence is unconfirmed. Monitor via n8n Executions. A closed queue/PR reports stop/retarget guidance; it does not unpublish the workflow. Pause it when not needed. Actual Windows/n8n import and execution must be tested by the Owner before publication.

Next: approved provider-specific worker trigger with scoped credentials and verified existing entitlement; signed receipts, claim fencing, deduplication, event-driven wakeups and PM review. No hourly model polling or scripted private chat access. No paid services.

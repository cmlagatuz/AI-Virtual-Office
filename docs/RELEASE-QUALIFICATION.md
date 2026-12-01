# Release qualification register — DRAFT / NOT RELEASED

Exact predecessor: 3b6f1c311d5ce6c4b663a742d7c6391a8c4358f9. Initial scope: restart recovery and Owner-only local closure. The previous PR #6 GitHub Actions run 46643754681 completed successfully, including the real Fastify HTTP integration step. This evidence belongs to the predecessor only.

| Gate | Required evidence | State |
| --- | --- | --- |
| Phase 0 | Lockfile/reproducible install, restart and recovery, safe closure, retry/reassign fencing | Partial |
| Phase 1 | Authenticated reads; SHA-bound QA/PM/check gates; audit | Blocked |
| Phase 2 | Owner-approved profiles, pinned hashes, negative schema and loader tests | Blocked |
| Phase 3 | Authorized provider canary with real execution receipt, zero incremental spend | Blocked |
| Phase 4 | Durable event orchestration, cancellation, dependencies, replay and concurrency tests | Blocked |
| Phase 5 | Validated private memory retrieval, revocation and isolation tests | Blocked |
| Phase 6 | Reference comparison screenshots, navigation/animation/desktop/mobile tests | Blocked |
| Phase 7 | Independent security review, real Windows install, backup/restore drill, exact candidate Owner acceptance | Blocked |

Keep all 11 roles in the roster; no paid calls, no profile activation, no provider credential changes, no automatic release. Local closure records an Owner decision only; acknowledged/interrupted work requires external-stop attestation. Existing or uncertain GitHub handoffs remain non-closable until a separate remote reconciliation protocol is implemented. No automatic retry or reassignment. CI evidence and real browser/Windows validation must be attached to the exact final candidate before release.

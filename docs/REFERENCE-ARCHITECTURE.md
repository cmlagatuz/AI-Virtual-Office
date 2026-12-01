# Reference architecture study — 2026-12-01
Original implementation only. No external code, assets, licenses or dependencies imported. No external repository writes.

| Reference | Inspected revision | Relevant implementation | License boundary |
| --- | --- | --- | --- |
| [Sim](https://github.com/simstudioai/sim/tree/62b6433ed59760a256da4191c93821ef4224a74d) | 62b6433ed59760a256da4191c93821ef4224a74d | executor/dag/builder, execution/state, human-in-the-loop handler | Root Apache-2.0; apps/sim/ee separately restricted |
| [My Virtual Office](https://github.com/eliautobot/my-virtual-office/tree/d4280f8527973f856a2a0c24ccc8ac488af50a5d) | d4280f8527973f856a2a0c24ccc8ac488af50a5d | app/session_progress.py, provider_layer_ids.py, archived wall/pathfinding design | AGPL-3.0-or-later; no derivative code or artwork imported |
| [Agent Teams](https://github.com/CyberTron957/agent-teams/tree/0104849559582f5237b3e119a5e7ee0ba06e2c02) | 0104849559582f5237b3e119a5e7ee0ba06e2c02 | teams_server/tasks_db.py, inbox.py, budget.py, loop_detector.py | MIT; Hermes dependency and runtime not adopted |

## Decisions
- Sim: explicit dependencies, graph validation, review gates and resumable attempts; not the whole workflow platform. This change implements immutable references to existing tasks, same-project validation, bounded cycle detection, scheduler/API gating and derived waiting/blocked state. Only Owner-accepted local text results currently qualify. Legacy identity-only GitHub approvals deliberately do not qualify; future independent SHA-bound acceptance gate must extend this policy.
- My Virtual Office: provider/session identity distinct from employee and rendered state; capability flags default false; wall-edge collision and pathfinding concepts. Preserve Owner's furnished illustrated isometric artwork. No imported sprites, renderer or provider pairing; no visual acceptance without reference screenshots.
- Agent Teams: durable separate task and message queues, bounded deduplication, supervisor escalation and human inbox. Prefer deterministic controls that cost no AI tokens. Its budget meter treats zero as unlimited and excludes some usage; our zero incremental spend remains a deny rule, not an unlimited cap. No automatic corrective model calls.
- Preserve n8n as current scheduler; dependency eligibility is evaluated from persisted state. No event-driven scheduler, agent messaging, provider execution or database migration delivered here.
- New dependency edges cannot be edited or point forward. A failed/cancelled prerequisite requires explicit new work; retry/reassign and replacement links are deferred. Owner selects up to 20 prerequisites (GUI shows latest 30 eligible candidates; API accepts any valid existing task). Phone viewer receives only derived status, not task IDs/titles of dependencies.
- Source study only; external apps were not installed, run, benchmarked, audited comprehensively or verified against user provider entitlements.

## Follow-up gates
1. Complete Phase 0/1: dependency lockfile, authentication, trusted acceptance, review and recovery.
2. Introduce durable outbox and attempt leases, with idempotent provider event ingestion and bounded fallback reconciliation. No paid/unknown cost dispatch.
3. Add Owner question inbox, structured PM delegation, deterministic loop/duplicate detection, team-scoped memory and review.
4. Implement provider capability/status interface and one authorized harmless canary. Retain approved role profiles and stable employee IDs.
5. Introduce evidence-backed workflow view and improve navigation based on the Owner's reference art, with browser screenshots and collision tests.

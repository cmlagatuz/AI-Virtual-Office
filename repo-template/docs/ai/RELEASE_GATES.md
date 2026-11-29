# Release gates and definition of done

| Gate | Required proof | Accountable reviewer |
|---|---|---|
| G0 Scope | Approved feature scope, exact repo/branch, acceptance, budget | PM / owner |
| G1 Source | Reviewed diff, exact source ancestry, versioned contract, no unrelated changes | PM / implementation owner |
| G2 CI | Actual exact-head required tests/build, security/dependency checks, no unexplained skip or failure | Backend + PM |
| G3 Independent functional | Critical journeys with real app code, synthetic vs hosted clearly labelled, responsive/accessibility | Deputy |
| G4 Independent security | Exact-head defensive review, no unresolved critical/major findings, residual risks tracked | Security |
| G5 Preview | Deployment commit identity, correct environment, flags safe, no unauthorized data | PM |
| G6 Staging | Owner-authorized isolated provider; actual auth, authorization, persistence, storage, recovery and rollback evidence as applicable | Backend executes / Deputy & Security review |
| G7 Live | Owner approves exact release, scope, environment, rollback, monitoring and incident plan | Owner / PM recommendation |

Source ready ≠ preview deployed ≠ staging verified ≠ production live. A failed mandatory gate is a NO-GO for that scope. A public informational release can be independently scoped without enabling unverified connected operations; owner must approve and UI must be truthful.

## Minimum evidence by domain
- Backend: schema/migration ordering, contract compatibility, validation, authorization, retries/idempotency, rollback, safe logs, real persistence if hosted gate applies.
- Frontend: critical user journeys, all error/loading/empty states, keyboard, responsive viewports, measured performance where claimed, accurate public SEO, private routes not indexed.
- Security: trust-boundary review, least privilege, dependency and credential hygiene, privacy, configuration, defensive validation and signed-off residuals.
- Recovery: restore a representative authorized backup to isolated target; verify data integrity, required auth/storage/metadata and operational behavior; document RTO/RPO and rollback owner.
- Release: exact commit/deployment identity, environment separation, smoke checks, feature flags, rollback and monitoring. Never use live patient/customer records as test fixtures.

## Final decision record
Candidate SHA; gate table with evidence; blockers; deferred features; rollback steps; verified provider/deployment identity; owner approval ID/time; PM recommendation. No approval by silence.

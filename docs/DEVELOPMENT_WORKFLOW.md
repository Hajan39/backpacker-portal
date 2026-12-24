# Development and review workflow

## Pull request lifecycle
1. Start from a GitHub issue with a clear problem statement and acceptance criteria.
2. Inspect the existing implementation before coding; keep the change scoped.
3. Implement on a feature branch and add regression coverage.
4. Open a PR using the repository template. Link the issue and report exact verification results.
5. Wait for required CI checks and an independent human review. The author must not be the sole reviewer.
6. Resolve all blocking findings and rerun affected checks after the final code change.
7. Merge only after approval and required checks. Production migrations, destructive operations, paid-plan changes, and production deployments require explicit owner approval.
8. Verify critical user flows and monitor logs after release.

## Review severity
- **Critical** — account compromise, cross-user data exposure, destructive data loss, or equivalent: block merge and release.
- **High** — exploitable authorization/security flaw or serious data-integrity failure: block merge.
- **Medium** — meaningful regression, missing guard, or incorrect business behavior: fix before merge unless the owner explicitly accepts documented risk.
- **Low** — minor defect or maintainability concern: create/follow up with an issue when not fixed in the PR.
- **Info** — non-blocking observation.

Every finding should include the affected file/line, a reproducible scenario, impact, and a concrete remediation.

## Backpacker Portal review focus
- RLS policies, RPC grants, SECURITY DEFINER, fixed search_path, and server-side authorization.
- Ownership/IDOR and cross-user access denial.
- Rental/offer state transitions, transaction consistency, race conditions, idempotency, and limits.
- Upload content validation, file size, metadata removal, and storage policies.
- Personal-data export/deletion, notification privacy, and backup/restore.
- Migration ordering, rollback/recovery, and production change approval.

## Release gates
- CI is green; relevant tests cover both permitted and denied access.
- CodeQL/security findings are reviewed, not ignored by default.
- Database changes have an explicit migration and recovery plan.
- No production change is performed by an agent without explicit human approval.
- A successful build alone is not evidence that a change is secure or correct.

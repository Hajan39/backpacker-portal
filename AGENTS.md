# Agent working agreement

## Before changing code
- Read the relevant code, tests, migrations, and project documentation before proposing a design.
- Keep changes scoped to the linked issue. Do not silently expand scope or rewrite unrelated code.
- Preserve existing architecture and conventions unless the issue explicitly changes them.
- Never access, mutate, seed, or test against production data. Never print secrets or commit environment files.
- Do not apply production database migrations, change paid plans/services, rotate credentials, or deploy production without explicit human approval.

## User interface
- Follow `docs/ui-rules.md`: Tailwind and shadcn/ui from `src/components/ui`, no hand-made buttons, fields, cards or dialogs. A test counts exceptions in old code and the numbers may only go down.

## Required verification
- Run the checks relevant to the change and report exact commands and outcomes. Do not claim checks passed if they were not run.
- Add regression tests for fixed bugs. For authorization changes, test both allowed access and denied cross-user access.
- For database changes, inspect migration ordering, constraints, indexes, RLS policies, grants, RPC security/search_path, and rollback/recovery implications.
- For uploads, validate actual content rather than trusting filenames or client MIME types; enforce size limits and safe storage behavior.
- For concurrent workflows, consider duplicate requests, race conditions, idempotency, and transaction boundaries.

## Pull requests
- Link the issue and explain behavior before/after, implementation choices, tests, risks, migration/deployment steps, and rollback.
- Complete the PR template. Call out anything not tested and any manual verification required.
- Do not self-approve, merge, or bypass failing checks. Leave final approval and production decisions to the repository owner.

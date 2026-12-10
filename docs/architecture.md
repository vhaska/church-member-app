# Architecture

[UML sekvenční diagram registrace a datový model](diagrams.md)

A Next.js App Router application on Node.js uses Prisma and PostgreSQL. Server Components render private data and Server Actions handle mutations. Congregation membership defines authorization. Roles are read from PostgreSQL on each request and never taken from client input.

| Role | Access |
| --- | --- |
| Member | Own dashboard, personal assessments, saved answers and results. |
| Ministry leader | Member access plus congregation-wide health aggregates. |
| Church administrator | Leader access plus member invitations and role assignments. |

Invite tokens are high-entropy, single-use, time-limited and stored as digests. Passwords use scrypt with random salts. Sessions use random opaque tokens in HTTP-only cookies and store only token digests. Registration consumes an invite atomically. Apply account and network-level throttling before enabling internet access.

## Data model

- A user belongs to one congregation in this initial release. Invitations and sessions are separate from user records.
- A published instrument version contains ordered questions, category mappings, localized labels and scale metadata. Create a new version to change approved content. English is the fallback locale.
- A personal attempt belongs to its user and references its instrument version. A revision counter prevents concurrent autosave overwrites. Submission validates completeness and freezes scores with the attempt. N/A is distinct from an unanswered item and from zero.
- Church Health is a permanent personal assessment. Its answers are private to the member in the portal. Leaders see only congregation-wide aggregates using the latest eight-area attempt per member and a minimum of ten eligible members for each category or statement. The eight area scores combine compatible versions. Statement scores are shown only for wording shared across the versions in the report.
- Earlier anonymous campaigns and their response records remain separate. Their closed reports are visible only to leaders of the same congregation. No identity is attached to legacy responses.
- Personal attempts freeze displayed wording, choices, order and answers in the language used at submission.

## Release sequence

1. Invitation registration, sign-in, private dashboard, role-gated administration and assessment catalog.
2. Load the supplied instruments and approved scoring rules. Enable questionnaire autosave, submission, member history and results.
3. Verify Church Health aggregation, permission boundaries and results with synthetic submissions.

Production needs HTTPS, restricted database access, encrypted storage and backups, a documented retention/deletion process, and an account recovery workflow. Keep response content out of error logs and analytics. Use a separate privileged process for provisioning a congregation and its first admin.

# Church Member Portal

A Next.js, TypeScript, PostgreSQL and Prisma application. The first release supports invitation-based accounts, sign-in, a private dashboard and role-gated pages. See [architecture](docs/architecture.md) for the database design, access rules and release sequence.

## Run locally

Use Node.js 22.12 or newer and a local PostgreSQL server. The included Compose file provides a development database with credentials matching the example environment file.

```sh
cp .env.example .env
docker compose up -d --wait db
npm ci
npm run db:deploy
npm run db:generate
npm run bootstrap -- "My Congregation" admin@example.org
npm run dev
```

Open http://localhost:3000/register and use the bootstrap invitation for the initial administrator. The Administration page creates invitations for members and ministry leaders. Share codes privately. Run bootstrap once per new congregation.

Members can complete the 70-statement Spirituality Assessment based on *Typy_spirituality_test*. It uses the four-point scale and ten temperament columns from the questionnaire. Results include Scripture references and reflection prompts from *Spirituality is the way we live out our relationship with God*. Older scores remain available in assessment history.

The portal, standard questionnaires and results are available in English, Czech, Spanish, Portuguese, German and Norwegian Bokmål. The language selection is saved in the browser. Custom campaign names and questions are displayed as entered. See [Editing copy and questionnaires](content/README.md) for the English-first translation workflow.

Members can also take the 128-question Spiritual Gifts Assessment and revisit their private results. It adapts Dave Koenig’s [Spiritual Gifts Survey](https://github.com/ndigitals/spiritual-gifts-test) under [GPLv2](docs/GPL-2.0.txt).

The 40-statement Church Health & Belonging assessment, based on the eight quality areas of [Natural Church Development](https://www.naturalchurchdevelopment.org/), is always available on the dashboard. Members can reopen all submitted assessments and their own saved answers. In the Church Health leader dashboard, the congregation-wide report uses each member’s latest submission to the eight-area questionnaire. Scores require ten eligible responses per area or statement. Earlier anonymous campaign reports remain separate.

Use development credentials only locally. Complete the production prerequisites in the architecture notes before collecting real member data.

## Share a test environment

See [Staging setup](deploy/STAGING.md) for the separate Compose project, invitation-based test accounts and SMTP password recovery.

## Database troubleshooting and tests

Run `npm run db:check` to verify that the connection and required tables work. It also runs before `npm run dev`. If the database is reachable but tables are missing, run `npm run db:deploy`.

The Compose instructions require a running Docker engine and the Compose plugin. You can also run PostgreSQL directly. Start it on port 5432 and create a local login role and database matching `.env`, or update `DATABASE_URL` to match your existing development database.

Run `npm test` for the database error handling tests.

On a Mac with the workspace PostgreSQL cluster already initialized in
`.local-postgres/`, use `sh scripts/local-postgres.sh start` before
`npm run dev`. The cluster listens on loopback. Its data persists across restarts.

### Reset an existing account password

From an interactive terminal in the project folder, run `npm run password:reset`.
Enter the registered email, then enter the new password twice at the hidden prompts.
A successful reset signs out existing sessions for that account and keeps its assessment history.

### Integration tests

Create a dedicated PostgreSQL database ending in `_test`. Set
`TEST_DATABASE_URL` to its connection string. Apply the migration with
`DATABASE_URL="$TEST_DATABASE_URL" npm run db:deploy`. Build the app and run
`DATABASE_URL="$TEST_DATABASE_URL" npm run start -- --hostname 127.0.0.1 --port 3311`.
In another terminal, set the same `TEST_DATABASE_URL` and run
`TEST_PORTAL_URL=http://127.0.0.1:3311 npm run test:integration`.

To test an outage, start a separate app instance with `DATABASE_URL` pointing
to an unused PostgreSQL port. Run
`TEST_DATABASE_OFFLINE=1 TEST_PORTAL_URL=http://127.0.0.1:3312 npm run test:integration`
without setting `TEST_DATABASE_URL` for this run.

## Where to make changes

| Change | Location |
| --- | --- |
| Text, questionnaire wording and translations | `content/<language>/` and `content/languages.json` |
| Pages, URLs and server actions | `src/app/` |
| Shared forms and presentation | `src/components/` |
| Assessment definitions, versioning and history | `src/lib/assessments/` |
| Accounts, sessions and password recovery | `src/lib/accounts/` |
| Translation loader and generated catalogue adapters | `src/lib/i18n/` |
| Database connection, schema and migrations | `src/lib/database/` and `prisma/` |
| Local verification and browser-facing integration tests | `tests/` |

Run `npm run translations:sync` after changing the language list. Keep client
form components separate from server actions. Server actions authenticate the
caller and validate inputs before writing to PostgreSQL.

For a preview alongside an existing website, see [VPS staging](deploy/STAGING.md).

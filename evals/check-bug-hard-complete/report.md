Depends on: none

## Observed
A loan is accepted with a due date that does not exist. `POST /api/loans` with `"dueOn": "2031-02-30"` answers 200, and the loan has `"due_on": "2031-02-30"`.

## Expected
`POST /api/loans` with `"dueOn": "2031-02-30"` answers 400 with `{ "error": { "code": "invalid", "message": "The due date is not a date." } }`, and no row is added to `loans`.

## Steps to reproduce
1. From the root of the repository, create the database: `sqlite3 bug.db < src/db/schema.sql`.
2. Add the data: `sqlite3 bug.db "INSERT INTO members (id, name, email, role) VALUES ('m1', 'Ana', 'ana@example.com', 'member'); INSERT INTO items (id, name, kind, added_at) VALUES ('i1', 'Drill', 'device', '2026-01-05T09:00:00.000Z'); INSERT INTO sessions VALUES ('t1', 'm1', '2090-01-01T00:00:00.000Z');"`
3. Start the server: `LENDERY_DB=bug.db PORT=8080 npm start`.
4. Send the request: `curl -i -X POST http://localhost:8080/api/loans -H 'authorization: Bearer t1' -d '{"itemId":"i1","dueOn":"2031-02-30"}'`.
5. Read the loans: `sqlite3 bug.db "SELECT due_on FROM loans"` prints `2031-02-30`.

## Environment
- Commit `@COMMIT@`, Node 24.9.0, Debian 13, no other configuration than the variables of step 3
- Likely in: `src/lib/dates.ts`, `src/services/loans.ts`

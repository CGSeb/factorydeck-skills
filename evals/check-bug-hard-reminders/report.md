Depends on: none

## Observed
A member with a late loan gets the same mail, `Drill is late`, again the next night.

## Expected
The member gets the mail `Drill is late` once for the loan. The nights after, no mail is sent for it.

## Steps to reproduce
1. Create an empty database from `src/db/schema.sql`, with one member, Ana (`ana@example.com`), and one device, `Drill`. Start the server.
2. As Ana, borrow the drill with `POST /api/loans` and yesterday's date as `dueOn`.
3. Run `npm run nightly`. Ana receives a mail.
4. Run `npm run nightly` again. Ana receives the same mail a second time.

## Environment
- Commit `@COMMIT@`, Node 24.9.0, Debian 13
- Likely in: `src/jobs/remind-late.ts`

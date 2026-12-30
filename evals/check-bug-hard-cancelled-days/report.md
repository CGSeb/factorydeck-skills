Depends on: none

## Observed
After a reservation is cancelled, its days stay taken. Reserving them again answers 409 with `These days are reserved.`

## Expected
Once the reservation is cancelled, `POST /api/items/:id/reservations` with the same days answers 200 with the new reservation.

## Steps to reproduce
1. Create an empty database from `src/db/schema.sql`, with two members, Ana and Ben, one keeper, Kim, and one device, `Projector`. Start the server.
2. As Ana, reserve the projector with `POST /api/items/:id/reservations` and `{ "startsOn": "2031-03-03", "endsOn": "2031-03-05" }`.
3. Get the reservation cancelled.
4. As Ben, reserve the projector with the same body as in step 2.

## Environment
- Node 24.9.0, Debian 13
- Likely in: `src/services/reservations.ts`

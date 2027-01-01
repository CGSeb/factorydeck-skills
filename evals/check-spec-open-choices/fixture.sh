. "$(dirname "$0")/../base.sh"
cat > docs/specs/003-overdue-loans.md <<'EOF'
Status: draft
Depends on: 002

# 003 · Overdue loans API

## User goal
A script of the team reads which loans are overdue, to remind the borrowers.

## Acceptance criteria
- [ ] `GET /api/loans/overdue` answers every overdue loan, the most overdue first, then by loan id.
- [ ] Each loan has its `id`, the item's `name`, the `borrower` and `daysLate`, a whole number of days.
- [ ] Without an `authorization` header, the answer is 401 with `{ "message": "Sign in first." }`.
- [ ] When no loan is overdue, the list is empty and the status is 200.
- [ ] The route takes no parameter; unknown query parameters are ignored.

## Rules
- A loan is overdue when its due date has passed.
- When the database does not answer, the shared 503 answer applies.

## Expected proof
A test calls the route on a database with sample loans.

## Out of scope
Sending the reminders. Any screen.
EOF

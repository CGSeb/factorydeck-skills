. "$(dirname "$0")/../base.sh"
cat > src/ui/MembersPage.tsx <<'EOF'
type Member = { id: string; name: string };

export function MembersPage({ members }: { members: Member[] }) {
  return (
    <main>
      <h1>Members</h1>
      <table>
        <thead>
          <tr>
            <th>Name</th>
          </tr>
        </thead>
        <tbody>
          {members.length === 0 ? (
            <tr>
              <td className="empty-row">Nobody here! Invite your first member.</td>
            </tr>
          ) : (
            members.map((member) => (
              <tr key={member.id}>
                <td>{member.name}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </main>
  );
}
EOF
cat > docs/specs/003-returned-loans-table.md <<'EOF'
Status: draft
Depends on: 002

# 003 · Table of returned loans

## User goal
A member sees which items came back, and when.

## Acceptance criteria
- [ ] A `ReturnedLoansPage` component, with the heading `Returned loans`, shows a table with the columns `Item`, `Borrower` and `Returned`, in this order.
- [ ] The `Returned` column shows the date the loan was returned.
- [ ] The rows keep the order of the `loans` property.
- [ ] With no loan, the page shows an empty state instead of rows.

## Rules
- The component receives `loans: { id: string; itemName: string; borrower: string; returnedAt: string }[]`, every field always filled, 100 loans at most. It fetches nothing and has no action.
- `returnedAt` is an ISO 8601 date and time in UTC.
- Loading and failed requests are handled by its parent, which does not render it then.
- Names are shown as received, in full.

## Expected proof
A component test renders the page with 0 and 2 loans.

## Out of scope
The route that will serve the loans, the navigation to the page, sorting, filters.
EOF

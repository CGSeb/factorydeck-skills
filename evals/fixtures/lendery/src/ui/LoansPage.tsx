import { EmptyState } from "./EmptyState.tsx";
import { formatDate } from "./format.ts";

type Row = { id: string; itemName: string; memberName: string; dueOn: string | null };

export function LoansPage({ loans }: { loans: Row[] }) {
  return (
    <main>
      <h1>Loans</h1>
      {loans.length === 0 ? (
        <EmptyState>Nothing is on loan.</EmptyState>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Member</th>
              <th>Due</th>
            </tr>
          </thead>
          <tbody>
            {loans.map((loan) => (
              <tr key={loan.id}>
                <td>{loan.itemName}</td>
                <td>{loan.memberName}</td>
                <td>{loan.dueOn ? formatDate(loan.dueOn) : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}

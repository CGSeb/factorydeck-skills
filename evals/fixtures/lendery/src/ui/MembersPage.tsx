import type { Member } from "../services/members.ts";
import { EmptyState } from "./EmptyState.tsx";

export function MembersPage({ members }: { members: Member[] }) {
  return (
    <main>
      <h1>Members</h1>
      {members.length === 0 ? (
        <EmptyState>No members yet.</EmptyState>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id}>
                <td>{member.name}</td>
                <td>{member.email}</td>
                <td>{member.role === "keeper" ? "Keeper" : "Member"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}

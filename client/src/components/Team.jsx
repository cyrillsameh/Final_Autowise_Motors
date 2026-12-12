// The six team members, shown as small pills side by side (used on the login page and in the footer).
export const TEAM = ["Cyrill Sameh", "Mina Emad", "Bavly Ragy", "Martin Wael", "Mariz George", "Nour Sayed"];

export default function Team() {
  return (
    <ul className="team" aria-label="Team members">
      {TEAM.map((n) => <li key={n}>{n}</li>)}
    </ul>
  );
}

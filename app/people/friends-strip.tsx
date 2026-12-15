import Link from "next/link";
import { Avatar } from "../components/avatar";
import type { Person } from "@/lib/people";

// A row of friends' pictures with their first name (or nickname); each opens their profile.
export function FriendsStrip({ friends }: { friends: Person[] }) {
  return (
    <ul className="flex flex-wrap gap-3">
      {friends.map((f) => (
        <li key={f.id}>
          <Link href={`/people/${f.id}`} className="flex w-tap-big flex-col items-center gap-1">
            <Avatar name={f.displayName} photoUrl={f.photoUrl} color={f.color} size={56} decorative />
            <span className="caption w-full truncate text-center">{f.nickname ?? f.displayName.split(" ")[0]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

import Link from "next/link";
import { cookies } from "next/headers";
import { Avatar } from "./avatar";
import { currentProfile } from "@/lib/profile-session";

// Your profile picture in the header and on Home; "Sign in" when nobody is signed in here.
export async function ProfileChip() {
  await cookies(); // read on every visit
  const me = await currentProfile();
  const p = me?.profile;
  if (!p) {
    return (
      <Link href="/profile" className="flex min-h-tap shrink-0 items-center rounded-control px-2 caption font-bold text-accent-ink">
        {me ? "Profile" : "Sign in"}
      </Link>
    );
  }
  return (
    <Link href="/profile" aria-label={`Your profile: ${p.displayName}`} className="flex min-h-tap min-w-tap shrink-0 items-center justify-center rounded-full">
      <Avatar name={p.displayName} photoUrl={p.photoUrl} color={p.color} size={40} decorative />
    </Link>
  );
}

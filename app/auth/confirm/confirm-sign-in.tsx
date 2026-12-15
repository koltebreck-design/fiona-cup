"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ButtonLink } from "../../components/ui/button";
import { verifyAccessToken, verifyLink } from "../../profile/actions";

// Where the link in the sign-in email lands. It reads the link's token, has the server
// check it, then opens the profile.
export function ConfirmSignIn() {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const tokenHash = query.get("token_hash");
    const accessToken = hash.get("access_token");
    const check = tokenHash
      ? verifyLink(tokenHash, query.get("type") ?? "email")
      : accessToken
        ? verifyAccessToken(accessToken)
        : Promise.resolve({ ok: false, message: hash.get("error_description") ?? "This link is missing its sign-in part. Send a new one." });
    check.then((r) => {
      if (r.ok) router.replace("/profile");
      else setProblem(r.message ?? "That link didn't work. Send a new one.");
    });
  }, [router]);

  if (!problem) return <p className="body text-ink-muted" aria-live="polite">Signing you in…</p>;
  return (
    <div className="flex flex-col gap-4">
      <p className="caption rounded-control border border-accent-line border-danger px-3 py-2 text-danger" aria-live="polite">
        ✕ {problem}
      </p>
      <ButtonLink href="/profile" variant="primary">
        Back to sign in
      </ButtonLink>
    </div>
  );
}

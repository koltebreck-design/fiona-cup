"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "../components/ui/button";
import { Field, FormMessage } from "../components/ui/field";
import { sendSignInEmail, verifyCode } from "./actions";

// Sign in with just an email: we send a code (and a link). No password to forget.
export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [state, setState] = useState<{ ok: boolean; message?: string } | null>(null);
  const [pending, start] = useTransition();

  function send() {
    start(async () => {
      const r = await sendSignInEmail(email);
      setState(r.ok ? null : r);
      if (r.ok) setSent(true);
    });
  }

  function check() {
    start(async () => {
      const r = await verifyCode(email, code);
      setState(r.ok ? null : r);
      if (r.ok) router.refresh();
    });
  }

  if (!sent) {
    return (
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <Field
          label="Your email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          hint="We'll email you a code. No password needed."
        />
        <FormMessage state={state} />
        <Button type="submit" variant="primary" disabled={pending || !email}>
          {pending ? "Sending…" : "Email me a code"}
        </Button>
      </form>
    );
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        check();
      }}
    >
      <p className="body">
        Check <span className="font-bold">{email}</span>. Type the code from the email here, or tap the link in it.
      </p>
      <Field
        label="Code from the email"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        required
        value={code}
        onChange={(e) => setCode(e.target.value)}
        className="score"
      />
      <FormMessage state={state} />
      <Button type="submit" variant="primary" disabled={pending || !code}>
        {pending ? "Checking…" : "Sign in"}
      </Button>
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="quiet" onClick={send} disabled={pending}>
          Send a new code
        </Button>
        <Button
          variant="quiet"
          onClick={() => {
            setSent(false);
            setCode("");
            setState(null);
          }}
        >
          Use a different email
        </Button>
      </div>
    </form>
  );
}

"use client";

import { useTransition } from "react";
import { Button } from "../components/ui/button";
import { lockSetup } from "./actions";

export function LockButton() {
  const [pending, start] = useTransition();
  return (
    <Button variant="quiet" disabled={pending} onClick={() => start(() => lockSetup())}>
      Lock setup on this phone
    </Button>
  );
}

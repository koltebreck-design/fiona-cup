"use client";

import { useTransition } from "react";
import { Button } from "../components/ui/button";
import { lockSetup } from "./actions";

export function LockButton() {
  const [pending, start] = useTransition();
  return (
    <Button variant="quiet" disabled={pending} onClick={() => start(() => lockSetup())}>
      Lock admin tools on this phone
    </Button>
  );
}

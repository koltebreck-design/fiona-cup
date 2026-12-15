"use client";

import { useState } from "react";
import { Button } from "../components/ui/button";

// Share opens the phone's own share sheet (Messages, WhatsApp, ...). Copy is the backup.
export function ShareButtons({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Fiona Golf", text: "Fiona Golf: put it on your home screen", url });
        return;
      } catch {
        return; // closed the share sheet
      }
    }
    await copy();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // No clipboard access (old browser): the link is written out above.
    }
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <Button variant="primary" className="w-full" onClick={share}>
        Share link
      </Button>
      <Button className="w-full" onClick={copy} aria-live="polite">
        {copied ? "✓ Link copied" : "Copy link"}
      </Button>
    </div>
  );
}

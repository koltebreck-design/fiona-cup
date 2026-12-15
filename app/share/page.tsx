import { Suspense } from "react";
import { headers } from "next/headers";
import { Card } from "../components/ui/card";
import { Page } from "../components/ui/page-shell";
import { PageTitle } from "../components/ui/page-title";
import { qrPath } from "@/lib/qr";
import { ShareButtons } from "./share-buttons";

export default function SharePage() {
  return (
    <Page>
      <PageTitle title="Share the app" caption="Friends scan the code or tap the link, and it walks them through putting Fiona Golf on their home screen." />
      <Suspense fallback={<Card><p className="caption text-ink-muted">Making the code…</p></Card>}>
        <ShareCard />
      </Suspense>
      <p className="caption text-ink-muted">
        To keep score they tap Join the round and type the round code. Only the organizer has it, so the code
        isn&apos;t in this QR.
      </p>
    </Page>
  );
}

async function ShareCard() {
  // The real address of the app: Vercel's production address when there is one, otherwise this one.
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? (await headers()).get("host") ?? "localhost:3000";
  // The Install page (/install): it helps them put the app on their home screen, or opens it.
  const url = `${host.startsWith("localhost") ? "http" : "https"}://${host}/install`;
  const { d, size } = qrPath(url);
  return (
    <Card>
      <div className="flex flex-col items-center gap-4">
        {/* Always dark squares on white, in both themes, so every camera can read it. */}
        <div data-theme="light" className="w-full max-w-xs rounded-card bg-surface-raised p-3 text-ink">
          <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`QR code for ${url}`} className="block h-auto w-full" shapeRendering="crispEdges">
            <path d={d} fill="currentColor" />
          </svg>
        </div>
        <p className="body break-all text-center font-bold">{url.replace(/^https?:\/\//, "")}</p>
        <ShareButtons url={url} />
      </div>
    </Card>
  );
}

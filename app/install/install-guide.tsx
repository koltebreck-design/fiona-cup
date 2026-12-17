"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LogoMark } from "../components/logo-badge";
import { Card } from "../components/ui/card";
import { Button, ButtonLink } from "../components/ui/button";
import { installView, IPHONE_STEPS, type InstallView } from "@/lib/install";

// Android Chrome's own install prompt, kept until the button is tapped.
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

function Hero({ title, caption }: { title: string; caption: ReactNode }) {
  return (
    <section className="flex flex-col items-center gap-3 text-center">
      <LogoMark size={120} className="float-logo" />
      <h1 className="title">{title}</h1>
      <p className="body text-ink-muted">{caption}</p>
    </section>
  );
}

// Read once on the phone (the server can't know): which screen this phone gets.
function readView(): InstallView {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  // iPads ask for the desktop site, so they say "Macintosh": a touch screen gives them away.
  const ua = /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1
    ? navigator.userAgent.replace("Macintosh", "iPad")
    : navigator.userAgent;
  return installView(ua, standalone);
}
const noSubscribe = () => () => {};

export function InstallGuide() {
  const router = useRouter();
  const view = useSyncExternalStore(noSubscribe, readView, () => null);
  // Chrome's offer, caught early by the script in app/layout.tsx, or later by the listener below.
  const [prompt, setPrompt] = useState<InstallPrompt | null>(() =>
    typeof window === "undefined" ? null : ((window as Window & { __fionaInstall?: InstallPrompt }).__fionaInstall ?? null),
  );

  useEffect(() => {
    if (view === "installed") router.replace("/");
  }, [view, router]);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault(); // keep Chrome's prompt for our button
      setPrompt(e as InstallPrompt);
    };
    const onInstalled = () => router.replace("/");
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [router]);

  if (view === null || view === "installed") return <Hero title="Fiona Golf" caption="Opening…" />;
  if (view === "iphone") return <IphoneSteps />;
  if (view === "iphone-in-app") return <OpenInSafari />;
  if (view === "android") return <Android prompt={prompt} />;
  return <OnAComputer />;
}

// --- iPhone: a real screen recording of the five taps, then the same steps as a list ---------

function IphoneSteps() {
  // With reduced motion the video waits for a tap on play instead of starting by itself.
  const still = useSyncExternalStore(noSubscribe, () => window.matchMedia("(prefers-reduced-motion: reduce)").matches, () => true);
  return (
    <>
      <Hero title="Put Fiona Golf on your phone" caption="5 quick taps in Safari. Then it opens like an app." />
      <Card className="overflow-hidden p-0">
        <video
          key={still ? "still" : "play"}
          src="/install-iphone.mp4"
          poster="/install-iphone.jpg"
          width={1080}
          height={1920}
          className="block h-auto w-full"
          autoPlay={!still}
          controls={still}
          muted
          loop
          playsInline
          aria-label="Video: the five taps that put Fiona Golf on your home screen"
        />
      </Card>
      <ol className="flex flex-col gap-3">
        {IPHONE_STEPS.map((s, i) => (
          <NumberedRow key={s.title} n={i + 1} title={s.title}>{s.detail}</NumberedRow>
        ))}
      </ol>
    </>
  );
}

// --- Inside another app's browser --------------------------------------------------------

function OpenInSafari() {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${location.origin}/install`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // No clipboard here: the address is written out below.
    }
  }
  return (
    <>
      <Hero title="Open this in Safari first" caption="This app's browser can't add Fiona Golf to your home screen." />
      <ol className="flex flex-col gap-3">
        <NumberedRow n={1} title="Copy the link">Tap the button below.</NumberedRow>
        <NumberedRow n={2} title="Open Safari and paste it">Then follow the quick steps.</NumberedRow>
      </ol>
      <Button variant="primary" onClick={copy} aria-live="polite">{copied ? "✓ Link copied" : "Copy link"}</Button>
      <p className="caption break-all text-center text-ink-muted">{location.host}/install</p>
    </>
  );
}

function NumberedRow({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <Card as="li" className="flex items-center gap-4">
      <span className="label grid h-12 w-12 shrink-0 place-items-center rounded-full border border-line-strong text-accent-ink">{n}</span>
      <div className="flex flex-col gap-1">
        <p className="heading">{title}</p>
        <p className="caption text-ink-muted">{children}</p>
      </div>
    </Card>
  );
}

// --- Android ----------------------------------------------------------------------------

function Android({ prompt }: { prompt: InstallPrompt | null }) {
  if (!prompt) {
    // Chrome hasn't offered its button (another browser, or it wants a moment): its own menu does it.
    return (
      <>
        <Hero title="Put Fiona Golf on your phone" caption="Two taps and it opens like an app, right from your home screen." />
        <ol className="flex flex-col gap-3">
          <NumberedRow n={1} title="Tap ⋮ at the top right">Your browser&apos;s menu.</NumberedRow>
          <NumberedRow n={2} title="Tap Install app">Or Add to Home screen. Then tap Install.</NumberedRow>
        </ol>
        <ButtonLink href="/" variant="primary">Open Fiona Golf</ButtonLink>
      </>
    );
  }
  return (
    <>
      <Hero title="Put Fiona Golf on your phone" caption="One tap and it opens like an app, right from your home screen." />
      <Button variant="primary" className="min-h-tap-big" onClick={() => prompt.prompt()}>Install Fiona Golf</Button>
      <p className="caption text-center text-ink-muted">Your phone asks once to confirm. No app store, nothing to sign up for.</p>
    </>
  );
}

// --- A computer -------------------------------------------------------------------------

function OnAComputer() {
  return (
    <>
      <Hero title="Open this on your phone" caption="Fiona Golf goes on your phone's home screen. Text yourself this link, or scan the code on the Share screen." />
      <ButtonLink href="/share" variant="primary">Show the code</ButtonLink>
    </>
  );
}

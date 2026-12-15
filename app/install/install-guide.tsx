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

// --- iPhone: the steps play by themselves, then Replay -----------------------------------

function IphoneSteps() {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [run, setRun] = useState(0); // bumps on Replay so the bars start over
  const s = IPHONE_STEPS[step];
  const last = step === IPHONE_STEPS.length - 1;

  // Move on after each step's time; the last one stays up and Replay appears.
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => (last ? setDone(true) : setStep(step + 1)), s.ms);
    return () => clearTimeout(t);
  }, [step, done, last, s.ms, run]);

  function replay() {
    setStep(0);
    setDone(false);
    setRun(run + 1);
  }

  return (
    <>
      <Hero title="Put Fiona Golf on your phone" caption={`Step ${step + 1} of ${IPHONE_STEPS.length}`} />
      {/* Progress: one bar per step; the current one fills up as it plays. */}
      <div className="flex gap-1" aria-hidden>
        {IPHONE_STEPS.map((x, i) => (
          <span key={x.title} className="h-1 flex-1 overflow-hidden rounded-tag bg-line">
            <span
              key={i === step ? `on-${run}-${step}-${done}` : "off"}
              className={`block h-full bg-ink ${i === step && !done ? "step-fill" : ""}`}
              style={
                i < step || done
                  ? { width: "100%" }
                  : i === step
                    ? { width: "0%", animation: `grow ${x.ms}ms linear forwards` }
                    : { width: "0%" }
              }
            />
          </span>
        ))}
      </div>
      <Card className="flex flex-col items-center gap-4 text-center">
        <div key={`${run}-${step}`} className="w-full animate-pop">
          <StepPicture step={step} />
        </div>
        <p className="heading" aria-live="polite">{s.title}</p>
        <p className="caption text-ink-muted">{s.detail}</p>
      </Card>
      {done && (
        <Button variant="primary" className="animate-rise" onClick={replay}>
          Replay
        </Button>
      )}
    </>
  );
}

const PlusSquare = () => (
  <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 4h16v16H4zM12 8v8M8 12h8" /></svg>
);

/** A small drawing of what to look for on screen, the thing to tap ringed in teal. */
function StepPicture({ step }: { step: number }) {
  if (step === 0) {
    // Safari's address bar: the ☰ menu button on the left, then the address.
    return (
      <div className="flex w-full items-center gap-3 rounded-control border border-line bg-surface-sunken px-3 py-3 text-ink-muted">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-accent-line text-accent-ink"><Lines /></span>
        <span className="caption flex-1 text-center">{location.host}</span>
        <span className="h-10 w-10 shrink-0" aria-hidden />
      </div>
    );
  }
  if (step === 1) {
    // The menu that slides up, with Share picked out.
    return (
      <MenuList
        before={["Bookmarks", "Add Bookmark"]}
        pick={<><span className="body font-bold">Share</span><span className="text-accent-ink"><ShareIcon /></span></>}
        after={["Find on Page"]}
      />
    );
  }
  if (step === 2) {
    // The share sheet: a row of apps, then the list, with Add to Home Screen further down.
    return (
      <MenuList
        before={["Copy", "Add to Reading List"]}
        pick={<><span className="body font-bold">Add to Home Screen</span><span className="text-accent-ink"><PlusSquare /></span></>}
        after={["Markup"]}
      />
    );
  }
  // The Add to Home Screen sheet: Cancel, the title, Add, and the icon with its name.
  return (
    <div className="flex w-full flex-col gap-3 rounded-control border border-line bg-surface-sunken p-3">
      <div className="flex items-center justify-between">
        <span className="caption text-ink-muted">Cancel</span>
        <span className="caption text-ink">Add to Home Screen</span>
        <span className="body rounded-control border-accent-line px-3 py-1 font-bold text-accent-ink">Add</span>
      </div>
      <div className="flex items-center gap-3 text-left">
        {/* eslint-disable-next-line @next/next/no-img-element -- the app's own icon, tiny and fixed */}
        <img src="/apple-icon.png" alt="" width={48} height={48} className="rounded-control" />
        <span className="body font-bold text-ink">FIONA</span>
      </div>
    </div>
  );
}

/** A menu drawn as a short list: dim rows around the one to tap. */
function MenuList({ before, pick, after }: { before: string[]; pick: ReactNode; after: string[] }) {
  const dim = (t: string) => <span key={t} className="caption px-4 py-3 text-ink-muted">{t}</span>;
  return (
    <div className="flex w-full flex-col rounded-control border border-line bg-surface-sunken text-left">
      {before.map(dim)}
      <span className="flex items-center justify-between rounded-control border-accent-line px-4 py-3 text-ink">{pick}</span>
      {after.map(dim)}
    </div>
  );
}

const Lines = () => (
  <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);
const ShareIcon = () => (
  <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1" /></svg>
);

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

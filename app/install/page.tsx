import type { Metadata } from "next";
import { Page } from "../components/ui/page-shell";
import { InstallGuide } from "./install-guide";

export const metadata: Metadata = { title: "Put Fiona Golf on your phone" };

// The link to text a friend: it helps them put the app on their home screen. The phone itself
// decides what shows (install-guide.tsx): Android gets one Install button, an iPhone gets the
// three steps one at a time, and a phone that has it already goes straight into the app.
export default function InstallPage() {
  return (
    <Page>
      <InstallGuide />
    </Page>
  );
}

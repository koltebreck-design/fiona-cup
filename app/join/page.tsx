import { Page } from "../components/ui/page-shell";
import { PageTitle } from "../components/ui/page-title";
import { JoinForm } from "./join-form";

export default function JoinPage() {
  return (
    <Page>
      <PageTitle title="Join the round" caption="Enter the 4-digit code, then tap your name." />
      <JoinForm />
    </Page>
  );
}

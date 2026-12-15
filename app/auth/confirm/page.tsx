import { Page } from "../../components/ui/page-shell";
import { PageTitle } from "../../components/ui/page-title";
import { ConfirmSignIn } from "./confirm-sign-in";

export default function ConfirmPage() {
  return (
    <Page>
      <PageTitle title="Signing in" />
      <ConfirmSignIn />
    </Page>
  );
}

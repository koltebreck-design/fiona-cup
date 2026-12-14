import { Suspense } from "react";
import { Page } from "../components/ui/page-shell";
import { PageTitle, SampleNotice } from "../components/ui/page-title";
import { Tag } from "../components/ui/tag";
import { DbStatus, DbStatusLoading } from "./db-status";
import { SetupForm } from "./setup-form";

export default function SetupPage() {
  return (
    <Page>
      <PageTitle title="Setup" caption="Course, round code, foursomes and side games." aside={<Tag tone="amber">Admin</Tag>} />
      <Suspense fallback={<DbStatusLoading />}>
        <DbStatus />
      </Suspense>
      <SetupForm />
      <SampleNotice />
    </Page>
  );
}

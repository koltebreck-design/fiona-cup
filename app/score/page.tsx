import { Page } from "../components/ui/page-shell";
import { SampleNotice } from "../components/ui/page-title";
import { ScoreEntry } from "./score-entry";

export default function ScorePage() {
  return (
    <Page>
      <ScoreEntry />
      <SampleNotice />
    </Page>
  );
}

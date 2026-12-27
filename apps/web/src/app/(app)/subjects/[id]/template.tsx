import { ViewTransition } from "react";

/** Only the content below the subject's tabs changes between tabs. */
export default function SubjectTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-swap" exit="page-swap" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}

import { ViewTransition } from "react";

/** The page inside the frame cross-fades; the sidebar and top bar stay still. */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-swap" exit="page-swap" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}

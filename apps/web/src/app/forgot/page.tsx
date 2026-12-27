import { Suspense } from "react";
import { AuthForm, AuthShell } from "@/features/auth";

export const metadata = { title: "xor" };

export default function Page() {
  return (
    <Suspense fallback={<AuthShell scene="den" />}>
      <AuthForm mode="forgot" />
    </Suspense>
  );
}


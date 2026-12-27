"use client";
import { useState } from "react";
import { useNav } from "@/hooks/useNav";
import { updateUserPassword } from "../services/authClientService";
import AuthShell from "./AuthShell";
import PasswordField from "./PasswordField";

export default function ResetPasswordForm() {
  const { go, pending } = useNav();
  const [password, setPassword] = useState("");
  const [working, setBusy] = useState(false);
  const busy = working || pending;
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await updateUserPassword(password);
      go("/home", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Almost there.">
      <h1 className="text-3xl">Set a new password</h1>
      <form onSubmit={submit} noValidate className="auth-fields">
        <PasswordField id="pw" label="New password" isNew value={password} error={error} onChange={(value) => { setPassword(value); setError(null); }} />
        <button className="btn btn-primary btn-lg auth-go" disabled={busy}>{busy && <span className="spinner" aria-hidden />} Save password</button>
      </form>
    </AuthShell>
  );
}

"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowSquareOutIcon, CaretLeftIcon, CheckCircleIcon, CheckIcon, CopyIcon, EnvelopeSimpleIcon } from "@phosphor-icons/react";
import { useNav } from "@/hooks/useNav";
import {
  requestPasswordReset,
  signInWithEmail,
  signInWithGoogleOAuth,
  signUpWithEmail,
} from "../services/authClientService";
import type { AuthMode, InApp } from "../types";
import { detectInApp, emailAuthError, openInBrowserHref, safeNext } from "../utils";
import AuthShell from "./AuthShell";
import PasswordField from "./PasswordField";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}

export default function AuthForm({ mode: initialMode }: { mode: AuthMode }) {
  const { go, pending } = useNav();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [activeMode, setActiveMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [working, setBusy] = useState(false);
  const busy = working || pending;
  const [error, setError] = useState<string | null>(params.get("error"));
  const [badField, setBadField] = useState<"email" | "password" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [inApp, setInApp] = useState<InApp>(null);
  const [showOpenOut, setShowOpenOut] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setActiveMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    const found = detectInApp(navigator.userAgent);
    setInApp(found);
    if (found && params.get("error")) setShowOpenOut(true);
  }, [params]);

  function switchTab(target: AuthMode) {
    setActiveMode(target);
    setError(null);
    setBadField(null);
    setNotice(null);
    if (typeof window !== "undefined") {
      const search = window.location.search;
      const path = target === "login" ? "/login" : target === "signup" ? "/signup" : "/forgot";
      window.history.replaceState(null, "", `${path}${search}`);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  const callback = (to: string) =>
    `${window.location.origin}/auth/callback?next=${encodeURIComponent(to)}`;

  async function google() {
    if (inApp) {
      setShowOpenOut(true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      sessionStorage.setItem("xor-arrive", "1"); // Google comes back as a fresh page load; layout.tsx reads this
      await signInWithGoogleOAuth(callback(next));
    } catch (err) {
      sessionStorage.removeItem("xor-arrive");
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  /** Say what is wrong next to the field, and put the cursor in it. */
  function wrong(field: "email" | "password", message: string) {
    setNotice(null);
    setError(message);
    setBadField(field);
    document.getElementById(field)?.focus();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      wrong("email", "Enter a full email address, like you@school.edu.");
      return;
    }
    if (activeMode !== "forgot" && password.length < 8) {
      wrong("password", activeMode === "login" ? "Passwords have at least 8 characters. Check yours." : "Use at least 8 characters.");
      return;
    }

    setBusy(true);
    setError(null);
    setBadField(null);
    setNotice(null);
    try {
      if (activeMode === "login") {
        await signInWithEmail(email, password);
        go(next, { replace: true, refresh: true, enterApp: true });
      } else if (activeMode === "signup") {
        const data = await signUpWithEmail(email, password, callback(next));
        if (data.session) {
          go(`/onboarding?next=${encodeURIComponent(next)}`, { replace: true, refresh: true });
        } else {
          setNotice("Check your email and open the link we sent. Then you can log in.");
        }
      } else {
        await requestPasswordReset(email, callback("/reset-password"));
        setNotice("If that email has an account, a reset link is on its way.");
      }
    } catch (err) {
      setError(emailAuthError(err instanceof Error ? err.message : "Something went wrong."));
    } finally {
      setBusy(false);
    }
  }

  const copy = {
    login: { title: "Log in to xor", button: "Log in", busy: "Logging in", hello: "Welcome back. Pick up where you left off." },
    signup: { title: "Create your account", button: "Create account", busy: "Creating account", hello: "Turn class files into quizzes for your whole group." },
    forgot: { title: "Reset your password", button: "Send reset link", busy: "Sending", hello: "Let’s get you back in." },
  }[activeMode];
  const outHref = showOpenOut && inApp ? openInBrowserHref(location.href, inApp) : null;

  const joining = next.startsWith("/join/") && activeMode !== "forgot";

  return (
    <AuthShell scene={activeMode === "signup" ? "door" : "den"} title={joining ? "Your group is already studying." : copy.hello}>
      <h1 key={activeMode} className="auth-swap text-3xl md:text-[2rem]">{copy.title}</h1>
      {activeMode === "forgot" ? (
        <button type="button" className="link mt-2 inline-flex min-h-8 items-center gap-1" onClick={() => switchTab("login")}><CaretLeftIcon size={16} weight="bold" aria-hidden /> Back to log in</button>
      ) : (
        <div className="auth-tabs" role="group" aria-label="Log in or sign up" data-on={activeMode}>
          <button type="button" aria-pressed={activeMode === "login"} onClick={() => switchTab("login")}>Log in</button>
          <button type="button" aria-pressed={activeMode === "signup"} onClick={() => switchTab("signup")}>Sign up</button>
        </div>
      )}

      <form onSubmit={submit} noValidate className="auth-fields">
        {activeMode !== "forgot" && (
          <>
            <button type="button" onClick={google} disabled={busy} className="btn btn-secondary btn-lg auth-google"><GoogleIcon /> <span><span className="auth-long">Continue with </span>Google</span></button>
            <div className="auth-or"><span /> or use your email <span /></div>
          </>
        )}
        <div>
          <label className="label" htmlFor="email">Email</label>
          <div className="auth-box">
            <EnvelopeSimpleIcon size={20} weight="bold" aria-hidden />
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              className="input auth-input"
              aria-invalid={badField === "email" || undefined}
              aria-describedby={badField === "email" ? "email-error" : undefined}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
                setBadField(null);
              }}
            />
            {/^\S+@\S+\.\S{2,}$/.test(email) && <CheckCircleIcon size={22} weight="fill" aria-hidden className="auth-ok pop" />}
          </div>
          {badField === "email" && error && <p id="email-error" role="alert" className="field-error">{error}</p>}
        </div>
        {activeMode !== "forgot" && (
          <PasswordField
            key={activeMode}
            id="password"
            label="Password"
            value={password}
            isNew={activeMode === "signup"}
            error={badField === "password" ? error : null}
            aside={activeMode === "login" && <button type="button" className="link text-[0.9375rem]" onClick={() => switchTab("forgot")}>Forgot password?</button>}
            onChange={(value) => {
              setPassword(value);
              setError(null);
              setBadField(null);
            }}
          />
        )}
        {error && !badField && !(showOpenOut && inApp) && <p role="alert" className="notice notice-error">{error}</p>}
        {notice && <p role="status" className="notice bg-mint-tint">{notice}</p>}
        <button type="submit" disabled={busy} className="btn btn-primary btn-lg auth-go">{busy && <span className="spinner" aria-hidden />} {busy ? copy.busy : copy.button}</button>
        {showOpenOut && inApp && (
          <div className="notice pop block bg-sun-tint" role="alert">
            <p className="font-bold">Google can&apos;t sign you in inside {inApp.app}</p>
            <p className="mt-0.5">Open this page in your normal browser, or use your email above.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {outHref && <a href={outHref} className="btn btn-primary btn-sm"><ArrowSquareOutIcon size={16} weight="bold" /> Open in {inApp.android ? "Chrome" : "Safari"}</a>}
              <button type="button" onClick={copyLink} className="btn btn-secondary btn-sm">{copied ? <CheckIcon size={16} weight="bold" /> : <CopyIcon size={16} weight="bold" />} {copied ? "Copied" : "Copy link"}</button>
            </div>
          </div>
        )}
      </form>
    </AuthShell>
  );
}

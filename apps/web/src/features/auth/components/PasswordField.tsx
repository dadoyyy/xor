"use client";
import { useState } from "react";
import { EyeIcon, EyeSlashIcon, LockSimpleIcon } from "@phosphor-icons/react";

const LEAST = 8;

/** A password box with a show button and a Caps Lock warning. `isNew` adds the length rule, one step per character. */
export default function PasswordField({ id, label, value, onChange, error, isNew = false, aside }: { id: string; label: string; value: string; onChange: (value: string) => void; error?: string | null; isNew?: boolean; aside?: React.ReactNode }) {
  const [shown, setShown] = useState(false);
  const [caps, setCaps] = useState(false);
  const enough = value.length >= LEAST;
  const checkCaps = (e: React.KeyboardEvent) => setCaps(e.getModifierState?.("CapsLock") ?? false);
  const about = [error ? `${id}-error` : isNew && `${id}-hint`, caps && `${id}-caps`].filter(Boolean).join(" ");
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label className="label" htmlFor={id}>{label}</label>
        {aside}
      </div>
      <div className="auth-box">
        <LockSimpleIcon size={20} weight="bold" aria-hidden />
        <input
          id={id}
          type={shown ? "text" : "password"}
          autoComplete={isNew ? "new-password" : "current-password"}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={about || undefined}
          className="input auth-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={checkCaps}
          onKeyUp={checkCaps}
          onBlur={() => setCaps(false)}
        />
        {/* mousedown would take the cursor out of the field */}
        <button type="button" className="icon-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"}>{shown ? <EyeSlashIcon size={20} weight="bold" /> : <EyeIcon size={20} weight="bold" />}</button>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="field-error">{error}</p>}
      {caps && <p id={`${id}-caps`} role="status" className="hint mt-1.5 font-semibold">Caps Lock is on</p>}
      {isNew && !error && (
        <div className="mt-2 flex items-center justify-between gap-4">
          <p id={`${id}-hint`} className={`hint ${enough ? "font-semibold !text-mint" : ""}`}>{enough ? "Long enough" : `At least ${LEAST} characters`}</p>
          <span aria-hidden className="auth-steps" data-full={enough || undefined}>{Array.from({ length: LEAST }, (_, i) => <i key={i} data-on={i < value.length || undefined} />)}</span>
        </div>
      )}
    </div>
  );
}

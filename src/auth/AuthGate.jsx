import { useState } from "react";
import { supabaseConfigurationError } from "../lib/supabase";

export function AuthGate({ auth }) {
  const [mode, setMode] = useState("welcome");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");

  if (supabaseConfigurationError) {
    return (
      <AuthPage
        title="Connect your development project"
        message={supabaseConfigurationError}
      />
    );
  }

  if (auth.authLoading) {
    return <AuthPage title="Restoring your account" message="Please wait…" />;
  }

  if (auth.authError && !auth.session) {
    return (
      <AuthPage
        title="Couldn't connect to Supabase"
        message={auth.authError}
        action={
          <button
            className="dialog-primary"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
        }
      />
    );
  }

  if (!auth.session) {
    if (mode === "recover") {
      async function submitRecovery(event) {
        event.preventDefault();
        setBusy(true);
        setFormError("");
        setMessage("");
        const error = await auth.requestRecoveryLink(email);
        setBusy(false);
        if (error) {
          setFormError(error.message);
        } else {
          setMessage(
            "If this email is linked to an account, a sign-in link will arrive shortly. It won't create a new account.",
          );
        }
      }

      return (
        <AuthPage title="Recover your account">
          <p>
            Enter the verified recovery email linked to your room-booking
            account. This signs you back into the same account and keeps your
            bookings.
          </p>
          <form className="auth-form" onSubmit={submitRecovery}>
            <label className="field-label" htmlFor="recovery-email">
              Email address
            </label>
            <input
              id="recovery-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            {formError && (
              <p className="form-error" role="alert">
                {formError}
              </p>
            )}
            {message && (
              <p className="auth-success" role="status">
                {message}
              </p>
            )}
            <button className="dialog-primary" type="submit" disabled={busy}>
              {busy ? "Sending…" : "Email me a sign-in link"}
            </button>
          </form>
          <button
            className="text-button"
            onClick={() => {
              setMode("welcome");
              setFormError("");
              setMessage("");
            }}
          >
            Back
          </button>
        </AuthPage>
      );
    }

    async function startAccount() {
      setBusy(true);
      setFormError("");
      const error = await auth.startAnonymousSession();
      setBusy(false);
      if (error) setFormError(error.message);
    }

    return (
      <AuthPage title="Practice rooms, together">
        <p>
          Choose a display name to get started. No password or login details are
          needed.
        </p>
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        <button
          className="dialog-primary"
          onClick={startAccount}
          disabled={busy}
        >
          {busy ? "Starting…" : "Get started"}
        </button>
        <button className="text-button" onClick={() => setMode("recover")}>
          Already have an account? Recover it
        </button>
      </AuthPage>
    );
  }

  if (auth.profileLoading) {
    return <AuthPage title="Loading your profile" message="Please wait…" />;
  }

  if (auth.profileError) {
    return (
      <AuthPage
        title="Couldn't load your profile"
        message={auth.profileError}
        action={
          <button className="dialog-primary" onClick={auth.retryProfileLoad}>
            Try again
          </button>
        }
      />
    );
  }

  if (!auth.profile) {
    async function saveName(event) {
      event.preventDefault();
      setBusy(true);
      setFormError("");
      const { error } = await auth.saveDisplayName(displayName);
      setBusy(false);
      if (error) setFormError(error.message);
    }

    return (
      <AuthPage title="What should we call you?">
        <p>This name appears beside your bookings.</p>
        <form className="auth-form" onSubmit={saveName}>
          <label className="field-label" htmlFor="display-name">
            Display name
          </label>
          <input
            id="display-name"
            autoComplete="nickname"
            maxLength={40}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            required
          />
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}
          <button className="dialog-primary" type="submit" disabled={busy}>
            {busy ? "Saving…" : "Continue"}
          </button>
        </form>
        <p className="auth-footnote">
          You can add a verified recovery email from your profile after setup.
        </p>
      </AuthPage>
    );
  }

  return null;
}

function AuthPage({ title, message, action, children }) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <span className="auth-brand-mark">B</span>
        <p className="eyebrow">Bursify · Practice rooms</p>
        <h1>{title}</h1>
        {message && <p className="auth-message">{message}</p>}
        {children}
        {action}
      </section>
    </main>
  );
}

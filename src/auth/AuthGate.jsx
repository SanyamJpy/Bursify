import { useState } from "react";
import { supabaseConfigurationError } from "../lib/supabase";
import { LanguagePicker } from "../lib/LanguagePicker";
import { PasswordInput } from "../lib/PasswordInput";
import { useLanguage } from "../lib/useLanguage";

export function AuthGate({ auth }) {
  const { language, t } = useLanguage();
  const [mode, setMode] = useState("welcome");
  const [displayName, setDisplayName] = useState(null);
  const currentDisplayName =
    displayName ?? auth.session?.user.user_metadata?.display_name ?? "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");

  if (supabaseConfigurationError) {
    return (
      <AuthPage
        title={t("Connect your development project")}
        message={supabaseConfigurationError}
      />
    );
  }

  if (auth.authLoading) {
    return (
      <AuthPage
        title={t("Restoring your account")}
        message={t("Please wait…")}
      />
    );
  }

  if (auth.authError && !auth.session) {
    return (
      <AuthPage
        title={t("Couldn't connect to Supabase")}
        message={auth.authError}
        action={
          <button
            className="dialog-primary"
            onClick={() => window.location.reload()}
          >
            {t("Try again")}
          </button>
        }
      />
    );
  }

  if (auth.recoveryMode) {
    async function resetPassword(event) {
      event.preventDefault();
      setFormError("");
      if (password.length < 8) {
        setFormError(t("Use a password with at least 8 characters."));
        return;
      }
      if (password !== confirmPassword) {
        setFormError(t("The passwords don't match."));
        return;
      }

      setBusy(true);
      const { error } = await auth.updatePassword(password);
      setBusy(false);
      if (error) setFormError(error.message);
    }

    return (
      <AuthPage
        title={t("Choose a new password")}
        message={t("Set a new password for your BursiFrei account.")}
      >
        <form className="auth-form" onSubmit={resetPassword}>
          <PasswordFields
            password={password}
            setPassword={setPassword}
            confirmPassword={confirmPassword}
            setConfirmPassword={setConfirmPassword}
          />
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}
          <button className="dialog-primary" type="submit" disabled={busy}>
            {busy ? t("Saving…") : t("Update password")}
          </button>
        </form>
      </AuthPage>
    );
  }

  if (!auth.session) {
    if (mode === "signup") {
      async function createAccount(event) {
        event.preventDefault();
        setFormError("");
        setMessage("");
        if (currentDisplayName.trim().length < 1) {
          setFormError(t("Enter the name residents will see."));
          return;
        }
        if (password.length < 8) {
          setFormError(t("Use a password with at least 8 characters."));
          return;
        }
        if (password !== confirmPassword) {
          setFormError(t("The passwords don't match."));
          return;
        }

        setBusy(true);
        const result = await auth.createAccount({
          email,
          password,
          displayName: currentDisplayName,
          language,
        });
        setBusy(false);
        if (result.error) {
          setFormError(result.error.message);
        } else if (result.needsEmailConfirmation) {
          setPassword("");
          setConfirmPassword("");
          setMessage(
            t(
              "Account created. Check your email and verify the address, then sign in with your email and password.",
            ),
          );
        }
      }

      return (
        <AuthPage title={t("Create your account")}>
          <p>
            {t(
              "Use your email and password to sign in on your devices. Your display name is what other residents see.",
            )}
          </p>
          <form className="auth-form" onSubmit={createAccount}>
            <label className="field-label" htmlFor="signup-display-name">
              {t("Display name")}
            </label>
            <input
              id="signup-display-name"
              autoComplete="nickname"
              maxLength={40}
              value={currentDisplayName}
              onChange={(event) => setDisplayName(event.target.value)}
              required
            />
            <EmailField email={email} setEmail={setEmail} id="signup-email" />
            <p className="auth-message">
              {t(
                "Your email stays private and isn’t shown to other residents.",
              )}
            </p>
            <PasswordFields
              password={password}
              setPassword={setPassword}
              confirmPassword={confirmPassword}
              setConfirmPassword={setConfirmPassword}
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
              {busy ? t("Creating account…") : t("Create account")}
            </button>
          </form>
          <AuthLinks
            onPrimary={() => {
              setMode("signin");
              setFormError("");
              setMessage("");
            }}
            primary={t("Already have an account? Sign in")}
            onSecondary={() => {
              setMode("welcome");
              setFormError("");
              setMessage("");
            }}
            secondary={t("Back")}
          />
        </AuthPage>
      );
    }

    if (mode === "signin") {
      async function signIn(event) {
        event.preventDefault();
        setBusy(true);
        setFormError("");
        const { error } = await auth.signInWithPassword(email, password);
        setBusy(false);
        if (error) setFormError(error.message);
      }

      return (
        <AuthPage title={t("Sign in")}>
          <p>
            {t(
              "Sign in with the email and password for your BursiFrei account.",
            )}
          </p>
          <form className="auth-form" onSubmit={signIn}>
            <EmailField email={email} setEmail={setEmail} id="signin-email" />
            <label className="field-label" htmlFor="signin-password">
              {t("Password")}
            </label>
            <PasswordInput
              id="signin-password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            {formError && (
              <p className="form-error" role="alert">
                {formError}
              </p>
            )}
            <button className="dialog-primary" type="submit" disabled={busy}>
              {busy ? t("Signing in…") : t("Sign in")}
            </button>
          </form>
          <AuthLinks
            onPrimary={() => {
              setMode("forgot");
              setFormError("");
              setMessage("");
            }}
            primary={t("Forgot password?")}
            onSecondary={() => {
              setMode("welcome");
              setFormError("");
              setMessage("");
            }}
            secondary={t("Back")}
          />
        </AuthPage>
      );
    }

    if (mode === "forgot") {
      async function sendReset(event) {
        event.preventDefault();
        setBusy(true);
        setFormError("");
        setMessage("");
        const error = await auth.requestPasswordReset(email);
        setBusy(false);
        if (error) {
          setFormError(error.message);
        } else {
          setMessage(
            t(
              "If an account exists for that email, a password-reset link will arrive shortly.",
            ),
          );
        }
      }

      return (
        <AuthPage
          title={t("Reset your password")}
          message={t(
            "Enter your account email and we’ll send a password-reset link.",
          )}
        >
          <form className="auth-form" onSubmit={sendReset}>
            <EmailField email={email} setEmail={setEmail} id="reset-email" />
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
              {busy ? t("Sending…") : t("Send reset link")}
            </button>
          </form>
          <button
            className="text-button"
            onClick={() => {
              setMode("signin");
              setFormError("");
              setMessage("");
            }}
          >
            {t("Back to sign in")}
          </button>
        </AuthPage>
      );
    }

    return (
      <AuthPage title={t("Book & Practice")}>
        <p>
          {t("Create an account or sign in to see the shared room schedule.")}
        </p>
        <button
          className="dialog-primary"
          onClick={() => {
            setMode("signup");
            setFormError("");
          }}
        >
          {t("Create account")}
        </button>
        <button
          className="text-button"
          onClick={() => {
            setMode("signin");
            setFormError("");
          }}
        >
          {t("Already registered? Sign in")}
        </button>
      </AuthPage>
    );
  }

  if (auth.profileLoading) {
    return (
      <AuthPage title={t("Loading your profile")} message={t("Please wait…")} />
    );
  }

  if (auth.profileError) {
    return (
      <AuthPage
        title={t("Couldn't load your profile")}
        message={auth.profileError}
        action={
          <button className="dialog-primary" onClick={auth.retryProfileLoad}>
            {t("Try again")}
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
      const { error } = await auth.saveDisplayName(currentDisplayName);
      setBusy(false);
      if (error) setFormError(error.message);
    }

    return (
      <AuthPage title={t("What should we call you?")}>
        <p>{t("This name appears beside your bookings.")}</p>
        <form className="auth-form" onSubmit={saveName}>
          <label className="field-label" htmlFor="display-name">
            {t("Display name")}
          </label>
          <input
            id="display-name"
            autoComplete="nickname"
            maxLength={40}
            value={currentDisplayName}
            onChange={(event) => setDisplayName(event.target.value)}
            required
          />
          {formError && (
            <p className="form-error" role="alert">
              {formError}
            </p>
          )}
          <button className="dialog-primary" type="submit" disabled={busy}>
            {busy ? t("Saving…") : t("Continue")}
          </button>
        </form>
      </AuthPage>
    );
  }

  return null;
}

function EmailField({ email, setEmail, id }) {
  const { t } = useLanguage();
  return (
    <>
      <label className="field-label" htmlFor={id}>
        {t("Email address")}
      </label>
      <input
        id={id}
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
      />
    </>
  );
}

function PasswordFields({
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
}) {
  const { t } = useLanguage();
  return (
    <>
      <label className="field-label" htmlFor="account-password">
        {t("Password")}
      </label>
      <PasswordInput
        id="account-password"
        autoComplete="new-password"
        minLength={8}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        required
      />
      <label className="field-label" htmlFor="confirm-password">
        {t("Confirm password")}
      </label>
      <PasswordInput
        id="confirm-password"
        autoComplete="new-password"
        minLength={8}
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        required
      />
    </>
  );
}

function AuthLinks({ onPrimary, primary, onSecondary, secondary }) {
  return (
    <div className="auth-links">
      <button className="text-button" onClick={onPrimary}>
        {primary}
      </button>
      <button className="text-button" onClick={onSecondary}>
        {secondary}
      </button>
    </div>
  );
}

function AuthPage({ title, message, action, children, languagePicker = true }) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <main className="auth-page">
      <section className="auth-card">
        {languagePicker && (
          <LanguagePicker
            language={language}
            onChange={setLanguage}
            t={t}
            className="auth-language-picker"
          />
        )}
        <span className="auth-brand-mark">B</span>
        <p className="eyebrow">BursiFrei · {t("Practice rooms")}</p>
        <h1>{title}</h1>
        {message && <p className="auth-message">{message}</p>}
        {children}
        {action}
      </section>
    </main>
  );
}

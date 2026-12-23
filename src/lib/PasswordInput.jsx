import { useState } from "react";
import { useLanguage } from "./useLanguage";

export function PasswordInput({ className = "", ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const { t } = useLanguage();

  return (
    <span className="password-input-wrap">
      <input
        {...inputProps}
        className={className}
        type={visible ? "text" : "password"}
      />
      <button
        className="password-visibility-toggle"
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={t(visible ? "Hide password" : "Show password")}
        aria-pressed={visible}
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {visible ? (
            <>
              <path d="m3 3 18 18" />
              <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
              <path d="M9.9 5.2A11 11 0 0 1 12 5c5.2 0 8.7 4.2 10 7a13 13 0 0 1-3.1 4.3M6.2 6.2A13.2 13.2 0 0 0 2 12c1.3 2.8 4.8 7 10 7 1.4 0 2.7-.3 3.8-.8" />
            </>
          ) : (
            <>
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </>
          )}
        </svg>
      </button>
    </span>
  );
}

export function LanguagePicker({ language, onChange, t, className = "" }) {
  return (
    <label className={`language-picker ${className}`.trim()}>
      <svg
        viewBox="0 0 24 24"
        width="17"
        height="17"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
      </svg>
      <span className="visually-hidden">{t("Language")}</span>
      <select
        aria-label={t("Set language preference")}
        value={language}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="en">ENG</option>
        <option value="de">DEU</option>
      </select>
    </label>
  );
}

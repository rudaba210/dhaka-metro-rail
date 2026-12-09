import type { RiderLanguage } from "@/lib/rider-language";

export default function RiderLanguageSelect({ language, onChange }: {
  language: RiderLanguage;
  onChange: (language: RiderLanguage) => void;
}) {
  return (
    <select aria-label="Language / ভাষা" value={language}
      onChange={event => onChange(event.target.value === "bn" ? "bn" : "en")}
      className="min-h-11 rounded-full border border-input bg-card px-4 text-sm font-medium">
      <option value="en" lang="en">English</option>
      <option value="bn" lang="bn">বাংলা</option>
    </select>
  );
}

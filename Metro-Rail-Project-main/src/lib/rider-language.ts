import { useState } from "react";

export type RiderLanguage = "en" | "bn";

export function useRiderLanguage() {
  const [language, setLanguage] = useState<RiderLanguage>(() =>
    localStorage.getItem("metro-rider-language") === "bn" ? "bn" : "en"
  );
  const selectLanguage = (value: RiderLanguage) => {
    localStorage.setItem("metro-rider-language", value);
    setLanguage(value);
  };
  return { language, selectLanguage };
}

export const reportStatuses = {
  submitted: { en: "Submitted", bn: "জমা হয়েছে" },
  under_review: { en: "Under review", bn: "পর্যালোচনাধীন" },
  possible_match: { en: "Possible match", bn: "সম্ভাব্য মিল" },
  resolved: { en: "Resolved", bn: "সমাধান হয়েছে" },
} as const;

export type ReportStatus = keyof typeof reportStatuses;

export interface LostReport {
  id: number;
  reference: string;
  status: ReportStatus;
  title: string;
  description: string;
  location: string;
  date: string | null;
  contact: string;
  match_station: string | null;
}

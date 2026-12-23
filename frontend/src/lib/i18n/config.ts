export type Lang = "en" | "am";

export const LANG_COOKIE = "lang";

export const LANGUAGES: { value: Lang; label: string }[] = [
  { value: "en", label: "English" },
  { value: "am", label: "አማርኛ" },
];

export const SCHOOL_NAME = "Dalocha Secondary and Preparatory School";
export const SYSTEM_NAME = "Grade 12 Entrance Exam Self-Test System";

export function parseLang(value?: string): Lang {
  return value === "am" ? "am" : "en";
}

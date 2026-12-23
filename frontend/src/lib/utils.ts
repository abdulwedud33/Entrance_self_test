import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Whole-number percentage; 0 when there is nothing to divide by. */
export const percent = (part: number, whole: number): number => (whole ? Math.round((part / whole) * 100) : 0);

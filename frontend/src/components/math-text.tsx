import { Fragment, ReactNode } from "react";
import { imageUrl } from "@/lib/api";
import { cn } from "@/lib/utils";

/** x^2, x^{n+1} and H_2O, a_{n}. A blank such as "She ___ to school" is left alone. */
const NOTATION = /\^\{([^{}]{1,30})\}|\^(-?\d{1,3}|[a-zA-Z])(?![a-zA-Z0-9])|_\{([^{}]{1,30})\}|_(\d{1,3})(?!\d)/g;

/** Question text with superscripts, subscripts and line breaks. */
export function MathText({ text }: { text?: string | null }) {
  if (!text) return null;
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(NOTATION)) {
    const sup = match[1] ?? match[2];
    parts.push(text.slice(last, match.index));
    parts.push(sup !== undefined ? <sup>{sup}</sup> : <sub>{match[3] ?? match[4]}</sub>);
    last = match.index + match[0].length;
  }
  parts.push(text.slice(last));
  return (
    <span className="whitespace-pre-line">
      {parts.map((part, i) => <Fragment key={i}>{part}</Fragment>)}
    </span>
  );
}

export function QuestionImage({ id, alt, className }: { id?: string | null; alt: string; className?: string }) {
  if (!id) return null;
  // eslint-disable-next-line @next/next/no-img-element -- needs the session cookie, so it cannot go through the optimiser
  return <img src={imageUrl(id)} alt={alt} className={cn("max-h-80 max-w-full rounded-xl border bg-white", className)} />;
}

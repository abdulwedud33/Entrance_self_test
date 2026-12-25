"use client";

import { createContext, ReactNode, useCallback, useContext, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/hooks/use-i18n";

interface Question {
  /** Already translated, because it often holds a name. */
  message: string;
  /** English label of the button that goes ahead. */
  action: string;
  danger?: boolean;
}

interface ConfirmContextType {
  confirm: (question: Question) => Promise<boolean>;
  /** Asks for one line of text; null when cancelled. */
  askText: (question: Question & { value: string }) => Promise<string | null>;
}

const ConfirmContext = createContext<ConfirmContextType | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState<(Question & { value?: string }) | null>(null);
  const [text, setText] = useState("");
  const answer = useRef<((value: string | null) => void) | null>(null);

  const ask = useCallback((next: Question & { value?: string }) => {
    answer.current?.(null);
    setQuestion(next);
    setText(next.value ?? "");
    setOpen(true);
    return new Promise<string | null>((resolve) => { answer.current = resolve; });
  }, []);

  const finish = (value: string | null) => {
    setOpen(false);
    answer.current?.(value);
    answer.current = null;
  };

  const value = useMemo<ConfirmContextType>(
    () => ({ confirm: async (q) => (await ask(q)) !== null, askText: ask }),
    [ask]
  );

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <Dialog open={open} onOpenChange={(next) => { if (!next) finish(null); }}>
        <DialogContent aria-describedby={undefined} className="sm:max-w-md">
          <form onSubmit={(e) => { e.preventDefault(); finish(text); }} className="space-y-5">
            <DialogHeader>
              <DialogTitle className="leading-snug">{question?.message}</DialogTitle>
            </DialogHeader>
            {question?.value !== undefined && (
              <Input value={text} onChange={(e) => setText(e.target.value)} aria-label={question.message} required />
            )}
            <div className="flex gap-3">
              <Button type="button" variant="outline" className="h-auto flex-1 whitespace-normal" onClick={() => finish(null)}>{t("Cancel")}</Button>
              <Button type="submit" className={`h-auto flex-1 whitespace-normal ${question?.danger ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}`}>{t(question?.action)}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used within ConfirmProvider");
  return ctx;
}

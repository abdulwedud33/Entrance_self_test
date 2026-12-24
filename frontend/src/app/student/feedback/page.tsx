"use client";

import { useState } from "react";
import { studentApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toaster";
import { MessageSquare, Send, CheckCircle2, Star } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";

const QUICK_PROMPTS = [
  "The exam questions were clear and well-structured.",
  "I need more questions in the question bank.",
  "The timer duration should be adjusted.",
  "The system was easy to use and navigate.",
];

export default function FeedbackPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 5) {
      toast({ title: "Too short", description: "Please write at least 5 characters.", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      await studentApi.submitFeedback(message.trim());
      setSubmitted(true);
      setMessage("");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Submission failed";
      toast({ title: "Error", description: msg, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  // Success state
  if (submitted) {
    return (
      <div className="max-w-lg mx-auto pt-10">
        <Card className="border-0 shadow-md">
          <CardContent className="p-6 md:p-10 text-center">
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/50 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-xl font-bold">{t("Thank You!")}</h2>
            <p className="text-muted-foreground text-sm mt-2">
              {t("Your feedback has been submitted successfully. The administration will review it shortly.")}
            </p>
            <Button
              className="mt-6"
              variant="outline"
              onClick={() => setSubmitted(false)}
            >
              {t("Submit Another Response")}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-lg space-y-5 md:space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <MessageSquare className="w-6 h-6" /> {t("Submit Feedback")}
        </h1>
        <p className="text-muted-foreground text-sm">
          {t("Share your experience or suggestions with the administration.")}
        </p>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader className="p-4 pb-3 md:p-6 md:pb-3">
          <CardTitle className="text-base">{t("Your Feedback")}</CardTitle>
          <CardDescription>{t("All feedback is reviewed by the administration team.")}</CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Quick prompts */}
            <div>
              <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                <Star className="w-3 h-3" /> {t("Quick suggestions (click to use)")}
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setMessage(t(prompt))}
                    className="tap text-left text-xs px-3.5 py-1.5 rounded-full border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
                  >
                    {t(prompt)}
                  </button>
                ))}
              </div>
            </div>

            {/* Textarea */}
            <div>
              <textarea
                className="w-full border rounded-xl px-4 py-3 text-sm bg-background resize-none focus:outline-none focus:ring-2 focus:ring-ring min-h-[140px]"
                placeholder={t("Write your feedback here… Be specific so we can improve.")}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                minLength={5}
                maxLength={1000}
              />
              <span className="block text-right text-xs text-muted-foreground">
                {message.length}/1000
              </span>
            </div>

            <Button
              type="submit"
              disabled={submitting || message.trim().length < 5}
              className="w-full gap-2"
            >
              <Send className="w-4 h-4" />
              {submitting ? t("Submitting…") : t("Submit Feedback")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Info card */}
      <Card className="border-0 shadow-none bg-secondary/50">
        <CardContent className="p-4">
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold">{t("Privacy Note:")}</span> {t("Your feedback is associated with your student account and visible to administrators only. It helps us improve the examination system for all students.")}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

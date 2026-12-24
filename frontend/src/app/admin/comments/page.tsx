"use client";

import { useEffect, useState } from "react";
import { adminApi, Comment } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/toaster";
import { MessageSquare, Trash2 } from "lucide-react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/hooks/use-confirm";
import { useI18n } from "@/hooks/use-i18n";
dayjs.extend(relativeTime);

export default function CommentsPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const { confirm } = useConfirm();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.comments().then(setComments).catch(() =>
      toast({ title: "Error", description: "Failed to load feedback", variant: "destructive" })
    ).finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string) => {
    if (!(await confirm({ message: t("Delete this feedback?"), action: "Delete", danger: true }))) return;
    try {
      await adminApi.deleteComment(id);
      setComments((prev) => prev.filter((c) => c.id !== id));
      toast({ title: "Deleted", description: "Feedback removed" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-5 md:space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <MessageSquare className="w-6 h-6" /> {t("Student Feedback")}
        </h1>
        <p className="text-muted-foreground text-sm mt-2">{comments.length} {t("feedback submissions")}</p>
      </div>

      {loading ? (
        <div className="p-8 text-center text-muted-foreground">{t("Loading…")}</div>
      ) : comments.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-12 text-center">
            <MessageSquare className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-40" />
            <p className="text-muted-foreground">{t("No feedback submitted yet")}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => (
            <Card key={c.id} className="border-0 shadow-sm">
              <CardContent className="p-4 md:p-5 flex gap-3 md:gap-4">
                <div className="max-sm:hidden w-10 h-10 rounded-full bg-violet-100 dark:bg-violet-900/50 flex items-center justify-center text-violet-700 dark:text-violet-400 font-bold flex-shrink-0">
                  {c.student?.fullName?.[0] ?? "?"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-sm">{c.student?.fullName}</p>
                    <span className="text-xs text-muted-foreground px-1.5 py-0.5 bg-secondary rounded">
                      {t("Gender:")} {t(c.student?.gender)}
                    </span>
                    <span className="text-xs text-muted-foreground ml-auto">{dayjs(c.createdAt).fromNow()}</span>
                  </div>
                  <p className="text-sm mt-2 text-foreground/80 leading-relaxed">{c.message}</p>
                </div>
                <Button variant="ghost" size="icon" aria-label={t("Delete")} title={t("Delete")} onClick={() => handleDelete(c.id)} className="-mr-2 -mt-2 shrink-0 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-700 dark:hover:text-red-400">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

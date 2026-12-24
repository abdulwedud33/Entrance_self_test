"use client";

import { useEffect, useState } from "react";
import { adminApi, Subject, Stream, SubjectType } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { Bookmark, Pencil, Plus, Trash2, FlaskConical, Globe } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { SearchInput } from "@/components/filter-bar";
import { useConfirm } from "@/hooks/use-confirm";
import { useI18n } from "@/hooks/use-i18n";

export default function SubjectsPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const { confirm, askText } = useConfirm();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<{ name: string; type: SubjectType; stream?: Stream }>({
    name: "",
    type: "STREAM_SPECIFIC",
    stream: "NATURAL_SCIENCE",
  });

  const fetchSubjects = async () => {
    try {
      const data = await adminApi.subjects();
      setSubjects(data);
    } catch {
      toast({ title: "Error", description: "Failed to load subjects", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSubjects(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload =
        form.type === "SHARED"
          ? { name: form.name, type: form.type }
          : { name: form.name, type: form.type, stream: form.stream };

      await adminApi.createSubject(payload);
      toast({ title: "Success", description: "Subject created successfully" });
      setOpen(false);
      setForm({ name: "", type: "STREAM_SPECIFIC", stream: "NATURAL_SCIENCE" });
      fetchSubjects();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRename = async (subject: Subject) => {
    const name = (await askText({ message: t("New name for the subject"), action: "Rename", value: subject.name }))?.trim();
    if (!name || name === subject.name) return;
    try {
      await adminApi.renameSubject(subject.id, name);
      toast({ title: "Success", description: "Subject renamed" });
      await fetchSubjects();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!(await confirm({ message: t("Delete subject \"{name}\"?", { name }), action: "Delete", danger: true }))) return;
    try {
      await adminApi.deleteSubject(id);
      toast({ title: "Deleted", description: "Subject removed successfully" });
      setSubjects((prev) => prev.filter((s) => s.id !== id));
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const filtered = subjects.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.stream ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (s.type === "SHARED" ? "shared" : "stream specific").includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5 md:space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold flex items-center gap-2 tracking-tight">
            <Bookmark className="w-6 h-6 md:w-8 md:h-8 shrink-0 text-primary" /> {t("Subjects")}
          </h1>
          <p className="text-muted-foreground text-sm mt-2">{t("Manage curriculum subjects for each stream")}</p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 px-6 rounded-xl max-sm:w-full">
              <Plus className="w-4 h-4" /> {t("Add Subject")}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl md:text-2xl font-bold">{t("New Subject")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-5 mt-4">
              <div className="space-y-2">
                <Label className="font-bold">{t("Subject Name")}</Label>
                <Input 
                  value={form.name} 
                  onChange={(e) => setForm({ ...form, name: e.target.value })} 
                  placeholder={t("e.g. Mathematics")} 
                  required 
                  className="rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-bold">{t("Subject Type")}</Label>
                <Select
                  value={form.type}
                  onValueChange={(v: SubjectType) =>
                    setForm((prev) => ({
                      ...prev,
                      type: v,
                      stream: v === "SHARED" ? undefined : prev.stream ?? "NATURAL_SCIENCE",
                    }))
                  }
                >
                  <SelectTrigger className="rounded-xl">
                    <SelectValue placeholder={t("Select subject type")} />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-zinc-950 border">
                    <SelectItem value="STREAM_SPECIFIC">{t("Stream Specific")}</SelectItem>
                    <SelectItem value="SHARED">{t("Shared")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {form.type === "STREAM_SPECIFIC" && (
                <div className="space-y-2">
                  <Label className="font-bold">{t("Stream")}</Label>
                  <Select
                    value={form.stream}
                    onValueChange={(v: Stream) => setForm({ ...form, stream: v })}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder={t("Select stream")} />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-zinc-950 border">
                      <SelectItem value="NATURAL_SCIENCE">{t("Natural Science")}</SelectItem>
                      <SelectItem value="SOCIAL_SCIENCE">{t("Social Science")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="flex gap-2 pt-4">
                <Button type="button" variant="ghost" className="flex-1 rounded-xl" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
                <Button type="submit" className="flex-1 rounded-xl" disabled={submitting}>
                  {submitting ? t("Saving…") : t("Create Subject")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <SearchInput value={search} onChange={setSearch} placeholder="Filter by name or stream…" className="md:max-w-sm" />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 md:gap-6">
        {loading ? (
          Array(6).fill(0).map((_, i) => (
            <div key={i} className="h-20 md:h-32 bg-muted/50 animate-pulse rounded-2xl" />
          ))
        ) : filtered.length === 0 ? (
          <div className="col-span-full py-20 text-center">
            <Bookmark className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground font-medium">{t("No subjects found")}</p>
          </div>
        ) : (
          filtered.map((s) => (
            <Card key={s.id} className="border-0 shadow-sm hover:shadow-md transition-all duration-300 group overflow-hidden rounded-2xl">
              <CardContent className="p-3 pl-4 md:p-6">
                <div className="flex justify-between items-center md:items-start">
                  <div className="space-y-3">
                    <div className="max-md:hidden p-3 rounded-xl bg-primary/5 text-primary w-fit group-hover:scale-110 transition-transform duration-300">
                      <Bookmark className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base md:text-xl font-bold tracking-tight">{t(s.name)}</h3>
                      <div className="mt-1 md:mt-2 w-fit">
                        {s.type === "SHARED" ? (
                          <Badge variant="secondary" className="bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border-amber-100 dark:border-amber-800 flex gap-1 items-center px-3">
                            {t("Shared")}
                          </Badge>
                        ) : s.stream === "NATURAL_SCIENCE" ? (
                          <Badge variant="secondary" className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-100 dark:border-emerald-800 flex gap-1 items-center px-3">
                            <FlaskConical className="w-3 h-3" /> {t("Natural Science")}
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 border-blue-100 dark:border-blue-800 flex gap-1 items-center px-3">
                            <Globe className="w-3 h-3" /> {t("Social Science")}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0">
                    <Button variant="ghost" size="icon" title={t("Rename")} aria-label={t("Rename")} onClick={() => void handleRename(s)}><Pencil className="w-4 h-4" /></Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title={t("Delete")}
                      aria-label={t("Delete")}
                      className="text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                      onClick={() => handleDelete(s.id, s.name)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { adminApi, Subject, Stream, SubjectType } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table } from "@/components/analysis";
import { SearchInput } from "@/components/filter-bar";
import { useConfirm } from "@/hooks/use-confirm";
import { useI18n } from "@/hooks/use-i18n";
import { SubjectRowBones } from "@/components/skeletons";
import { useLoadFailed } from "@/components/load-failed";

export default function SubjectsPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const { confirm, askText } = useConfirm();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const loadFailed = useLoadFailed(!loading);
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
    } catch (err: any) {
      loadFailed(err);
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
          <h1 className="text-2xl font-bold">{t("Subjects")}</h1>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 px-6 rounded-lg max-sm:w-full">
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
                  className="rounded-lg"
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
                  <SelectTrigger className="rounded-lg">
                    <SelectValue placeholder={t("Select subject type")} />
                  </SelectTrigger>
                  <SelectContent>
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
                    <SelectTrigger className="rounded-lg">
                      <SelectValue placeholder={t("Select stream")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NATURAL_SCIENCE">{t("Natural Science")}</SelectItem>
                      <SelectItem value="SOCIAL_SCIENCE">{t("Social Science")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="flex gap-2 pt-4">
                <Button type="button" variant="ghost" className="flex-1 rounded-lg" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
                <Button type="submit" className="flex-1 rounded-lg" disabled={submitting}>
                  {submitting ? t("Saving…") : t("Create Subject")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <SearchInput value={search} onChange={setSearch} placeholder="Filter by name or stream…" className="md:max-w-sm" />

      <Card>
        <CardContent className="p-4 md:p-6">
          {loading ? <SubjectRowBones />
          : filtered.length === 0 ? <p className="py-12 text-center text-muted-foreground">{t("No subjects found")}</p> : (
            <Table head={["Subject", "Stream", "Actions"]}>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td className="font-semibold">{t(s.name)}</td>
                  <td>{t(s.type === "SHARED" ? "Shared" : s.stream === "NATURAL_SCIENCE" ? "Natural Science" : "Social Science")}</td>
                  <td>
                    <div className="flex">
                      <Button variant="ghost" size="icon" title={t("Rename")} aria-label={t("Rename")} onClick={() => void handleRename(s)}><Pencil className="w-4 h-4" /></Button>
                      <Button
                        variant="ghost" size="icon" title={t("Delete")} aria-label={t("Delete")}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => handleDelete(s.id, s.name)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

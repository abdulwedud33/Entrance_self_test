"use client";

import { useEffect, useMemo, useState } from "react";
import { adminApi, Instructor, Subject, Stream, CreateInstructorData } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { UserCheck, UserPlus, Trash2, FlaskConical, Globe, BookOpen, Pencil } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SearchInput } from "@/components/filter-bar";
import { AccountActions, AccountStatus } from "@/components/account-actions";
import { useSubjectLabel } from "@/components/question-form";
import { useConfirm } from "@/hooks/use-confirm";
import { useI18n } from "@/hooks/use-i18n";

const STREAMS: { value: Stream; label: string; description: string; tone: string }[] = [
  {
    value: "NATURAL_SCIENCE",
    label: "Natural Science",
    description: "Instructors assigned to natural science subjects",
    tone: "from-emerald-500 to-teal-600",
  },
  {
    value: "SOCIAL_SCIENCE",
    label: "Social Science",
    description: "Instructors assigned to social science subjects",
    tone: "from-blue-500 to-cyan-600",
  },
];

const blankForm = (stream: Stream): CreateInstructorData => ({
  username: "", password: "", fullName: "", stream, subjectId: "", extraSubjectIds: [],
});
const nameOf = (instructor: Instructor) => instructor.user?.fullName ?? instructor.user?.username ?? "";

export default function InstructorsPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const { confirm } = useConfirm();
  const [instructorsByStream, setInstructorsByStream] = useState<Record<Stream, Instructor[]>>({
    NATURAL_SCIENCE: [],
    SOCIAL_SCIENCE: [],
  });
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeStream, setActiveStream] = useState<Stream>("NATURAL_SCIENCE");
  const [form, setForm] = useState<CreateInstructorData>(blankForm("NATURAL_SCIENCE"));
  const [editing, setEditing] = useState<Instructor | null>(null);
  const subjectLabel = useSubjectLabel();

  const fetchData = async () => {
    try {
      const [natural, social, loadedSubjects] = await Promise.all([
        adminApi.instructors({ stream: "NATURAL_SCIENCE" }),
        adminApi.instructors({ stream: "SOCIAL_SCIENCE" }),
        adminApi.subjects(),
      ]);
      setInstructorsByStream({
        NATURAL_SCIENCE: natural,
        SOCIAL_SCIENCE: social,
      });
      setSubjects(loadedSubjects);
    } catch {
      toast({ title: "Error", description: "Failed to load data", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const filteredSubjects = subjects.filter(
    (subject) => subject.type === "SHARED" || subject.stream === form.stream
  );

  const tabCounts = useMemo(
    () => ({
      NATURAL_SCIENCE: instructorsByStream.NATURAL_SCIENCE.length,
      SOCIAL_SCIENCE: instructorsByStream.SOCIAL_SCIENCE.length,
    }),
    [instructorsByStream]
  );

  const filteredInstructors = (stream: Stream) =>
    instructorsByStream[stream].filter((instructor) =>
      instructor.user?.username.toLowerCase().includes(search.toLowerCase()) ||
      nameOf(instructor).toLowerCase().includes(search.toLowerCase()) ||
      instructor.subjects.some((s) => s.name.toLowerCase().includes(search.toLowerCase())) ||
      (instructor.subject.stream ?? "shared").toLowerCase().includes(search.toLowerCase())
    );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (!form.subjectId) throw new Error("Please select a subject");
      const { password, ...fields } = form;
      if (editing) await adminApi.updateInstructor(editing.id, fields);
      else await adminApi.createInstructor(form);
      toast({ title: "Success", description: editing ? "Instructor updated successfully" : "Instructor created successfully" });
      setOpen(false);
      await fetchData();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!(await confirm({ message: t("Delete instructor \"{name}\"?", { name }), action: "Delete", danger: true }))) return;
    try {
      await adminApi.deleteInstructor(id);
      toast({ title: "Deleted", description: "Instructor removed successfully" });
      await fetchData();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const openAddDialog = () => {
    setEditing(null);
    setForm(blankForm(activeStream));
    setOpen(true);
  };

  const openEditDialog = (instructor: Instructor) => {
    setEditing(instructor);
    setForm({
      username: instructor.user?.username ?? "", password: "", fullName: instructor.user?.fullName ?? "",
      stream: instructor.stream, subjectId: instructor.subjectId,
      extraSubjectIds: instructor.subjects.map((s) => s.id).filter((id) => id !== instructor.subjectId),
    });
    setOpen(true);
  };

  const renderInstructorCards = (stream: Stream) => {
    const visibleInstructors = filteredInstructors(stream);

    return visibleInstructors.length === 0 ? (
      <div className="py-20 text-center">
        <UserCheck className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
        <p className="text-muted-foreground font-medium">{t("No instructors found in this stream")}</p>
      </div>
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 md:gap-6">
        {visibleInstructors.map((instructor) => (
          <Card key={instructor.id} className="border-0 shadow-sm hover:shadow-md transition-shadow overflow-hidden rounded-2xl md:rounded-3xl bg-white dark:bg-card">
            <CardContent className="p-4 md:p-8">
              <div className="flex justify-between items-start max-md:flex-col max-md:items-stretch max-md:gap-2">
                <div className="flex-1 max-md:flex max-md:gap-3 md:space-y-4">
                  <div className={`w-10 h-10 md:w-14 md:h-14 shrink-0 rounded-xl md:rounded-2xl flex items-center justify-center text-white font-extrabold text-lg md:text-xl ${
                    instructor.stream === "NATURAL_SCIENCE" ? "bg-emerald-700 text-white" : "bg-blue-600 text-white"
                  }`}>
                    {nameOf(instructor)[0]?.toUpperCase() || "I"}
                  </div>
                  <div>
                    <h3 className="text-lg md:text-xl font-bold tracking-tight text-slate-800 dark:text-foreground">{nameOf(instructor)}</h3>
                    <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">@{instructor.user?.username} <AccountStatus account={instructor.user} /></p>
                    <div className="flex flex-wrap md:flex-col gap-2 mt-2">
                      {instructor.subjects.map((s) => (
                        <div key={s.id} className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-muted w-fit px-3 py-1 rounded-full">
                          <BookOpen className="w-3 h-3" /> {t(s.name)}
                        </div>
                      ))}
                      {instructor.stream === "NATURAL_SCIENCE" ? (
                        <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 w-fit px-3 py-1 rounded-full">
                          <FlaskConical className="w-3 h-3" /> {t("Natural Science")}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-xs font-bold text-blue-800 dark:text-blue-200 bg-blue-50 dark:bg-blue-950/40 w-fit px-3 py-1 rounded-full">
                          <Globe className="w-3 h-3" /> {t("Social Science")}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex md:flex-col max-md:justify-end max-md:gap-1 max-md:border-t max-md:pt-2">
                  <Button variant="ghost" size="icon" title={t("Edit")} aria-label={t("Edit")} onClick={() => openEditDialog(instructor)}><Pencil className="w-4 h-4" /></Button>
                  <AccountActions account={instructor.user} name={nameOf(instructor)} onChanged={fetchData} />
                  <Button
                    variant="ghost"
                    size="icon"
                    title={t("Delete")}
                    aria-label={t("Delete")}
                    className="text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                    onClick={() => handleDelete(instructor.id, nameOf(instructor))}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-5 md:space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold flex items-center gap-2 tracking-tight">
            <UserCheck className="w-6 h-6 md:w-8 md:h-8 shrink-0 text-primary" /> {t("Instructors")}
          </h1>
          <p className="text-muted-foreground text-sm mt-2">
            {tabCounts.NATURAL_SCIENCE + tabCounts.SOCIAL_SCIENCE} {t("instructors across both streams")}
          </p>
        </div>

        <Button className="gap-2 px-6 rounded-xl max-sm:w-full" onClick={openAddDialog}>
          <UserPlus className="w-4 h-4" /> {t("Add Instructor")}
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl md:text-2xl font-bold">{t(editing ? "Edit instructor" : "New Instructor")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-5 mt-4">
              <div className="space-y-2">
                <Label className="font-bold">{t("Display Name / Full Name")}</Label>
                <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="John Instructor" required className="rounded-xl" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-bold">{t("Stream")}</Label>
                  <Select
                    value={form.stream}
                    onValueChange={(v: Stream) => setForm({ ...form, stream: v, subjectId: "" })}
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
                <div className="space-y-2">
                  <Label className="font-bold">{t("Subject")}</Label>
                  <Select
                    value={form.subjectId}
                    onValueChange={(v) => setForm({ ...form, subjectId: v, extraSubjectIds: form.extraSubjectIds.filter((id) => id !== v) })}
                    disabled={filteredSubjects.length === 0}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder={t("Select subject")} />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-zinc-950 border">
                      {filteredSubjects.map((subject) => (
                        <SelectItem key={subject.id} value={subject.id}>{t(subject.name)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <fieldset className="space-y-2">
                <legend className="text-sm font-bold">{t("Other subjects (optional)")}</legend>
                <div className="grid max-h-56 md:max-h-40 gap-1 overflow-y-auto rounded-xl border p-3 sm:grid-cols-2">
                  {subjects.filter((s) => s.id !== form.subjectId).map((s) => (
                    <label key={s.id} className="tap flex items-center gap-2.5 text-sm">
                      <input
                        type="checkbox" className="h-5 w-5 shrink-0 accent-emerald-600" checked={form.extraSubjectIds.includes(s.id)}
                        onChange={(e) => setForm({ ...form, extraSubjectIds: e.target.checked ? [...form.extraSubjectIds, s.id] : form.extraSubjectIds.filter((id) => id !== s.id) })}
                      />
                      {subjectLabel(s)}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-bold">{t("Username")}</Label>
                  <Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="instructor.name" required className="rounded-xl" />
                </div>
                {!editing && <div className="space-y-2">
                  <Label className="font-bold">{t("Password")}</Label>
                  <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={t("Min 6 chars")} required minLength={6} className="rounded-xl" />
                </div>}
              </div>

              <div className="flex gap-2 pt-4">
                <Button type="button" variant="ghost" className="flex-1 rounded-xl" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
                <Button type="submit" className="flex-1 rounded-xl shadow-md" disabled={submitting}>
                  {t(submitting ? "Saving…" : editing ? "Save Changes" : "Add Instructor")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <SearchInput value={search} onChange={setSearch} placeholder="Search name or subject…" className="md:max-w-sm" />

      <Tabs value={activeStream} onValueChange={(value) => setActiveStream(value as Stream)} className="space-y-5">
        <TabsList className="w-full justify-start bg-slate-100/80 dark:bg-muted p-1 rounded-2xl">
          {STREAMS.map((stream) => (
            <TabsTrigger key={stream.value} value={stream.value} className="gap-2 rounded-xl px-2 md:px-4 py-2 max-md:flex-1 leading-tight">
              {t(stream.label)} ({tabCounts[stream.value]})
            </TabsTrigger>
          ))}
        </TabsList>

        {STREAMS.map((stream) => (
          <TabsContent key={stream.value} value={stream.value} className="space-y-4">
            <Card className="max-md:hidden border-0 shadow-sm rounded-[1.75rem] overflow-hidden bg-white dark:bg-card">
              <div className={`h-2 bg-gradient-to-r ${stream.tone}`} />
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-foreground flex items-center gap-2">
                      {stream.value === "NATURAL_SCIENCE" ? <FlaskConical className="w-5 h-5 text-emerald-500" /> : <Globe className="w-5 h-5 text-blue-500" />}
                      {t(stream.label)} {t("Instructors")}
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      {t(stream.description)}
                    </p>
                  </div>
                  <Badge variant="secondary" className="rounded-md px-3 py-1.5 text-xs font-bold">
                    {tabCounts[stream.value]} {t("instructors")}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="h-40 bg-muted/50 animate-pulse rounded-3xl" />
                ))}
              </div>
            ) : (
              renderInstructorCards(stream.value)
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

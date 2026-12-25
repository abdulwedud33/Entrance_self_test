"use client";

import { useEffect, useMemo, useState } from "react";
import { adminApi, Instructor, Subject, Stream, CreateInstructorData } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { UserPlus, Trash2, Pencil } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table } from "@/components/analysis";
import { SearchInput } from "@/components/filter-bar";
import { AccountActions, AccountStatus } from "@/components/account-actions";
import { useSubjectLabel } from "@/components/question-form";
import { useConfirm } from "@/hooks/use-confirm";
import { useI18n } from "@/hooks/use-i18n";
import { Bone, InstructorBones } from "@/components/skeletons";
import { useLoadFailed } from "@/components/load-failed";

const STREAMS: { value: Stream; label: string }[] = [
  { value: "NATURAL_SCIENCE", label: "Natural Science" },
  { value: "SOCIAL_SCIENCE", label: "Social Science" },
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
  const loadFailed = useLoadFailed(!loading);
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
    } catch (err: any) {
      loadFailed(err);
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
        <p className="text-muted-foreground font-medium">{t("No instructors found in this stream")}</p>
      </div>
    ) : (
      <Card>
        <CardContent className="p-4 md:p-6">
          <Table head={["Full Name", "Subjects", "Status", "Actions"]}>
            {visibleInstructors.map((instructor) => (
              <tr key={instructor.id}>
                <td>
                  <p className="font-semibold">{nameOf(instructor)}</p>
                  <p className="text-xs text-muted-foreground">@{instructor.user?.username}</p>
                </td>
                <td>{instructor.subjects.map((s) => t(s.name)).join(", ")}</td>
                <td><AccountStatus account={instructor.user} /></td>
                <td className="max-md:col-span-2">
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" title={t("Edit")} aria-label={t("Edit")} onClick={() => openEditDialog(instructor)}><Pencil className="w-4 h-4" /></Button>
                    <AccountActions account={instructor.user} name={nameOf(instructor)} onChanged={fetchData} />
                    <Button
                      variant="ghost" size="icon" title={t("Delete")} aria-label={t("Delete")}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => handleDelete(instructor.id, nameOf(instructor))}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-5 md:space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t("Instructors")}</h1>
          <p className="text-muted-foreground text-sm mt-2">
            {loading ? <Bone className="w-44" /> : <>{tabCounts.NATURAL_SCIENCE + tabCounts.SOCIAL_SCIENCE} {t("instructors across both streams")}</>}
          </p>
        </div>

        <Button className="gap-2 px-6 rounded-lg max-sm:w-full" onClick={openAddDialog}>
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
                <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="John Instructor" required className="rounded-lg" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-bold">{t("Stream")}</Label>
                  <Select
                    value={form.stream}
                    onValueChange={(v: Stream) => setForm({ ...form, stream: v, subjectId: "" })}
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
                <div className="space-y-2">
                  <Label className="font-bold">{t("Subject")}</Label>
                  <Select
                    value={form.subjectId}
                    onValueChange={(v) => setForm({ ...form, subjectId: v, extraSubjectIds: form.extraSubjectIds.filter((id) => id !== v) })}
                    disabled={filteredSubjects.length === 0}
                  >
                    <SelectTrigger className="rounded-lg">
                      <SelectValue placeholder={t("Select subject")} />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredSubjects.map((subject) => (
                        <SelectItem key={subject.id} value={subject.id}>{t(subject.name)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <fieldset className="space-y-2">
                <legend className="text-sm font-bold">{t("Other subjects (optional)")}</legend>
                <div className="grid max-h-56 md:max-h-40 gap-1 overflow-y-auto rounded-lg border p-3 sm:grid-cols-2">
                  {subjects.filter((s) => s.id !== form.subjectId).map((s) => (
                    <label key={s.id} className="tap flex items-center gap-2.5 text-sm">
                      <input
                        type="checkbox" className="h-5 w-5 shrink-0 accent-primary" checked={form.extraSubjectIds.includes(s.id)}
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
                  <Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="instructor.name" required className="rounded-lg" />
                </div>
                {!editing && <div className="space-y-2">
                  <Label className="font-bold">{t("Password")}</Label>
                  <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={t("Min 6 chars")} required minLength={6} className="rounded-lg" />
                </div>}
              </div>

              <div className="flex gap-2 pt-4">
                <Button type="button" variant="ghost" className="flex-1 rounded-lg" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
                <Button type="submit" className="flex-1 rounded-lg" disabled={submitting}>
                  {t(submitting ? "Saving…" : editing ? "Save Changes" : "Add Instructor")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <SearchInput value={search} onChange={setSearch} placeholder="Search name or subject…" className="md:max-w-sm" />

      <Tabs value={activeStream} onValueChange={(value) => setActiveStream(value as Stream)} className="space-y-5">
        <TabsList className="max-md:w-full">
          {STREAMS.map((stream) => (
            <TabsTrigger key={stream.value} value={stream.value} className="px-2 md:px-4 max-md:flex-1 leading-tight">
              {t(stream.label)} <span className={loading ? "opacity-0" : undefined}>({tabCounts[stream.value]})</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {STREAMS.map((stream) => (
          <TabsContent key={stream.value} value={stream.value} className="space-y-4">
            {loading ? (
              <InstructorBones />
            ) : (
              renderInstructorCards(stream.value)
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

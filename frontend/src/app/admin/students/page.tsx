"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { adminApi, Student, CreateStudentData, Stream, Gender } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { UserPlus, Trash2, Eye, Pencil } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table } from "@/components/analysis";
import { SearchInput } from "@/components/filter-bar";
import { AccountActions, AccountStatus } from "@/components/account-actions";
import { ImportDialog } from "@/components/import-dialog";
import { useConfirm } from "@/hooks/use-confirm";
import { useI18n } from "@/hooks/use-i18n";
import { Bone, StudentRowBones } from "@/components/skeletons";
import { useLoadFailed } from "@/components/load-failed";

const STREAMS: { value: Stream; label: string }[] = [
  { value: "NATURAL_SCIENCE", label: "Natural Science" },
  { value: "SOCIAL_SCIENCE", label: "Social Science" },
];

const firstLetter = (student: Student) => student.fullName.trim().charAt(0).toUpperCase();

const blankForm = (stream: Stream): CreateStudentData => ({
  username: "", password: "", fullName: "", studentId: "", gender: null, stream, classSection: "",
});

const TEMPLATE = `full_name,username,password,student_id,gender,stream,class_section
Abebe Kebede,abebe.kebede,change-me-1,DSS/001/18,male,natural,12A
`;

export default function StudentsPage() {
  const { t } = useI18n();
  const { toast } = useToast();
  const { confirm } = useConfirm();
  const [studentsByStream, setStudentsByStream] = useState<Record<Stream, Student[]>>({
    NATURAL_SCIENCE: [],
    SOCIAL_SCIENCE: [],
  });
  const [loading, setLoading] = useState(true);
  const loadFailed = useLoadFailed(!loading);
  const [search, setSearch] = useState("");
  const [letter, setLetter] = useState("");
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeStream, setActiveStream] = useState<Stream>("NATURAL_SCIENCE");
  const [form, setForm] = useState<CreateStudentData>(blankForm("NATURAL_SCIENCE"));
  const [editing, setEditing] = useState<Student | null>(null);

  const fetchData = async () => {
    try {
      const [natural, social] = await Promise.all([
        adminApi.students({ stream: "NATURAL_SCIENCE" }),
        adminApi.students({ stream: "SOCIAL_SCIENCE" }),
      ]);
      setStudentsByStream({
        NATURAL_SCIENCE: natural,
        SOCIAL_SCIENCE: social,
      });
    } catch (err: any) {
      loadFailed(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const normalizedFullName = form.fullName.replace(/\s+/g, " ").trim();
      if (normalizedFullName.split(" ").length < 2) {
        throw new Error("Enter at least name and father name");
      }

      const { password, ...fields } = { ...form, fullName: normalizedFullName };
      if (editing) await adminApi.updateStudent(editing.id, fields);
      else await adminApi.createStudent({ ...fields, password });
      toast({ title: "Success", description: editing ? "Student updated successfully" : "Student created successfully" });
      setOpen(false);
      await fetchData();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!(await confirm({ message: t("Delete student \"{name}\"? This action cannot be undone.", { name }), action: "Delete", danger: true }))) return;
    try {
      await adminApi.deleteStudent(id);
      toast({ title: "Deleted", description: "Student removed successfully" });
      await fetchData();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const tabCounts = useMemo(
    () => ({
      NATURAL_SCIENCE: studentsByStream.NATURAL_SCIENCE.length,
      SOCIAL_SCIENCE: studentsByStream.SOCIAL_SCIENCE.length,
    }),
    [studentsByStream]
  );

  const letters = [...new Set(studentsByStream[activeStream].map(firstLetter))].sort();

  const filteredStudents = (stream: Stream) =>
    studentsByStream[stream].filter((student) =>
      student.fullName.toLowerCase().includes(search.toLowerCase()) ||
      student.studentId.toLowerCase().includes(search.toLowerCase()) ||
      student.classSection?.toLowerCase().includes(search.toLowerCase()) ||
      student.user?.username.toLowerCase().includes(search.toLowerCase())
    )
      .filter((student) => !letter || firstLetter(student) === letter)
      .sort((a, b) => a.fullName.trim().localeCompare(b.fullName.trim()));

  const openAddDialog = () => {
    setEditing(null);
    setForm(blankForm(activeStream));
    setOpen(true);
  };

  const openEditDialog = (student: Student) => {
    setEditing(student);
    setForm({
      username: student.user?.username ?? "", password: "", fullName: student.fullName, studentId: student.studentId,
      gender: student.gender, stream: student.stream, classSection: student.classSection ?? "",
    });
    setOpen(true);
  };

  const renderStudentsTable = (stream: Stream) => {
    const visibleStudents = filteredStudents(stream);

    return visibleStudents.length === 0 ? (
      <div className="py-12 md:p-20 text-center">
        <p className="text-muted-foreground font-medium">{t(search || letter ? "No students found." : "No students found in this stream.")}</p>
      </div>
    ) : (
      <Table head={["Full Name", "Student ID", "Gender", "Section", "Status", "Actions"]}>
        {visibleStudents.map((student) => (
          <tr key={student.id}>
            <td>
              <p className="font-semibold">{student.fullName}</p>
              <p className="text-xs text-muted-foreground">@{student.user?.username}</p>
            </td>
            <td className="tabular-nums text-xs">{student.studentId}</td>
            <td>{t(student.gender) || "—"}</td>
            <td>{student.classSection ?? "—"}</td>
            <td><AccountStatus account={student.user} /></td>
            <td className="max-md:col-span-2">
              <div className="flex max-md:flex-wrap items-center gap-1">
                <Link href={`/admin/students/${student.id}`} className="max-md:mr-auto">
                  <Button variant="outline" size="sm" className="rounded-full px-4 text-xs">
                    <Eye className="w-3.5 h-3.5 mr-1" /> {t("View")}
                  </Button>
                </Link>
                <Button variant="ghost" size="icon" title={t("Edit")} aria-label={t("Edit")} onClick={() => openEditDialog(student)}><Pencil className="w-4 h-4" /></Button>
                <AccountActions account={student.user} name={student.fullName} onChanged={fetchData} />
                <Button
                  variant="ghost"
                  size="icon"
                  title={t("Delete")}
                  aria-label={t("Delete")}
                  onClick={() => handleDelete(student.id, student.fullName)}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    );
  };

  return (
    <div className="space-y-5 md:space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t("Students")}</h1>
          <p className="text-muted-foreground text-sm mt-2">
            {loading ? <Bone className="w-44" /> : <>{tabCounts.NATURAL_SCIENCE + tabCounts.SOCIAL_SCIENCE} {t("registered students across all streams")}</>}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 max-sm:w-full [&>button]:max-sm:flex-1">
          <ImportDialog
            title="Import students from CSV"
            template={TEMPLATE}
            templateName="students-example.csv"
            hint="The gender and class_section can be left empty. Use male or female, and natural or social. At most 300 students at a time."
            onImport={adminApi.importStudents}
            onDone={fetchData}
          />
          <Button className="gap-2 px-4 md:px-6 rounded-lg" onClick={openAddDialog}>
            <UserPlus className="w-4 h-4" /> {t("Add Student")}
          </Button>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-xl">
            <DialogHeader>
              <DialogTitle className="text-xl md:text-2xl font-bold">{t(editing ? "Edit student" : "Add New Student")}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-5 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t("Full Name")}</Label>
                  <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="John Abebe" required />
                </div>
                <div className="space-y-2">
                  <Label>{t("Student ID")}</Label>
                  <Input value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} placeholder="ETUBR/1090/13" required />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t("Stream")}</Label>
                  <Select 
                    value={form.stream} 
                    onValueChange={(v: Stream) => setForm({ ...form, stream: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("Select stream")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NATURAL_SCIENCE">{t("Natural Science")}</SelectItem>
                      <SelectItem value="SOCIAL_SCIENCE">{t("Social Science")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>{t("Gender (optional)")}</Label>
                  <Select 
                    value={form.gender ?? ""}
                    onValueChange={(v: Gender) => setForm({ ...form, gender: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("Select gender")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MALE">{t("Male")}</SelectItem>
                      <SelectItem value="FEMALE">{t("Female")}</SelectItem>
                    </SelectContent>
                  </Select>
                  {!form.gender && <p className="text-xs text-muted-foreground">{t("Students without a gender choose it when they set a new password.")}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t("Username")}</Label>
                  <Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="john.doe" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="class-section">{t("Section (optional)")}</Label>
                  <Input id="class-section" value={form.classSection} onChange={(e) => setForm({ ...form, classSection: e.target.value })} placeholder="12A" maxLength={20} />
                </div>
                {!editing && <div className="space-y-2">
                  <Label>{t("Password")}</Label>
                  <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={t("Min 6 characters")} required minLength={6} />
                </div>}
              </div>

              <div className="flex gap-2 pt-4">
                <Button type="button" variant="ghost" className="flex-1" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
                <Button type="submit" className="flex-1" disabled={submitting}>
                  {t(submitting ? "Saving…" : editing ? "Save Changes" : "Create Student Account")}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-2">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name or ID…" className="min-w-0 flex-1 md:max-w-sm" />
        <Select value={letter || "ALL"} onValueChange={(v) => setLetter(v === "ALL" ? "" : v)}>
          <SelectTrigger className="w-28 shrink-0 rounded-lg" aria-label={t("First letter of the name")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t("All")}</SelectItem>
            {letters.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Tabs value={activeStream} onValueChange={(value) => { setActiveStream(value as Stream); setLetter(""); }} className="space-y-5">
        <TabsList className="max-md:w-full">
          {STREAMS.map((stream) => (
            <TabsTrigger key={stream.value} value={stream.value} className="px-2 md:px-4 max-md:flex-1 leading-tight">
              {t(stream.label)} <span className={loading ? "opacity-0" : undefined}>({tabCounts[stream.value]})</span>
            </TabsTrigger>
          ))}
        </TabsList>

        {STREAMS.map((stream) => (
          <TabsContent key={stream.value} value={stream.value} className="space-y-4">
            <Card className="border rounded-xl">
              <CardContent className="p-4 md:p-6">
                {loading ? (
                  <StudentRowBones />
                ) : (
                  renderStudentsTable(stream.value)
                )}
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

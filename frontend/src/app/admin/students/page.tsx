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
import { UserPlus, Trash2, Users, FlaskConical, Globe, Eye, Pencil } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table } from "@/components/analysis";
import { SearchInput } from "@/components/filter-bar";
import { AccountActions, AccountStatus } from "@/components/account-actions";
import { ImportDialog } from "@/components/import-dialog";
import { useConfirm } from "@/hooks/use-confirm";
import { useI18n } from "@/hooks/use-i18n";

const STREAMS: { value: Stream; label: string; description: string; tone: string }[] = [
  {
    value: "NATURAL_SCIENCE",
    label: "Natural Science",
    description: "Students in the natural science stream",
    tone: "from-emerald-500 to-teal-600",
  },
  {
    value: "SOCIAL_SCIENCE",
    label: "Social Science",
    description: "Students in the social science stream",
    tone: "from-blue-500 to-cyan-600",
  },
];

const blankForm = (stream: Stream): CreateStudentData => ({
  username: "", password: "", fullName: "", studentId: "", gender: "MALE", stream, classSection: "",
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
  const [search, setSearch] = useState("");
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
    } catch {
      toast({ title: "Error", description: "Failed to load students", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (!form.gender) throw new Error("Please select gender");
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

  const filteredStudents = (stream: Stream) =>
    studentsByStream[stream].filter((student) =>
      student.fullName.toLowerCase().includes(search.toLowerCase()) ||
      student.studentId.toLowerCase().includes(search.toLowerCase()) ||
      student.classSection?.toLowerCase().includes(search.toLowerCase()) ||
      student.user?.username.toLowerCase().includes(search.toLowerCase())
    );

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
        <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
        <p className="text-muted-foreground font-medium">{t("No students found in this stream.")}</p>
      </div>
    ) : (
      <Table head={["Full Name", "Student ID", "Gender", "Section", "Status", "Actions"]}>
        {visibleStudents.map((student) => (
          <tr key={student.id}>
            <td>
              <div className="flex items-center gap-3 md:gap-4">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold flex-shrink-0 ${
                  student.stream === "NATURAL_SCIENCE" ? "bg-emerald-700 text-white" : "bg-blue-600 text-white"
                }`}>
                  {student.fullName[0]}
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-base leading-tight">{student.fullName}</div>
                  <div className="text-xs text-muted-foreground">@{student.user?.username}</div>
                </div>
              </div>
            </td>
            <td className="font-mono text-xs">{student.studentId}</td>
            <td>{t(student.gender)}</td>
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
                  className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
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
          <h1 className="text-2xl md:text-3xl font-extrabold flex items-center gap-2 tracking-tight">
            <Users className="w-6 h-6 md:w-8 md:h-8 shrink-0 text-primary" /> {t("Students")}
          </h1>
          <p className="text-muted-foreground text-sm mt-2">
            {tabCounts.NATURAL_SCIENCE + tabCounts.SOCIAL_SCIENCE} {t("registered students across all streams")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 max-sm:w-full [&>button]:max-sm:flex-1">
          <ImportDialog
            title="Import students from CSV"
            template={TEMPLATE}
            templateName="students-example.csv"
            hint="The last column is optional. Use male or female, and natural or social. At most 300 students at a time."
            onImport={adminApi.importStudents}
            onDone={fetchData}
          />
          <Button className="gap-2 px-4 md:px-6 rounded-xl" onClick={openAddDialog}>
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
                    <SelectContent className="bg-white dark:bg-zinc-950 border">
                      <SelectItem value="NATURAL_SCIENCE">{t("Natural Science")}</SelectItem>
                      <SelectItem value="SOCIAL_SCIENCE">{t("Social Science")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>{t("Gender")}</Label>
                  <Select 
                    value={form.gender} 
                    onValueChange={(v: Gender) => setForm({ ...form, gender: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("Select gender")} />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-zinc-950 border">
                      <SelectItem value="MALE">{t("Male")}</SelectItem>
                      <SelectItem value="FEMALE">{t("Female")}</SelectItem>
                    </SelectContent>
                  </Select>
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

      <SearchInput value={search} onChange={setSearch} placeholder="Search name or ID…" className="md:max-w-sm" />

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
                      {t(stream.label)} {t("Students")}
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      {t(stream.description)}
                    </p>
                  </div>
                  <Badge variant="secondary" className="rounded-md px-3 py-1.5 text-xs font-bold">
                    {tabCounts[stream.value]} {t("students")}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="border shadow-none rounded-2xl">
              <CardContent className="p-4 md:p-6">
                {loading ? (
                  <div className="py-12 md:p-20 text-center text-muted-foreground animate-pulse">{t("Loading student records…")}</div>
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

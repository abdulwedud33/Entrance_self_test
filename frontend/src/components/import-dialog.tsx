"use client";

import { useState } from "react";
import { ImportReport, saveBlob } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toaster";
import { Download, Upload } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";

interface ImportDialogProps {
  title: string;
  /** Header row and one example row, offered as a download. */
  template: string;
  templateName: string;
  hint: string;
  onImport: (file: File) => Promise<ImportReport>;
  onDone: () => void;
}

export function ImportDialog({ title, template, templateName, hint, onImport, onDone }: ImportDialogProps) {
  const { t } = useI18n();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setReport(null);
    try {
      const result = await onImport(file);
      setReport(result);
      if (result.created > 0) onDone();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { setOpen(next); setReport(null); setFile(null); }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 rounded-lg"><Upload className="w-4 h-4" /> {t("Import CSV")}</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle className="text-xl md:text-2xl font-bold">{t(title)}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-muted-foreground">{t("Upload a CSV file whose first row is")}</p>
          <code className="block rounded-lg bg-muted p-3 text-xs break-all">{template.split("\n")[0]}</code>
          <p className="text-sm text-muted-foreground">{t(hint)}</p>
          <Button
            type="button" variant="outline" size="sm" className="gap-2"
            onClick={() => saveBlob(new Blob(["\uFEFF" + template], { type: "text/csv" }), templateName)}
          >
            <Download className="w-4 h-4" /> {t("Download an example file")}
          </Button>
          <Input type="file" accept=".csv,text/csv" aria-label={t("CSV file")} onChange={(e) => setFile(e.target.files?.[0] ?? null)} required />
          <Button type="submit" className="w-full" disabled={busy || !file}>{busy ? t("Importing…") : t("Import")}</Button>
        </form>
        {report && (
          <div role="status" className="space-y-2 rounded-lg border p-4 text-sm">
            <p className="font-semibold">{t("{created} added, {skipped} row(s) skipped.", { created: report.created, skipped: report.skipped.length })}</p>
            <ul className="max-h-48 overflow-y-auto space-y-1 text-muted-foreground">
              {report.skipped.map((s) => (
                <li key={s.line}>{t("Line {n}:", { n: s.line })} {t(s.reason)}</li>
              ))}
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { extractResumeText } from "@/lib/extract-text";
import { analyzeResume } from "@/lib/analyze.functions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { UploadCloud, FileText, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated/upload")({
  head: () => ({ meta: [{ title: "Upload — ResumeAI" }] }),
  component: UploadPage,
});

function UploadPage() {
  const navigate = useNavigate();
  const analyze = useServerFn(analyzeResume);
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<string>("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    if (!file) return;
    setBusy(true);
    try {
      setStatus("Extracting text…");
      const text = await extractResumeText(file);
      if (text.length < 50) throw new Error("Could not read enough text from this file.");

      setStatus("Uploading file…");
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user!.id;
      const ext = file.name.split(".").pop() ?? "pdf";
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("resumes").upload(path, file, {
        contentType: file.type || undefined,
        upsert: false,
      });
      if (upErr) throw upErr;
      const { data: signed } = await supabase.storage.from("resumes").createSignedUrl(path, 60 * 60 * 24 * 365);

      setStatus("Saving resume…");
      const { data: inserted, error: insErr } = await supabase
        .from("resumes")
        .insert({
          user_id: userId,
          file_name: file.name,
          file_path: path,
          file_url: signed?.signedUrl ?? path,
        })
        .select("id")
        .single();
      if (insErr) throw insErr;

      setStatus("Analyzing with AI…");
      await analyze({ data: { resume_id: inserted.id, resume_text: text } });

      await queryClient.invalidateQueries({ queryKey: ["resumes"] });
      toast.success("Analysis complete");
      navigate({ to: "/analysis/$id", params: { id: inserted.id } });
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Something went wrong";
      toast.error(msg);
      setBusy(false);
      setStatus("");
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Analyze a resume</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Upload a PDF or DOCX. We'll score it, surface strengths and gaps, and suggest fixes.
        </p>
      </header>

      <label
        htmlFor="file"
        className="group relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-border bg-card p-12 text-center cursor-pointer hover:border-primary/60 transition-colors"
      >
        <div
          className="flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{ background: "var(--gradient-primary)", boxShadow: "var(--shadow-glow)" }}
        >
          <UploadCloud className="h-6 w-6 text-primary-foreground" />
        </div>
        <div>
          <div className="text-sm font-medium">Click to browse or drop your resume</div>
          <div className="text-xs text-muted-foreground mt-1">PDF or DOCX · up to 10 MB</div>
        </div>
        <input
          id="file"
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="sr-only"
          disabled={busy}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </label>

      {file && (
        <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="h-5 w-5 text-primary shrink-0" />
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">{file.name}</div>
              <div className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</div>
            </div>
          </div>
          <Button onClick={handleSubmit} disabled={busy}>
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {status || "Working…"}
              </>
            ) : (
              "Analyze"
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
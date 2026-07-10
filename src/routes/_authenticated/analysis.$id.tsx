import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ResumeAnalysis } from "@/lib/analyze.functions";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, ExternalLink } from "lucide-react";
import jsPDF from "jspdf";

export const Route = createFileRoute("/_authenticated/analysis/$id")({
  head: () => ({ meta: [{ title: "Analysis — ResumeAI" }] }),
  component: AnalysisPage,
});

function AnalysisPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({
    queryKey: ["resume", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("resumes")
        .select("id, file_name, ats_score, analysis, uploaded_at, file_path")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) return <div className="text-sm text-muted-foreground">Loading…</div>;
  if (!data) return <div className="text-sm text-muted-foreground">Not found.</div>;
  const analysis = data.analysis as ResumeAnalysis | null;

  async function openFile() {
    if (!data) return;
    const { data: signed } = await supabase.storage.from("resumes").createSignedUrl(data.file_path, 60);
    if (signed?.signedUrl) window.open(signed.signedUrl, "_blank");
  }

  function downloadReport() {
    if (!data || !analysis) return;
    const doc = new jsPDF({ unit: "pt", format: "letter" });
    const margin = 48;
    let y = margin;
    const line = (text: string, size = 11, bold = false) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(size);
      const wrapped = doc.splitTextToSize(text, 612 - margin * 2);
      for (const w of wrapped) {
        if (y > 750) { doc.addPage(); y = margin; }
        doc.text(w, margin, y);
        y += size + 4;
      }
    };
    line("Resume Analysis Report", 20, true);
    line(data.file_name, 11);
    line(`ATS Score: ${data.ats_score ?? "—"}/100`, 14, true);
    y += 8;
    line("Summary", 13, true); line(analysis.summary); y += 6;
    const section = (title: string, items: string[]) => {
      line(title, 13, true);
      items.forEach((s) => line("• " + s));
      y += 6;
    };
    section("Strengths", analysis.strengths);
    section("Weaknesses", analysis.weaknesses);
    section("Missing skills", analysis.missing_skills);
    section("Suggested improvements", analysis.suggested_improvements);
    if (analysis.grammar_suggestions.length) section("Grammar suggestions", analysis.grammar_suggestions);
    section("Matched keywords", analysis.matched_keywords);
    section("Missing keywords", analysis.missing_keywords);
    doc.save(`${data.file_name.replace(/\.[^.]+$/, "")}-report.pdf`);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/history" })}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={openFile}>
            <ExternalLink className="h-4 w-4" /> View file
          </Button>
          <Button size="sm" onClick={downloadReport} disabled={!analysis}>
            <Download className="h-4 w-4" /> Download report
          </Button>
        </div>
      </div>

      <header className="rounded-2xl border border-border bg-card p-6" style={{ boxShadow: "var(--shadow-elegant)" }}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Resume</div>
            <h1 className="mt-1 truncate text-2xl font-semibold tracking-tight">{data.file_name}</h1>
          </div>
          <ScoreDial score={data.ats_score ?? 0} />
        </div>
      </header>

      {!analysis ? (
        <div className="text-sm text-muted-foreground">Analysis is still processing. Refresh in a moment.</div>
      ) : (
        <>
          <Section title="Summary"><p className="text-sm leading-relaxed">{analysis.summary}</p></Section>
          <div className="grid gap-4 md:grid-cols-2">
            <ListCard title="Strengths" items={analysis.strengths} tone="good" />
            <ListCard title="Weaknesses" items={analysis.weaknesses} tone="bad" />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <ListCard title="Missing skills" items={analysis.missing_skills} tone="warn" />
            <ListCard title="Suggested improvements" items={analysis.suggested_improvements} />
          </div>
          {analysis.grammar_suggestions.length > 0 && (
            <ListCard title="Grammar suggestions" items={analysis.grammar_suggestions} />
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <ChipCard title="Matched keywords" chips={analysis.matched_keywords} tone="good" />
            <ChipCard title="Missing keywords" chips={analysis.missing_keywords} tone="warn" />
          </div>
          <div className="text-center pt-4">
            <Link to="/upload" className="text-sm text-primary hover:underline">Analyze another resume →</Link>
          </div>
        </>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">{title}</h2>
      {children}
    </section>
  );
}

function ListCard({ title, items, tone }: { title: string; items: string[]; tone?: "good" | "bad" | "warn" }) {
  const dot =
    tone === "good" ? "bg-emerald-500" : tone === "bad" ? "bg-rose-500" : tone === "warn" ? "bg-amber-500" : "bg-primary";
  return (
    <Section title={title}>
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2 text-sm">
            <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
            <span className="leading-relaxed">{it}</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function ChipCard({ title, chips, tone }: { title: string; chips: string[]; tone?: "good" | "warn" }) {
  const cls =
    tone === "good"
      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
      : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
  return (
    <Section title={title}>
      <div className="flex flex-wrap gap-2">
        {chips.length === 0 && <span className="text-sm text-muted-foreground">None</span>}
        {chips.map((c) => (
          <span key={c} className={`text-xs px-2.5 py-1 rounded-full border ${cls}`}>{c}</span>
        ))}
      </div>
    </Section>
  );
}

function ScoreDial({ score }: { score: number }) {
  const pct = Math.max(0, Math.min(100, score));
  const tone = pct >= 80 ? "oklch(0.72 0.17 150)" : pct >= 60 ? "oklch(0.75 0.17 70)" : "oklch(0.65 0.22 25)";
  return (
    <div className="relative h-24 w-24">
      <svg viewBox="0 0 36 36" className="h-24 w-24 -rotate-90">
        <circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" className="text-muted" strokeWidth="3" />
        <circle
          cx="18" cy="18" r="15.9" fill="none" stroke={tone} strokeWidth="3" strokeLinecap="round"
          strokeDasharray={`${pct}, 100`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-xl font-semibold tabular-nums">{pct}</div>
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">ATS</div>
      </div>
    </div>
  );
}
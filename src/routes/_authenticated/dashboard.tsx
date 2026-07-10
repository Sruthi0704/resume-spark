import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { StatCard } from "@/components/StatCard";
import { FileText, Gauge, Sparkles, Upload as UploadIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — ResumeAI" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["resumes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("resumes")
        .select("id, file_name, ats_score, uploaded_at")
        .order("uploaded_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const total = data?.length ?? 0;
  const scored = data?.filter((r) => r.ats_score != null) ?? [];
  const avg =
    scored.length > 0
      ? Math.round(scored.reduce((s, r) => s + (r.ats_score ?? 0), 0) / scored.length)
      : 0;
  const recent = data?.slice(0, 5) ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track your resumes and ATS performance at a glance.
          </p>
        </div>
        <Button asChild>
          <Link to="/upload">
            <UploadIcon className="h-4 w-4" />
            Analyze new resume
          </Link>
        </Button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Resumes analyzed" value={isLoading ? "…" : total} icon={FileText} />
        <StatCard label="Average ATS score" value={isLoading ? "…" : `${avg}/100`} icon={Gauge} accent />
        <StatCard
          label="Best score"
          value={isLoading ? "…" : scored.length ? `${Math.max(...scored.map((r) => r.ats_score ?? 0))}/100` : "—"}
          icon={Sparkles}
        />
      </section>

      <section className="rounded-2xl border border-border bg-card">
        <header className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Recent analyses</h2>
          <Link to="/history" className="text-sm text-primary hover:underline">View all</Link>
        </header>
        <ul className="divide-y divide-border">
          {recent.length === 0 && !isLoading && (
            <li className="p-8 text-center text-sm text-muted-foreground">
              No analyses yet.{" "}
              <Link to="/upload" className="text-primary hover:underline">Upload a resume</Link> to get started.
            </li>
          )}
          {recent.map((r) => (
            <li key={r.id}>
              <Link
                to="/analysis/$id"
                params={{ id: r.id }}
                className="flex items-center justify-between p-4 hover:bg-accent/40 transition-colors"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{r.file_name}</div>
                  <div className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(r.uploaded_at), { addSuffix: true })}
                  </div>
                </div>
                <ScoreBadge score={r.ats_score} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ScoreBadge({ score }: { score: number | null }) {
  if (score == null)
    return <span className="text-xs text-muted-foreground">Processing…</span>;
  const tone =
    score >= 80 ? "text-emerald-500" : score >= 60 ? "text-amber-500" : "text-rose-500";
  return <span className={`text-sm font-semibold ${tone}`}>{score}/100</span>;
}
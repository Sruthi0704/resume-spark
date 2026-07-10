import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Trash2, ExternalLink, Upload as UploadIcon } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({ meta: [{ title: "History — ResumeAI" }] }),
  component: HistoryPage,
});

function HistoryPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["resumes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("resumes")
        .select("id, file_name, ats_score, uploaded_at, file_path")
        .order("uploaded_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  async function handleDelete(id: string, filePath: string) {
    if (!confirm("Delete this analysis? This can't be undone.")) return;
    const { error } = await supabase.from("resumes").delete().eq("id", id);
    if (error) return toast.error(error.message);
    await supabase.storage.from("resumes").remove([filePath]).catch(() => {});
    await queryClient.invalidateQueries({ queryKey: ["resumes"] });
    toast.success("Deleted");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">History</h1>
          <p className="text-sm text-muted-foreground mt-1">All resumes you've analyzed.</p>
        </div>
        <Button asChild>
          <Link to="/upload">
            <UploadIcon className="h-4 w-4" />
            New analysis
          </Link>
        </Button>
      </header>

      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        {isLoading && <div className="p-8 text-center text-sm text-muted-foreground">Loading…</div>}
        {!isLoading && (data?.length ?? 0) === 0 && (
          <div className="p-12 text-center text-sm text-muted-foreground">
            Nothing yet. <Link to="/upload" className="text-primary hover:underline">Upload a resume</Link>.
          </div>
        )}
        <ul className="divide-y divide-border">
          {data?.map((r) => (
            <li key={r.id} className="flex items-center gap-4 p-4 hover:bg-accent/30 transition-colors">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{r.file_name}</div>
                <div className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(r.uploaded_at), { addSuffix: true })}
                </div>
              </div>
              <div className="text-sm font-semibold tabular-nums">
                {r.ats_score != null ? `${r.ats_score}/100` : "—"}
              </div>
              <Button asChild variant="ghost" size="icon" aria-label="Open">
                <Link to="/analysis/$id" params={{ id: r.id }}>
                  <ExternalLink className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Delete"
                onClick={() => handleDelete(r.id, r.file_path)}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
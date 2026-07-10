import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, Gauge, KeyRound, FileSearch, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 -top-40 h-[600px]"
        style={{ backgroundImage: "var(--gradient-hero)" }}
      />
      <header className="relative flex items-center justify-between px-6 md:px-10 py-5">
        <div className="flex items-center gap-2">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{ background: "var(--gradient-primary)", boxShadow: "var(--shadow-glow)" }}
          >
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-lg font-semibold tracking-tight">ResumeAI</span>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link to="/auth">Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/auth">Get started</Link>
          </Button>
        </div>
      </header>

      <main className="relative mx-auto max-w-5xl px-6 md:px-10 pt-16 pb-24 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
          <Sparkles className="h-3 w-3 text-primary" />
          AI-powered resume analysis for software engineers
        </div>
        <h1 className="mt-6 text-4xl md:text-6xl font-semibold tracking-tight leading-[1.05]">
          Get an instant{" "}
          <span
            className="bg-clip-text text-transparent"
            style={{ backgroundImage: "var(--gradient-primary)" }}
          >
            ATS score
          </span>
          <br />
          on your resume.
        </h1>
        <p className="mt-6 text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
          Upload a PDF or DOCX. We'll score it against modern ATS systems, surface missing
          keywords for SWE roles, and suggest concrete improvements.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/auth">
              Analyze my resume <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-20 grid gap-4 sm:grid-cols-3 text-left">
          <Feature icon={Gauge} title="ATS score, 0–100" body="Understand exactly how tracking systems parse your resume." />
          <Feature icon={KeyRound} title="Keyword matching" body="Discover missing SWE keywords that recruiters look for." />
          <Feature icon={FileSearch} title="Actionable feedback" body="Strengths, weaknesses, grammar, and improvements — from AI." />
        </div>
      </main>
    </div>
  );
}

function Feature({
  icon: Icon,
  title,
  body,
}: {
  icon: typeof Sparkles;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div
        className="flex h-9 w-9 items-center justify-center rounded-lg"
        style={{ background: "var(--gradient-primary)" }}
      >
        <Icon className="h-4 w-4 text-primary-foreground" />
      </div>
      <h3 className="mt-4 text-sm font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{body}</p>
    </div>
  );
}

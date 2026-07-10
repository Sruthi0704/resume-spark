import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateObject, NoObjectGeneratedError } from "ai";
import { z } from "zod";
import { createLovableGateway } from "./ai-gateway.server";

const AnalysisSchema = z.object({
  ats_score: z.number().min(0).max(100),
  summary: z.string(),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  missing_skills: z.array(z.string()),
  suggested_improvements: z.array(z.string()),
  grammar_suggestions: z.array(z.string()),
  matched_keywords: z.array(z.string()),
  missing_keywords: z.array(z.string()),
});

export type ResumeAnalysis = z.infer<typeof AnalysisSchema>;

const InputSchema = z.object({
  resume_id: z.string().uuid(),
  resume_text: z.string().min(50).max(60000),
});

export const analyzeResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => InputSchema.parse(data))
  .handler(async ({ data, context }) => {
    const gateway = createLovableGateway();
    const model = gateway("google/gemini-2.5-flash");

    const prompt = `You are an expert technical recruiter and ATS specialist. Analyze the following resume for a Software Engineering role.

Provide:
- ats_score: integer 0-100 estimating ATS compatibility (formatting, keywords, structure)
- summary: 2-3 sentence professional summary of the candidate
- strengths: 3-6 concrete strengths
- weaknesses: 3-6 concrete weaknesses
- missing_skills: important software engineering skills the resume lacks
- suggested_improvements: 4-8 actionable, specific improvements
- grammar_suggestions: notable grammar/wording issues (empty array if none)
- matched_keywords: relevant SWE keywords found in the resume
- missing_keywords: common SWE keywords missing (e.g. React, TypeScript, CI/CD, REST APIs, testing, Docker, cloud)

RESUME:
"""
${data.resume_text}
"""`;

    let analysis: ResumeAnalysis;
    try {
      const { object } = await generateObject({
        model,
        schema: AnalysisSchema,
        prompt,
      });
      analysis = object;
    } catch (err) {
      if (NoObjectGeneratedError.isInstance(err)) {
        throw new Error("The AI could not analyze this resume. Try re-uploading.");
      }
      throw err;
    }

    const { error } = await context.supabase
      .from("resumes")
      .update({ ats_score: analysis.ats_score, analysis: analysis as never })
      .eq("id", data.resume_id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);

    return analysis;
  });
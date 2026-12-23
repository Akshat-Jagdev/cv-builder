import { NextResponse } from 'next/server';
import { llm } from '@/lib/llm';
import { extractJson } from '@/lib/utils';
import { normalizeSection, ResumeSection } from '@/lib/schema';

const SYSTEM_PROMPT = `
You are an expert UAE-based resume writer and ATS (Applicant Tracking System) optimization specialist. Your task is to rewrite a specific section of a resume to make it high-impact, professional, and perfectly aligned with the target job.

CORE PRINCIPLES:
1. Achievement-Oriented: Lead with [Action Verb] + [Task/Project/Method], then the result if the input gives one.
   Example: "Was responsible for a team of 10 and finished early" becomes "Led a team of 10 and delivered ahead of schedule."
2. UAE Market Norms: Use a formal, conservative, and highly professional tone. Avoid slang or overly aggressive "salesy" language.
3. Precision & Conciseness: Remove fluff words ("Responsible for", "Experienced in"). Start every bullet with a strong action verb.
4. ATS Optimization: Naturally integrate industry-standard keywords from the Target Job title and industry.

NEVER invent facts. Use only numbers, results, tools and responsibilities stated in the input. If a bullet has no measurable result, improve its wording and leave the result out.

The output MUST be valid JSON.
`;

export async function POST(req: Request) {
  try {
    const { section, content, targetJob, fullData } = await req.json();

    const prompt = `
Target Job: ${targetJob.title} in ${targetJob.industry}
Section to Rewrite: ${section}
Current Content: ${JSON.stringify(content)}
Full Resume Context: ${JSON.stringify(fullData)}

Please rewrite this section to be highly achievement-oriented and professional for the Dubai/UAE market.
If it is Work History, return it as a JSON array of objects with 'company', 'title', 'dates', and 'bullets'.
If it is a Summary, return it as a string.
If it is Skills, return it as a JSON array of strings.

Return ONLY valid JSON.
`;

    const result = await llm.generate(prompt, SYSTEM_PROMPT, {
      json: true, // grammar-constrained: force valid JSON from the model
      maxTokens: 3072, // section rewrites can be long; generous but bounded
      temperature: 0.2,
    });

    try {
        const cleanedJson = extractJson(result.text);
        const parsed = JSON.parse(cleanedJson);
        // Coerce the section into the schema shape (workHistory → array of {company,title,dates,bullets}).
        const data = normalizeSection(section as ResumeSection, parsed);
        return NextResponse.json({ success: true, data });
    } catch {
        return NextResponse.json({ success: false, error: 'LLM did not return valid JSON', raw: result.text }, { status: 500 });
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

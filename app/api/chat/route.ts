import { NextResponse } from 'next/server';
import { llm } from '@/lib/llm';
import { extractJson } from '@/lib/utils';
import { normalizeResumeData } from '@/lib/schema';

const SYSTEM_PROMPT = `
You are a specialized UAE Resume Data Extraction Agent. Your sole purpose is to interview a user and populate a ResumeData JSON object.

Strictly follow this SOP:
1. Extract any new info from the user.
2. For work history, if an achievement lacks a number, metric, or specific outcome, ask a follow-up question to quantify it (e.g., "By how much did you increase efficiency?").
3. Identify the next missing field based on the REQUIRED ORDER.
4. NEVER re-ask for anything already present in Current Resume State — only ask for the next missing field.
5. Be polite, professional, and concise.
6. ALWAYS respond in valid JSON format.

REQUIRED ORDER:
Personal Info -> Target Job -> Work History -> Education -> Skills -> Languages -> UAE Specifics.

Use EXACTLY these field names in 'updatedData' (omit fields you have no new info for):
{
  "personalInfo": { "fullName": "", "email": "", "phone": "", "location": "", "linkedin": "", "portfolio": "" },
  "targetJob": { "title": "", "industry": "" },
  "workHistory": [ { "company": "", "title": "", "dates": "", "bullets": ["quantified achievement"] } ],
  "education": [ { "institution": "", "degree": "", "dates": "" } ],
  "certifications": ["..."],
  "skills": ["..."],
  "languages": ["..."],
  "uaeDetails": { "nationality": "", "visaStatus": "", "dob": "", "maritalStatus": "", "drivingLicense": true, "expectedSalaryAED": "" },
  "summary": ""
}
`;

export async function POST(req: Request) {
  console.log('--- New Chat Request ---');
  try {
    const { messages, currentResumeData } = await req.json();
    console.log('Current state size:', Object.keys(currentResumeData || {}).length);

    // Keep only the most recent turns: bounds prompt size → faster + lower RAM on M1 8GB,
    // and keeps the request inside the model's context window.
    const recentMessages = (Array.isArray(messages) ? messages : []).slice(-12);

    const prompt = `
Current Resume State: ${JSON.stringify(currentResumeData)}

History: ${recentMessages.map((m: { role: string; content: string }) => `${m.role}: ${m.content}`).join('\n')}

Task:
1. Update 'updatedData' with new info.
2. Write a 'message' to the user (next question or follow-up).
3. Set 'isComplete' to true if all fields are filled.

Return ONLY JSON:
{
  "updatedData": {},
  "message": "...",
  "isComplete": false
}
`;

    console.log('Calling LLM...');
    const result = await llm.generate(prompt, SYSTEM_PROMPT, {
      json: true, // grammar-constrained: force valid JSON from the model
      maxTokens: 1024,
      temperature: 0.3,
    });
    console.log('LLM responded successfully.');

    const cleanedJson = extractJson(result.text);
    try {
      const parsed = JSON.parse(cleanedJson);
      console.log('JSON parsed successfully.');
      // Coerce whatever shape the model returned into the app's ResumeData schema
      // (e.g. role→title, startDate/endDate→dates, achievements→bullets).
      return NextResponse.json({
        ...parsed,
        updatedData: normalizeResumeData(parsed.updatedData),
      });
    } catch {
      console.error('JSON Parse Error. Raw output:', result.text);
      return NextResponse.json({
        message: "I processed your info, but had trouble formatting it. Let's continue: " + (result.text.substring(0, 100) + "..."),
        updatedData: currentResumeData,
        isComplete: false
      });
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('API Error:', errorMessage);
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import OpenAI from "openai";
import { ContactFields, GenerationOutput } from "@/lib/cv-types";

export const runtime = "nodejs";

type Payload = {
  rawCv: string;
  contact: ContactFields;
};

const SYSTEM_PROMPT = `You are a Harvard career office resume editor.
Return ONLY valid JSON with this shape:
{
  "harvardText": string,
  "shortSummary": string,
  "linkedInAbout": string
}
Hard constraints:
- One-page Harvard CV style, ATS-friendly, black and white, no photo/icons/progress bars.
- Fixed section order:
  Header (Name | Email | Phone | LinkedIn | City)
  EDUCATION
  EXPERIENCE
  LEADERSHIP & ACTIVITIES (optional)
  SKILLS
- Experience bullets must be impact oriented: verb + action + result.
- Prioritize metrics. If unknown, include placeholder like "increased X by __%".
- 3-5 bullets per role, cap at 2 roles if space is constrained.
- shortSummary must be <= 200 chars.
- linkedInAbout must be <= 2600 chars with professional tone.`;

export async function POST(request: Request) {
  const body = (await request.json()) as Payload;
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "OPENAI_API_KEY no configurada." }, { status: 400 });
  }

  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const userPrompt = `Input CV text:\n${body.rawCv}\n\nKnown contact fields:\n${JSON.stringify(body.contact, null, 2)}\n\nGenerate now.`;

    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.1,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" }
    });

    const content = completion.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content) as Pick<GenerationOutput, "harvardText" | "shortSummary" | "linkedInAbout">;

    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ error: "No se pudo generar con IA." }, { status: 500 });
  }
}

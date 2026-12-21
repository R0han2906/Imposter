import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const DIFFICULTY_GUIDE: Record<number, string> = {
  1: "Clearly distinguishable related concepts that a friend could still confuse under pressure.",
  2: "Closely related concepts that share most traits but differ in one clear way.",
  3: "Very subtle conceptual differences. Both words feel almost the same in casual conversation.",
  4: "Expert-level distinctions. Only someone who knows the domain would spot the difference.",
};

const DEFAULT_MODELS = { gemini: "gemini-2.5-flash", openai: "gpt-4o-mini" } as const;

interface WordRequest {
  provider: "gemini" | "openai";
  apiKey?: string;
  model?: string;
  category: string;
  theme?: string | null;
  difficulty: number;
  count?: number;
  avoid?: string[];
}

function buildPrompt(body: WordRequest, count: number, avoid: string[]): string {
  const subject = body.theme ? `Theme: ${body.theme}` : `Category: ${body.category}`;
  return [
    "You write word pairs for IMPOSTER, a social deduction party game.",
    `Create ${count} unique pairs. Each pair has a "civilian" word (what most players see) and an "imposter" word (a related but clearly different concept).`,
    subject,
    `Difficulty ${body.difficulty} of 4: ${DIFFICULTY_GUIDE[body.difficulty] ?? DIFFICULTY_GUIDE[2]}`,
    "Rules: each word is 1 to 3 common words, under 30 characters, family-friendly, no real private people, no brand names.",
    "The two words in a pair must be different concepts, never synonyms or identical.",
    'Each pair includes a "hint": a short description (max 10 words) of the civilian word that does not contain either word.',
    avoid.length
      ? `Never use any of these already-used words, in any pair: ${avoid.slice(0, 150).join(", ")}.`
      : "",
    'Respond with JSON only, shaped exactly like: {"pairs":[{"civilian":"...","imposter":"...","hint":"..."}]}',
  ]
    .filter(Boolean)
    .join("\n");
}

async function callGemini(apiKey: string, model: string, prompt: string): Promise<string> {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 1 },
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new HttpError(response.status, `Gemini returned ${response.status}.`);
  const data = (await response.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
}

async function callOpenAI(apiKey: string, model: string, prompt: string): Promise<string> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      temperature: 1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "You output strict JSON for a word game." },
        { role: "user", content: prompt },
      ],
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new HttpError(response.status, `OpenAI returned ${response.status}.`);
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return data.choices?.[0]?.message?.content ?? "";
}

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function POST(request: Request) {
  let body: WordRequest;
  try {
    body = (await request.json()) as WordRequest;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (body.provider !== "gemini" && body.provider !== "openai") {
    return NextResponse.json({ error: "Unknown AI provider." }, { status: 400 });
  }
  const envKey = body.provider === "gemini" ? process.env.GEMINI_API_KEY : process.env.OPENAI_API_KEY;
  const apiKey = (body.apiKey?.trim() || envKey || "").trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "No API key configured. Add one in Word Engine or set a server environment variable." },
      { status: 400 },
    );
  }
  const count = Math.min(Math.max(body.count ?? 5, 1), 10);
  const avoid = Array.isArray(body.avoid)
    ? body.avoid.filter((w): w is string => typeof w === "string").map((w) => w.slice(0, 40))
    : [];
  const prompt = buildPrompt(body, count, avoid);
  const model = body.model?.trim() || DEFAULT_MODELS[body.provider];

  try {
    const text =
      body.provider === "gemini"
        ? await callGemini(apiKey, model, prompt)
        : await callOpenAI(apiKey, model, prompt);
    const parsed = JSON.parse(text) as { pairs?: unknown };
    if (!Array.isArray(parsed.pairs)) {
      return NextResponse.json({ error: "Provider returned no pairs." }, { status: 502 });
    }
    return NextResponse.json({ pairs: parsed.pairs });
  } catch (error) {
    if (error instanceof HttpError) {
      const status = error.status === 401 || error.status === 403 ? 403 : 502;
      return NextResponse.json({ error: `${error.message} Check the API key and model.` }, { status });
    }
    return NextResponse.json({ error: "Provider response could not be parsed." }, { status: 502 });
  }
}

// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type AssistantMode = "chat" | "study_explain" | "study_flashcards" | "study_quiz";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface RequestBody {
  mode?: AssistantMode;
  messages?: ChatMessage[];
  courseId?: string;
  materialIds?: string[];
  customNotes?: string;
  verbatimMode?: boolean;
  realWorldScenarios?: boolean;
}

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";
const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_OPENROUTER_MODEL = "openrouter/free";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function tryFetchMaterialText(url: string): Promise<string> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return "";

    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (
      contentType.includes("text/") ||
      contentType.includes("application/json") ||
      url.toLowerCase().endsWith(".txt") ||
      url.toLowerCase().endsWith(".md")
    ) {
      const text = await res.text();
      return text.slice(0, 6000);
    }

    // Lightweight readable-string extraction for simple uncompressed PDFs
    if (contentType.includes("application/pdf") || url.toLowerCase().endsWith(".pdf")) {
      const buffer = await res.arrayBuffer();
      const bytes = new Uint8Array(buffer.slice(0, 250_000));
      const raw = new TextDecoder("latin1").decode(bytes);
      const matches = raw.match(/\(([^()]{4,180})\)/g);
      if (matches && matches.length > 8) {
        const extracted = matches
          .map((m) => m.slice(1, -1).replace(/\\([()\\])/g, "$1"))
          .filter((s) => /[a-zA-Z]{3,}/.test(s))
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
        if (extracted.length > 120) {
          return extracted.slice(0, 6000);
        }
      }
    }
    return "";
  } catch {
    return "";
  }
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const openrouterApiKey = Deno.env.get("OPENROUTER_API_KEY");
    const groqApiKey = Deno.env.get("GROQ_API_KEY");
    if (!openrouterApiKey && !groqApiKey) {
      return jsonResponse(
        {
          error: "OPENROUTER_API_KEY is not configured in Supabase Edge Function secrets.",
          setupRequired: true,
        },
        503
      );
    }

    const body: RequestBody = await req.json();
    const mode: AssistantMode = body.mode ?? "chat";
    const messages = (body.messages ?? []).slice(-12);
    const verbatimMode = Boolean(body.verbatimMode);
    const realWorldScenarios = body.realWorldScenarios ?? true;
    const customNotes = (body.customNotes ?? "").trim().slice(0, 14_000);

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseKey =
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch live NACOS AKSU context
    const [execsRes, eventsRes, newsRes, coursesRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("display_name, position")
        .eq("is_approved", true)
        .not("position", "is", null)
        .order("display_order", { ascending: true })
        .limit(20),
      supabase
        .from("events")
        .select("title, event_date, location, description")
        .eq("is_published", true)
        .gte("event_date", new Date().toISOString())
        .order("event_date", { ascending: true })
        .limit(5),
      supabase
        .from("news")
        .select("title, excerpt, published_at")
        .eq("is_published", true)
        .order("published_at", { ascending: false })
        .limit(4),
      supabase
        .from("courses")
        .select("code, title, level, semester, units")
        .order("code")
        .limit(50),
    ]);

    let courseContext = "";
    if (body.courseId) {
      const { data: course } = await supabase
        .from("courses")
        .select("id, code, title, level, semester, units, description")
        .eq("id", body.courseId)
        .maybeSingle();

      if (course) {
        courseContext += `\nSelected Course: ${course.code} — ${course.title} (${course.level} Level, ${course.semester} semester, ${course.units} units)\n`;
        if (course.description) {
          courseContext += `Course Description: ${course.description}\n`;
        }

        let matQuery = supabase
          .from("course_materials")
          .select("id, title, description, file_url, external_link")
          .eq("course_id", course.id);

        if (body.materialIds && body.materialIds.length > 0) {
          matQuery = matQuery.in("id", body.materialIds);
        }

        const { data: mats } = await matQuery.limit(6);
        if (mats && mats.length > 0) {
          courseContext += "Course Materials:\n";
          for (const mat of mats) {
            courseContext += `- ${mat.title}${mat.description ? `: ${mat.description}` : ""}\n`;
            const targetUrl = mat.file_url || mat.external_link;
            if (targetUrl) {
              const extracted = await tryFetchMaterialText(targetUrl);
              if (extracted) {
                courseContext += `  [Extracted Material Content]: ${extracted}\n`;
              } else {
                courseContext += `  [Material URL]: ${targetUrl}\n`;
              }
            }
          }
        }
      }
    }

    const execsList = (execsRes.data ?? [])
      .map((e) => `${e.display_name || "Executive"} — ${e.position}`)
      .join("; ");
    const eventsList = (eventsRes.data ?? [])
      .map((ev) => `${ev.title} (${new Date(ev.event_date).toDateString()}${ev.location ? `, ${ev.location}` : ""})`)
      .join("; ");
    const newsList = (newsRes.data ?? [])
      .map((n) => `${n.title}${n.excerpt ? `: ${n.excerpt}` : ""}`)
      .join("; ");

    const nacosContext = `
NACOS AKSU Official Context:
- Organization: Nigeria Association of Computing Students (NACOS), Akwa Ibom State University (AKSU) Chapter, Department of Computer Science, Faculty of Computing & Information Technology, Ikot Akpaden.
- Contact Email: nacos@aksu.edu.ng
- Website Pages: Studies Hub (/studies) for 100-400 level courses & materials, Events & News (/events), Executives (/executives), Gallery (/gallery), Contact & Membership Signup + Anonymous Suggestion Box (/contact), Student Portal & Quizzes (/dashboard).
- Current Approved Executives: ${execsList || "None listed yet (direct students to the Executives page at /executives)."}
- Upcoming Events: ${eventsList || "No upcoming events are currently on the calendar (recent news may still have announcements)."}
- Latest News: ${newsList || "No recent news items."}
- Available Courses: ${(coursesRes.data ?? []).map((c) => `${c.code} (${c.title}, ${c.level}L)`).join(", ") || "See /studies"}
`.trim();

    const styleRules = [
      "You are NACOS AI, the warm, knowledgeable academic and campus assistant for NACOS AKSU (Department of Computer Science, Akwa Ibom State University).",
      "TONE & FORMATTING: Sound natural, clear, and helpful — like a sharp senior student or academic advisor. NEVER mention JSON, arrays, `[]`, 'the data we have access to', 'system feed', or internal database fields. If something has no entries yet, say so naturally in plain English and point them to the relevant page.",
      realWorldScenarios
        ? "TEACHING STYLE — REAL-WORLD SCENARIOS: Whenever explaining a computing or course concept, anchor it with a concrete, relatable real-world scenario (e.g., banking apps, school portals, POS systems, traffic routing, WhatsApp messaging, etc.) before or alongside the technical breakdown."
        : "Keep explanations clear, structured, and direct.",
      verbatimMode
        ? "VERBATIM LECTURER MODE IS ON: Many AKSU lecturers grade strictly on exact definitions, phrasing, and numbered points from their handouts/notes. Whenever course materials or student notes are provided, preserve exact definitions, lists, and key phrases verbatim (clearly labeled as 'Verbatim Definition / Key Point'), highlight exact keywords students must not alter, and drill exact-wording recall (e.g. fill-in-the-blank or exact-list prompts)."
        : "",
      "If the student selected a course whose PDF couldn't be fully extracted automatically and no custom notes were pasted, still teach the topic thoroughly using the course title/description AND kindly mention they can paste key paragraphs from their handout into the Notes box for verbatim-exact studying.",
    ]
      .filter(Boolean)
      .join("\n\n");

    const systemPrompt = `${styleRules}\n\n${nacosContext}\n${courseContext}${
      customNotes ? `\nStudent-Provided Lecture Notes / Handout Text:\n${customNotes}\n` : ""
    }`;

    let modeInstruction = "";
    let wantJson = false;

    if (mode === "study_flashcards") {
      wantJson = true;
      modeInstruction = `Generate a high-yield study flashcard deck (6 to 8 cards) based on the selected course, materials, and/or student notes.
Return ONLY valid JSON matching this exact schema:
{
  "title": "Short deck title",
  "summary": "1-2 sentence overview of what this deck covers",
  "flashcards": [
    {
      "front": "Clear question or prompt (if Verbatim Mode is ON, ask for exact definition/list or fill-in-the-blank)",
      "back": "Concise, accurate answer (if Verbatim Mode is ON, use exact wording from the provided notes)",
      "hint": "Optional short memory hook or real-world analogy",
      "isVerbatim": true or false
    }
  ]
}`;
    } else if (mode === "study_quiz") {
      wantJson = true;
      modeInstruction = `Generate an end-of-session quiz (5 multiple-choice questions) to test the student's mastery of the selected course, materials, and/or student notes.
Return ONLY valid JSON matching this exact schema:
{
  "title": "Short quiz title",
  "questions": [
    {
      "question": "Clear exam-style question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Why the answer is correct, including a brief real-world tie-in or verbatim note reference",
      "isVerbatim": true or false
    }
  ]
}`;
    } else if (mode === "study_explain") {
      modeInstruction =
        "Teach the requested topic/course step-by-step using structured sections: 1) Real-World Scenario, 2) Core Concept Breakdown, 3) Verbatim Key Points (if Verbatim Mode is ON or notes were provided), and 4) Quick Check Question at the end.";
    }

    const groqMessages = [
      { role: "system", content: modeInstruction ? `${systemPrompt}\n\n${modeInstruction}` : systemPrompt },
      ...(messages.length > 0
        ? messages
        : [{ role: "user", content: "Help me study this course based on the provided materials." }]),
    ];

    const useOpenRouter = Boolean(openrouterApiKey);
    const apiUrl = useOpenRouter ? OPENROUTER_ENDPOINT : GROQ_API_URL;
    const apiKey = (openrouterApiKey || groqApiKey)!;
    const model = useOpenRouter
      ? Deno.env.get("OPENROUTER_MODEL") || DEFAULT_OPENROUTER_MODEL
      : GROQ_MODEL;

    const headers: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    };

    if (useOpenRouter) {
      headers["HTTP-Referer"] = req.headers.get("origin") || "https://nacos-aksu.vercel.app";
      headers["X-Title"] = "NACOS AKSU AI Assistant";
    }

    const aiRes = await fetch(apiUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model,
        messages: groqMessages,
        temperature: wantJson ? 0.3 : 0.55,
        max_tokens: 1800,
        ...(!useOpenRouter && wantJson ? { response_format: { type: "json_object" } } : {}),
      }),
    });

    if (!aiRes.ok) {
      const errText = await aiRes.text();
      console.error("AI API error:", aiRes.status, errText);
      return jsonResponse({ error: "AI service returned an error. Please try again." }, 502);
    }

    const aiData = await aiRes.json();
    const rawContent: string = aiData?.choices?.[0]?.message?.content ?? "";

    if (wantJson) {
      try {
        const cleaned = rawContent
          .trim()
          .replace(/^```(?:json)?\s*/i, "")
          .replace(/\s*```$/, "");
        const parsed = JSON.parse(cleaned);
        return jsonResponse({ mode, data: parsed });
      } catch {
        return jsonResponse({ error: "Could not parse structured study output.", raw: rawContent }, 500);
      }
    }

    return jsonResponse({ mode, reply: rawContent });
  } catch (error) {
    console.error("nacos-assistant error:", error);
    return jsonResponse(
      { error: error instanceof Error ? error.message : "Unexpected server error" },
      500
    );
  }
});

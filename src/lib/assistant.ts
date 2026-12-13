import { supabase } from "@/integrations/supabase/client";

export type AssistantMode = "chat" | "study_explain" | "study_flashcards" | "study_quiz";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface Flashcard {
  front: string;
  back: string;
  hint?: string;
  isVerbatim?: boolean;
}

export interface FlashcardDeckData {
  title: string;
  summary: string;
  flashcards: Flashcard[];
}

export interface StudyQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  isVerbatim?: boolean;
}

export interface StudyQuizData {
  title: string;
  questions: StudyQuizQuestion[];
}

export interface AssistantRequest {
  mode: AssistantMode;
  messages: ChatMessage[];
  courseId?: string;
  materialIds?: string[];
  customNotes?: string;
  verbatimMode?: boolean;
  realWorldScenarios?: boolean;
}

export interface AssistantResponse {
  mode: AssistantMode;
  reply?: string;
  data?: FlashcardDeckData | StudyQuizData;
  error?: string;
  setupRequired?: boolean;
}

/**
 * Invokes the `nacos-assistant` Supabase Edge Function and normalizes errors.
 */
export async function invokeNacosAssistant(payload: AssistantRequest): Promise<AssistantResponse> {
  const { data, error } = await supabase.functions.invoke<AssistantResponse>("nacos-assistant", {
    body: payload,
  });

  if (error) {
    // FunctionsHttpError may still contain a JSON body in context
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === "function") {
      try {
        const parsed = (await ctx.json()) as AssistantResponse;
        if (parsed?.error) {
          return parsed;
        }
      } catch {
        // fall through to generic message
      }
    }
    return {
      mode: payload.mode,
      error: error.message || "Unable to reach NACOS AI right now.",
    };
  }

  return data ?? { mode: payload.mode, error: "Empty response from NACOS AI." };
}

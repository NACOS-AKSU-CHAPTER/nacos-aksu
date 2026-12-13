import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BookOpen,
  Bot,
  CheckSquare,
  FileText,
  GraduationCap,
  Layers,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Upload,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import {
  invokeNacosAssistant,
  type AssistantMode,
  type ChatMessage,
  type FlashcardDeckData,
  type StudyQuizData,
} from "@/lib/assistant";
import { FlashcardDeck } from "@/components/assistant/FlashcardDeck";
import { StudyQuizCard } from "@/components/assistant/StudyQuizCard";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface CourseOption {
  id: string;
  code: string;
  title: string;
  level: string;
  semester: string;
}

interface MaterialOption {
  id: string;
  title: string;
  description: string | null;
}

const STARTER_PROMPTS = [
  "What is NACOS AKSU and how do I join?",
  "Who are the current NACOS AKSU executives?",
  "Teach me this course using a real-world scenario",
  "Drill me verbatim on my lecturer's definitions",
];

const Assistant = () => {
  const [searchParams] = useSearchParams();
  const initialCourseId = searchParams.get("course") || "";

  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId);
  const [materials, setMaterials] = useState<MaterialOption[]>([]);
  const [selectedMaterialIds, setSelectedMaterialIds] = useState<string[]>([]);

  const [customNotes, setCustomNotes] = useState("");
  const [realWorldScenarios, setRealWorldScenarios] = useState(true);
  const [verbatimMode, setVerbatimMode] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hi! I'm **NACOS AI**. Ask me anything about **NACOS AKSU**, or pick a course & material on the left to study with **real-world scenarios**, **flashcards**, **verbatim lecturer recall**, and an **end-of-session quiz**.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeDeck, setActiveDeck] = useState<FlashcardDeckData | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<StudyQuizData | null>(null);
  const [setupMissing, setSetupMissing] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.title = "NACOS AI Study Assistant — NACOS AKSU";
    (async () => {
      const { data } = await supabase
        .from("courses")
        .select("id, code, title, level, semester")
        .order("code");
      setCourses((data ?? []) as CourseOption[]);
    })();
  }, []);

  useEffect(() => {
    if (!selectedCourseId || selectedCourseId === "none") {
      setMaterials([]);
      setSelectedMaterialIds([]);
      return;
    }

    (async () => {
      const { data } = await supabase
        .from("course_materials")
        .select("id, title, description")
        .eq("course_id", selectedCourseId)
        .order("created_at", { ascending: false });
      const list = (data ?? []) as MaterialOption[];
      setMaterials(list);
      setSelectedMaterialIds(list.map((m) => m.id));
    })();
  }, [selectedCourseId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const toggleMaterial = (id: string) => {
    setSelectedMaterialIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Please upload a text/markdown file under 2 MB, or paste notes directly.");
      return;
    }
    try {
      const text = await file.text();
      setCustomNotes((prev) => (prev ? `${prev}\n\n${text}` : text).slice(0, 14_000));
      toast.success(`Loaded "${file.name}" into your study notes`);
    } catch {
      toast.error("Could not read that file. Try pasting the text directly.");
    } finally {
      e.target.value = "";
    }
  };

  const runAssistant = async (mode: AssistantMode, promptText?: string) => {
    const userContent = (promptText ?? input).trim();
    if (mode === "chat" && !userContent) return;

    const nextMessages: ChatMessage[] = userContent
      ? [...messages, { role: "user", content: userContent }]
      : messages;

    if (userContent) {
      setMessages(nextMessages);
      if (!promptText) setInput("");
    }

    setLoading(true);
    setSetupMissing(false);

    const res = await invokeNacosAssistant({
      mode,
      messages: nextMessages,
      courseId: selectedCourseId && selectedCourseId !== "none" ? selectedCourseId : undefined,
      materialIds: selectedMaterialIds.length > 0 ? selectedMaterialIds : undefined,
      customNotes: customNotes.trim() || undefined,
      verbatimMode,
      realWorldScenarios,
    });

    setLoading(false);

    if (res.error) {
      if (res.setupRequired) {
        setSetupMissing(true);
      }
      toast.error(res.error);
      return;
    }

    if (mode === "study_flashcards" && res.data && "flashcards" in res.data) {
      setActiveDeck(res.data);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Generated **${res.data && "flashcards" in res.data ? res.data.flashcards.length : 0} flashcards** below! Flip through them, then take the end-of-session quiz when ready.`,
        },
      ]);
      return;
    }

    if (mode === "study_quiz" && res.data && "questions" in res.data) {
      setActiveQuiz(res.data);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Your **end-of-session quiz** is ready below. Give it a shot!",
        },
      ]);
      return;
    }

    if (res.reply) {
      setMessages((prev) => [...prev, { role: "assistant", content: res.reply! }]);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="AI Study & Campus Companion"
        title="NACOS AI Assistant"
        description="Ask anything about NACOS AKSU or study any course using real-world scenarios, flashcards, verbatim lecturer mode, and quizzes."
      />

      <section className="py-10 md:py-14">
        <div className="container mx-auto container-px">
          {setupMissing && (
            <Card className="mb-6 border-destructive/40 bg-destructive/5 p-4 text-sm">
              <p className="font-semibold text-destructive">OpenRouter API Key Required</p>
              <p className="text-muted-foreground mt-1">
                Deploy the <code className="font-mono">nacos-assistant</code> Edge Function and set{" "}
                <code className="font-mono">OPENROUTER_API_KEY</code> in Supabase secrets (`npx supabase secrets set OPENROUTER_API_KEY=...`).
              </p>
            </Card>
          )}

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left Study Setup Panel */}
            <Card className="lg:col-span-4 p-5 border-border shadow-card-soft space-y-5 lg:sticky lg:top-20">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base">Study Context</h2>
                  <p className="text-xs text-muted-foreground">Optional — pick a course or paste notes</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Course
                </Label>
                <Select value={selectedCourseId || "none"} onValueChange={setSelectedCourseId}>
                  <SelectTrigger>
                    <SelectValue placeholder="General NACOS Q&A (no course)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">General NACOS Q&A (no course)</SelectItem>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.code} — {c.title} ({c.level}L)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {materials.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Course Materials ({selectedMaterialIds.length}/{materials.length})
                  </Label>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {materials.map((m) => {
                      const checked = selectedMaterialIds.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => toggleMaterial(m.id)}
                          className={cn(
                            "w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center gap-2 transition-colors",
                            checked
                              ? "border-primary/40 bg-primary/5 text-foreground font-medium"
                              : "border-border text-muted-foreground hover:bg-secondary/50"
                          )}
                        >
                          <FileText className="h-3.5 w-3.5 shrink-0 text-accent" />
                          <span className="truncate">{m.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Lecturer Notes / Handout Text
                  </Label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <Upload className="h-3 w-3" /> Load .txt/.md
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.csv"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </div>
                <Textarea
                  rows={4}
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="Paste key definitions or paragraphs from your lecturer's handout here (especially helpful for Verbatim Mode)..."
                  className="text-xs resize-none"
                />
              </div>

              <div className="space-y-3 pt-1 border-t border-border/60">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Label htmlFor="scenarios-toggle" className="text-sm font-medium cursor-pointer">
                      Real-World Scenarios
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Teach with practical computing analogies
                    </p>
                  </div>
                  <Switch
                    id="scenarios-toggle"
                    checked={realWorldScenarios}
                    onCheckedChange={setRealWorldScenarios}
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Label htmlFor="verbatim-toggle" className="text-sm font-medium cursor-pointer">
                      Verbatim Lecturer Mode
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Preserve exact definitions & phrasing
                    </p>
                  </div>
                  <Switch
                    id="verbatim-toggle"
                    checked={verbatimMode}
                    onCheckedChange={setVerbatimMode}
                  />
                </div>
              </div>

              <div className="grid gap-2 pt-2 border-t border-border/60">
                <Button
                  type="button"
                  variant="default"
                  disabled={loading}
                  onClick={() =>
                    runAssistant(
                      "study_explain",
                      "Teach me this course/material step-by-step using real-world scenarios."
                    )
                  }
                  className="justify-start"
                >
                  <BookOpen className="h-4 w-4 mr-2" /> Explain with Scenarios
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={loading}
                  onClick={() => runAssistant("study_flashcards", "Generate flashcards for this course.")}
                  className="justify-start"
                >
                  <Layers className="h-4 w-4 mr-2" /> Generate Flashcards
                </Button>
                <Button
                  type="button"
                  variant="hero"
                  disabled={loading}
                  onClick={() => runAssistant("study_quiz", "Create an end-of-session quiz.")}
                  className="justify-start"
                >
                  <CheckSquare className="h-4 w-4 mr-2" /> Take End-of-Session Quiz
                </Button>
              </div>
            </Card>

            {/* Right Interactive Chat + Study Deck/Quiz Area */}
            <div className="lg:col-span-8 space-y-6">
              <Card className="border-border shadow-card-soft flex flex-col h-[540px]">
                <div className="px-5 py-3.5 border-b border-border/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bot className="h-5 w-5 text-accent" />
                    <span className="font-display font-semibold text-sm">NACOS AI Tutor</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {realWorldScenarios && (
                      <Badge variant="secondary" className="text-[11px]">
                        Scenarios On
                      </Badge>
                    )}
                    {verbatimMode && (
                      <Badge className="bg-primary text-primary-foreground text-[11px]">
                        Verbatim Mode
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {messages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "flex gap-3",
                        msg.role === "user" ? "justify-end" : "justify-start"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap",
                          msg.role === "user"
                            ? "bg-primary text-primary-foreground rounded-br-sm"
                            : "bg-secondary/60 text-foreground rounded-bl-sm border border-border/50"
                        )}
                      >
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {loading && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin text-accent" />
                      Thinking...
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div className="px-4 py-2 border-t border-border/50 flex flex-wrap gap-1.5 bg-secondary/20">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={loading}
                      onClick={() => runAssistant("chat", prompt)}
                      className="text-[11px] px-2.5 py-1 rounded-full border border-border bg-background hover:border-accent hover:text-primary transition-colors"
                    >
                      <Sparkles className="h-3 w-3 inline mr-1 text-accent" />
                      {prompt}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runAssistant("chat");
                  }}
                  className="p-3 border-t border-border flex gap-2"
                >
                  <Textarea
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        runAssistant("chat");
                      }
                    }}
                    placeholder="Ask about NACOS AKSU, or ask to study a topic..."
                    className="min-h-[42px] max-h-28 resize-none text-sm"
                  />
                  <Button type="submit" variant="hero" disabled={loading || !input.trim()} className="shrink-0">
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </Card>

              {activeDeck && (
                <FlashcardDeck
                  deck={activeDeck}
                  onStartQuiz={() =>
                    runAssistant("study_quiz", "Quiz me on the flashcards I just studied.")
                  }
                />
              )}

              {activeQuiz && (
                <StudyQuizCard
                  quiz={activeQuiz}
                  onGenerateNew={() =>
                    runAssistant("study_quiz", "Generate a fresh set of quiz questions on this topic.")
                  }
                />
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Assistant;

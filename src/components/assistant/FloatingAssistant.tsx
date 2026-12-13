import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, Bot, Loader2, Send, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { invokeNacosAssistant, type ChatMessage } from "@/lib/assistant";
import { MarkdownMessage } from "@/components/assistant/MarkdownMessage";
import { cn } from "@/lib/utils";

const QUICK_ASKS = [
  "How do I join NACOS AKSU?",
  "Who are the current executives?",
  "What upcoming events are there?",
];

export const FloatingAssistant = () => {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hi! Ask me about **NACOS AKSU** or open the full **Study Workspace** for flashcards, real-world scenarios, verbatim lecturer mode, and quizzes.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open, loading]);

  // Hide floating widget on the dedicated /assistant page
  if (location.pathname === "/assistant") {
    return null;
  }

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    if (!textOverride) setInput("");
    setLoading(true);

    const res = await invokeNacosAssistant({
      mode: "chat",
      messages: nextMessages,
      realWorldScenarios: true,
    });

    setLoading(false);
    if (res.reply) {
      setMessages((prev) => [...prev, { role: "assistant", content: res.reply! }]);
    } else if (res.error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.setupRequired
            ? "NACOS AI needs `OPENROUTER_API_KEY` configured in Supabase Edge Function secrets before it can reply."
            : res.error!,
        },
      ]);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="w-[calc(100vw-2.5rem)] sm:w-[380px] h-[500px] rounded-2xl border border-border bg-background shadow-2xl flex flex-col overflow-hidden animate-page-enter">
          <div className="px-4 py-3 gradient-hero text-primary-foreground flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-primary-foreground/15 flex items-center justify-center">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <div className="font-display font-bold text-sm leading-tight">NACOS AI</div>
                <div className="text-[11px] opacity-80">Campus & Study Assistant</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close NACOS AI"
              className="h-8 w-8 rounded-lg hover:bg-primary-foreground/15 inline-flex items-center justify-center transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="px-3 py-2 border-b border-border bg-accent-soft/50 flex items-center justify-between gap-2">
            <span className="text-[11px] text-foreground font-medium">
              Need flashcards, verbatim mode, or a quiz?
            </span>
            <Button asChild variant="default" size="sm" className="h-7 px-2.5 text-[11px] rounded-full">
              <Link to="/assistant" onClick={() => setOpen(false)}>
                Study Workspace <ArrowUpRight className="h-3 w-3 ml-1" />
              </Link>
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed",
                    m.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-sm whitespace-pre-wrap"
                      : "bg-secondary/70 text-foreground rounded-bl-sm border border-border/50"
                  )}
                >
                  {m.role === "user" ? m.content : <MarkdownMessage content={m.content} />}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                Thinking...
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="px-3 py-1.5 border-t border-border/50 flex flex-wrap gap-1 bg-secondary/20">
            {QUICK_ASKS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(q)}
                className="text-[10px] px-2 py-1 rounded-full border border-border bg-background hover:border-accent transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 border-t border-border flex gap-2"
          >
            <Textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Ask NACOS AI..."
              className="min-h-[38px] max-h-24 resize-none text-xs"
            />
            <Button type="submit" size="icon" variant="hero" disabled={loading || !input.trim()} className="shrink-0 h-9 w-9">
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </div>
      )}

      <Button
        type="button"
        variant="hero"
        onClick={() => setOpen((prev) => !prev)}
        className="rounded-full h-12 px-5 shadow-lg hover:scale-105 transition-transform"
        aria-label="Open NACOS AI Assistant"
      >
        <Sparkles className="h-4 w-4 mr-2" />
        {open ? "Close AI" : "Ask NACOS AI"}
      </Button>
    </div>
  );
};

import { useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, Eye, Lightbulb, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { FlashcardDeckData } from "@/lib/assistant";

interface FlashcardDeckProps {
  deck: FlashcardDeckData;
  onStartQuiz?: () => void;
}

export const FlashcardDeck = ({ deck, onStartQuiz }: FlashcardDeckProps) => {
  const cards = deck.flashcards ?? [];
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [mastered, setMastered] = useState<Record<number, boolean>>({});

  if (cards.length === 0) return null;

  const current = cards[index];
  const masteredCount = Object.values(mastered).filter(Boolean).length;

  const goTo = (nextIdx: number) => {
    setIndex(nextIdx);
    setFlipped(false);
    setShowHint(false);
  };

  const markCard = (known: boolean) => {
    setMastered((prev) => ({ ...prev, [index]: known }));
    if (index < cards.length - 1) {
      goTo(index + 1);
    }
  };

  return (
    <Card className="p-5 md:p-6 border-border shadow-card-soft space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-display text-lg font-bold">{deck.title}</h3>
            {current.isVerbatim && (
              <Badge variant="secondary" className="text-[11px] font-semibold">
                Verbatim
              </Badge>
            )}
          </div>
          {deck.summary && <p className="text-xs text-muted-foreground mt-1">{deck.summary}</p>}
        </div>
        <div className="text-xs font-medium text-muted-foreground">
          Card {index + 1} / {cards.length} • {masteredCount} mastered
        </div>
      </div>

      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
        <div
          className="h-full bg-accent transition-all duration-300"
          style={{ width: `${((index + 1) / cards.length) * 100}%` }}
        />
      </div>

      <button
        type="button"
        onClick={() => setFlipped((prev) => !prev)}
        className={cn(
          "w-full min-h-[200px] rounded-xl border p-6 text-left flex flex-col justify-between transition-all duration-200 cursor-pointer",
          flipped
            ? "bg-accent-soft/60 border-accent/40"
            : "bg-secondary/40 border-border hover:border-primary/40"
        )}
      >
        <div className="flex items-center justify-between text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
          <span>{flipped ? "Answer" : "Prompt — Click to flip"}</span>
          <Eye className="h-3.5 w-3.5" />
        </div>

        <div className="my-4 text-base md:text-lg font-medium leading-relaxed text-foreground whitespace-pre-wrap">
          {flipped ? current.back : current.front}
        </div>

        <div className="text-xs text-muted-foreground">
          {flipped ? "Click to see prompt again" : "Try recalling before flipping"}
        </div>
      </button>

      {current.hint && (
        <div>
          {showHint ? (
            <div className="rounded-lg bg-secondary/60 px-3.5 py-2.5 text-xs text-muted-foreground flex items-start gap-2">
              <Lightbulb className="h-4 w-4 text-accent shrink-0 mt-0.5" />
              <span>{current.hint}</span>
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-muted-foreground"
              onClick={() => setShowHint(true)}
            >
              <Lightbulb className="h-3.5 w-3.5 mr-1" /> Show hint / analogy
            </Button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
          >
            <ChevronLeft className="h-4 w-4 mr-1" /> Prev
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={index === cards.length - 1}
            onClick={() => goTo(index + 1)}
          >
            Next <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={() => markCard(false)}>
            <RotateCcw className="h-3.5 w-3.5 mr-1" /> Review again
          </Button>
          <Button type="button" variant="default" size="sm" onClick={() => markCard(true)}>
            <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Got it
          </Button>
          {onStartQuiz && index === cards.length - 1 && (
            <Button type="button" variant="hero" size="sm" onClick={onStartQuiz}>
              <Sparkles className="h-3.5 w-3.5 mr-1" /> Take Quiz
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};

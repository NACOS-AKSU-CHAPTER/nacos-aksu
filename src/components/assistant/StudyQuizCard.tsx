import { useState } from "react";
import { CheckCircle2, RefreshCw, Trophy, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { StudyQuizData } from "@/lib/assistant";

interface StudyQuizCardProps {
  quiz: StudyQuizData;
  onGenerateNew?: () => void;
}

export const StudyQuizCard = ({ quiz, onGenerateNew }: StudyQuizCardProps) => {
  const questions = quiz.questions ?? [];
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  if (questions.length === 0) return null;

  const answeredCount = Object.keys(answers).length;
  const score = questions.reduce(
    (acc, q, idx) => (answers[idx] === q.correctIndex ? acc + 1 : acc),
    0
  );

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <Card className="p-5 md:p-6 border-border shadow-card-soft space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold">{quiz.title}</h3>
          <p className="text-xs text-muted-foreground">
            {questions.length} questions • Select your answers and submit to grade
          </p>
        </div>
        {submitted && (
          <Badge className="bg-primary text-primary-foreground px-3 py-1 text-xs">
            <Trophy className="h-3.5 w-3.5 mr-1.5" />
            Score: {score} / {questions.length}
          </Badge>
        )}
      </div>

      <div className="space-y-5">
        {questions.map((q, qIdx) => {
          const selected = answers[qIdx];
          return (
            <div key={qIdx} className="rounded-xl border border-border p-4 space-y-3 bg-card">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold leading-snug">
                  {qIdx + 1}. {q.question}
                </p>
                {q.isVerbatim && (
                  <Badge variant="secondary" className="text-[10px] shrink-0">
                    Verbatim
                  </Badge>
                )}
              </div>

              <div className="grid gap-2">
                {q.options.map((opt, optIdx) => {
                  const isSelected = selected === optIdx;
                  const isCorrect = q.correctIndex === optIdx;

                  let stateClass = "border-border hover:bg-secondary/60";
                  if (submitted) {
                    if (isCorrect) {
                      stateClass = "border-accent bg-accent-soft text-foreground font-medium";
                    } else if (isSelected && !isCorrect) {
                      stateClass = "border-destructive bg-destructive/10 text-destructive";
                    }
                  } else if (isSelected) {
                    stateClass = "border-primary bg-primary/10 text-primary font-medium";
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                      className={cn(
                        "w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition-colors flex items-center justify-between gap-2",
                        stateClass
                      )}
                    >
                      <span>{opt}</span>
                      {submitted && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 text-accent shrink-0" />
                      )}
                      {submitted && isSelected && !isCorrect && (
                        <XCircle className="h-4 w-4 text-destructive shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {submitted && q.explanation && (
                <div className="rounded-lg bg-secondary/60 px-3 py-2 text-xs text-muted-foreground leading-relaxed">
                  <span className="font-semibold text-foreground">Explanation: </span>
                  {q.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {!submitted ? (
          <Button
            type="button"
            variant="hero"
            disabled={answeredCount < questions.length}
            onClick={() => setSubmitted(true)}
          >
            Submit Quiz ({answeredCount}/{questions.length} answered)
          </Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleReset}>
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Retake
            </Button>
            {onGenerateNew && (
              <Button type="button" variant="hero" size="sm" onClick={onGenerateNew}>
                Generate Fresh Quiz
              </Button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};

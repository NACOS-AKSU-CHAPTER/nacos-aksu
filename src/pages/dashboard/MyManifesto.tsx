import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Loader2,
  Plus,
  Share2,
  Trash2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  getManifestoProgress,
  type ManifestoPillar,
  type PillarStatus,
} from "@/lib/manifestos";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const STATUS_OPTIONS: Array<{ value: PillarStatus; label: string; icon: typeof Circle }> = [
  { value: "planned", label: "Planned", icon: Circle },
  { value: "in_progress", label: "In Progress", icon: Clock },
  { value: "completed", label: "Done", icon: CheckCircle2 },
];

const MyManifesto = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [position, setPosition] = useState<string | null>(null);
  const [isApproved, setIsApproved] = useState(false);
  const [quote, setQuote] = useState("");
  const [vision, setVision] = useState("");
  const [pillars, setPillars] = useState<ManifestoPillar[]>([]);

  useEffect(() => {
    document.title = "My Manifesto & Portfolio — Dashboard";
    if (!user) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, position, is_approved, manifesto_quote, manifesto_vision, manifesto_pillars")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        toast.error(error.message || "Could not load manifesto");
      } else if (data) {
        setDisplayName(data.display_name ?? "");
        setPosition(data.position ?? null);
        setIsApproved(Boolean(data.is_approved));
        setQuote(data.manifesto_quote ?? "");
        setVision(data.manifesto_vision ?? "");
        const rawPillars = Array.isArray(data.manifesto_pillars)
          ? (data.manifesto_pillars as unknown as ManifestoPillar[])
          : [];
        setPillars(
          rawPillars.map((p) => ({
            title: p.title ?? "",
            description: p.description ?? "",
            status: p.status ?? "planned",
            impact: p.impact ?? "",
          }))
        );
      }
      setLoading(false);
    })();
  }, [user]);

  const progress = getManifestoProgress(pillars);

  const addPillar = () => {
    setPillars((prev) => [
      ...prev,
      { title: "", description: "", status: "planned", impact: "" },
    ]);
  };

  const updatePillar = (index: number, patch: Partial<ManifestoPillar>) => {
    setPillars((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  };

  const removePillar = (index: number) => {
    setPillars((prev) => prev.filter((_, i) => i !== index));
  };

  const saveManifesto = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const cleanedPillars = pillars
        .filter((p) => p.title.trim() || p.description.trim())
        .map((p) => ({
          title: p.title.trim(),
          description: p.description.trim(),
          status: p.status ?? "planned",
          impact: p.impact?.trim() || "",
        }));

      const { error } = await supabase
        .from("profiles")
        .update({
          manifesto_quote: quote.trim() || null,
          manifesto_vision: vision.trim() || null,
          manifesto_pillars: cleanedPillars as unknown as never,
        })
        .eq("user_id", user.id);

      if (error) throw error;
      setPillars(cleanedPillars);
      toast.success("Manifesto & portfolio saved");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to save manifesto";
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  };

  const copyPortfolioLink = async () => {
    if (!user) return;
    const url = `${window.location.origin}/executives/manifestos?exec=${user.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Public portfolio link copied");
    } catch {
      toast.error("Could not copy link");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold">My Manifesto &amp; Portfolio</h1>
          <p className="text-sm text-muted-foreground">
            Publish your full manifesto, tick off completed pledges, and build a verified leadership portfolio.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={copyPortfolioLink}>
            <Share2 className="h-4 w-4 mr-1.5" /> Copy Portfolio Link
          </Button>
          {user && isApproved && position && (
            <Button asChild variant="outline" size="sm">
              <Link to={`/executives/manifestos?exec=${user.id}`}>
                <ExternalLink className="h-4 w-4 mr-1.5" /> View Public
              </Link>
            </Button>
          )}
        </div>
      </div>

      {(!isApproved || !position) && (
        <Card className="border-amber-500/40 bg-amber-500/5 p-4 text-xs text-muted-foreground">
          You can draft and save your manifesto anytime. It will appear publicly on the{" "}
          <span className="font-medium text-foreground">Executive Manifestos</span> page once your
          executive position is set and approved by an admin.
        </Card>
      )}

      {/* Portfolio Progress Summary */}
      <Card>
        <CardContent className="pt-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold">
                {displayName || "Executive"} {position ? `• ${position}` : ""}
              </div>
              <div className="text-xs text-muted-foreground">
                {progress.completed} Done • {progress.inProgress} In Progress • {progress.planned} Planned
              </div>
            </div>
            <Badge className="bg-accent-soft text-primary border-0 font-semibold">
              {progress.percent}% Delivered
            </Badge>
          </div>
          <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Quote & Vision */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Vision &amp; Motto</CardTitle>
          <CardDescription>
            Introduce your core philosophy and what you set out to achieve in office.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="m-quote">Campaign Quote / Motto</Label>
            <Input
              id="m-quote"
              placeholder="e.g. Building a united, skill-driven, and transparent NACOS AKSU."
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="m-vision">Full Manifesto / Vision Statement</Label>
            <Textarea
              id="m-vision"
              rows={5}
              placeholder="Write your full vision, priorities, and commitment to NACOS AKSU students..."
              value={vision}
              onChange={(e) => setVision(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Action Pledges & Status Tracker */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <CardTitle className="text-lg">Pledges &amp; Delivery Tracker</CardTitle>
            <CardDescription>
              Add each promise or initiative and tick whether it is Planned, In Progress, or Done.
            </CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addPillar}>
            <Plus className="h-4 w-4 mr-1" /> Add Pledge
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {pillars.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground space-y-2">
              <p>No pledges added yet.</p>
              <Button type="button" variant="outline" size="sm" onClick={addPillar}>
                <Plus className="h-4 w-4 mr-1" /> Add your first pledge
              </Button>
            </div>
          ) : (
            pillars.map((pillar, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-border bg-secondary/25 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-accent">
                    PLEDGE {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {STATUS_OPTIONS.map((opt) => {
                      const active = (pillar.status ?? "planned") === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => updatePillar(idx, { status: opt.value })}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium border transition-colors",
                            active
                              ? opt.value === "completed"
                                ? "bg-accent text-accent-foreground border-accent"
                                : opt.value === "in_progress"
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-secondary text-foreground border-border"
                              : "bg-background text-muted-foreground border-border hover:text-foreground"
                          )}
                        >
                          <opt.icon className="h-3 w-3" />
                          {opt.label}
                        </button>
                      );
                    })}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:bg-destructive/10 ml-1"
                      onClick={() => removePillar(idx)}
                      aria-label="Remove pledge"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <Input
                  placeholder="Pillar / Pledge title (e.g. Host Departmental Hackathon)"
                  value={pillar.title}
                  onChange={(e) => updatePillar(idx, { title: e.target.value })}
                />

                <Textarea
                  rows={2}
                  placeholder="What does this pledge cover and how will students benefit?"
                  value={pillar.description}
                  onChange={(e) => updatePillar(idx, { description: e.target.value })}
                />

                <Input
                  placeholder="Impact / Evidence note (optional — e.g. Delivered in May with 140 attendees)"
                  value={pillar.impact ?? ""}
                  onChange={(e) => updatePillar(idx, { impact: e.target.value })}
                  className="text-xs"
                />
              </div>
            ))
          )}

          <div className="flex justify-end pt-2">
            <Button type="button" variant="hero" onClick={saveManifesto} disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Save Manifesto &amp; Portfolio
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MyManifesto;

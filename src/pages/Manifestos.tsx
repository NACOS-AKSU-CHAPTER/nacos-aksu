import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  FileText,
  Instagram,
  Linkedin,
  Loader2,
  Mail,
  MessageCircle,
  Quote,
  Search,
  Share2,
  Sparkles,
  Twitter,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import {
  getManifestoProgress,
  resolveExecutiveManifesto,
  sortExecutives,
  type ExecutiveWithManifesto,
  type PillarStatus,
} from "@/lib/manifestos";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const initials = (name: string | null) =>
  (name ?? "?")
    .split(" ")
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

type OfficeGroup = "all" | "core" | "tech_acad" | "ops" | "campus";

const OFFICE_FILTERS: Array<{ id: OfficeGroup; label: string }> = [
  { id: "all", label: "All Offices" },
  { id: "core", label: "Presidency & Sec." },
  { id: "tech_acad", label: "Software & Academics" },
  { id: "ops", label: "Finance & Info" },
  { id: "campus", label: "Welfare, Socials & Sports" },
];

function matchesOfficeGroup(position: string | null, group: OfficeGroup): boolean {
  if (group === "all") return true;
  const p = (position ?? "").toLowerCase();
  if (group === "core") {
    return p.includes("president") || p.includes("secretary") || p.includes("chairman") || p.includes("stakeholder");
  }
  if (group === "tech_acad") {
    return p.includes("software") || p.includes("tech") || p.includes("academic");
  }
  if (group === "ops") {
    return (
      p.includes("financ") ||
      p.includes("treasurer") ||
      p.includes("information") ||
      p.includes("pro") ||
      p.includes("p.r.o") ||
      p.includes("public")
    );
  }
  return p.includes("welfare") || p.includes("social") || p.includes("sport") || p.includes("women");
}

const StatusBadge = ({ status }: { status: PillarStatus }) => {
  if (status === "completed") {
    return (
      <Badge className="bg-accent-soft text-primary border-0 text-[10px] font-semibold gap-1">
        <CheckCircle2 className="h-3 w-3 text-accent" /> Done
      </Badge>
    );
  }
  if (status === "in_progress") {
    return (
      <Badge variant="secondary" className="text-[10px] font-semibold gap-1">
        <Clock className="h-3 w-3 text-amber-500" /> In Progress
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-[10px] text-muted-foreground gap-1">
      <Circle className="h-3 w-3" /> Planned
    </Badge>
  );
};

const Manifestos = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [list, setList] = useState<ExecutiveWithManifesto[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [officeGroup, setOfficeGroup] = useState<OfficeGroup>("all");
  const [selectedExec, setSelectedExec] = useState<ExecutiveWithManifesto | null>(null);

  useEffect(() => {
    document.title = "Executive Manifestos — NACOS AKSU";
    (async () => {
      const fullRes = await supabase
        .from("profiles")
        .select(
          "user_id, display_name, bio, position, photo_url, email_public, whatsapp, twitter, linkedin, instagram, display_order, manifesto_quote, manifesto_vision, manifesto_pillars"
        )
        .eq("is_approved", true)
        .not("position", "is", null);

      const data = fullRes.error
        ? []
        : ((fullRes.data ?? []) as unknown as ExecutiveWithManifesto[]);

      const published = data
        .filter((e) => resolveExecutiveManifesto(e) !== null)
        .sort(sortExecutives);

      setList(published);
      setLoading(false);

      const execParam = searchParams.get("exec");
      if (execParam) {
        const found = published.find((e) => e.user_id === execParam);
        if (found) setSelectedExec(found);
      }
    })();
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter((e) => {
      if (!matchesOfficeGroup(e.position, officeGroup)) return false;
      if (!q) return true;
      const m = resolveExecutiveManifesto(e);
      if (!m) return false;
      return (
        (e.display_name ?? "").toLowerCase().includes(q) ||
        (e.position ?? "").toLowerCase().includes(q) ||
        m.quote.toLowerCase().includes(q) ||
        m.vision.toLowerCase().includes(q) ||
        m.pillars.some(
          (p) => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
        )
      );
    });
  }, [list, query, officeGroup]);

  const featuredTop = useMemo(() => {
    if (query.trim() || officeGroup !== "all") return [];
    return filtered.slice(0, 2);
  }, [filtered, query, officeGroup]);

  const remaining = useMemo(() => {
    if (featuredTop.length === 0) return filtered;
    const featuredIds = new Set(featuredTop.map((e) => e.user_id));
    return filtered.filter((e) => !featuredIds.has(e.user_id));
  }, [filtered, featuredTop]);

  const openModal = (exec: ExecutiveWithManifesto) => {
    setSelectedExec(exec);
    setSearchParams({ exec: exec.user_id }, { replace: true });
  };

  const closeModal = () => {
    setSelectedExec(null);
    if (searchParams.has("exec")) {
      setSearchParams({}, { replace: true });
    }
  };

  const copyPortfolioLink = async (userId: string) => {
    const url = `${window.location.origin}/executives/manifestos?exec=${userId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Portfolio link copied to clipboard");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const selectedManifesto = selectedExec ? resolveExecutiveManifesto(selectedExec) : null;
  const selectedProgress = selectedManifesto
    ? getManifestoProgress(selectedManifesto.pillars)
    : null;

  return (
    <>
      <PageHeader
        eyebrow="Leadership Blueprint & Accountability"
        title="Executive Manifestos"
        description="Published visions, action pledges, and live delivery progress from NACOS AKSU executives."
      />

      <section className="py-12 md:py-16">
        <div className="container mx-auto container-px space-y-10">
          {/* Filter & Search Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-border/70">
            <div className="flex flex-wrap items-center gap-1.5">
              {OFFICE_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setOfficeGroup(f.id)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full text-xs font-medium transition-all",
                    officeGroup === f.id
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-secondary/70 text-muted-foreground hover:text-foreground hover:bg-secondary"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 w-full lg:w-auto">
              <div className="relative flex-1 lg:w-72">
                <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search executive, office, or pledge..."
                  className="pl-9 h-9 text-sm rounded-full"
                />
              </div>
              <Button asChild variant="outline" size="sm" className="rounded-full shrink-0">
                <Link to="/executives">Board Directory</Link>
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : list.length === 0 ? (
            <Card className="p-12 text-center border-dashed space-y-3">
              <FileText className="h-10 w-10 mx-auto text-muted-foreground opacity-40" />
              <h2 className="font-display text-xl font-bold">No manifestos published yet</h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Executives can publish their manifesto and track completed pledges from{" "}
                <span className="font-medium text-foreground">Dashboard → My Manifesto</span>.
              </p>
            </Card>
          ) : filtered.length === 0 ? (
            <Card className="p-12 text-center border-dashed text-muted-foreground">
              No published manifestos match your filter.
            </Card>
          ) : (
            <>
              {/* Featured Top Leadership */}
              {featuredTop.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
                    <Sparkles className="h-3.5 w-3.5" /> Executive Leadership Spotlight
                  </div>
                  <div className="grid lg:grid-cols-2 gap-6">
                    {featuredTop.map((exec) => {
                      const m = resolveExecutiveManifesto(exec)!;
                      const prog = getManifestoProgress(m.pillars);
                      return (
                        <Card
                          key={exec.user_id}
                          className="p-6 md:p-7 border-border/80 shadow-card-soft hover:shadow-elegant transition-smooth flex flex-col justify-between bg-gradient-to-br from-card via-card to-accent-soft/20"
                        >
                          <div className="space-y-5">
                            <div className="flex items-center gap-4 min-w-0">
                              {exec.photo_url ? (
                                <img
                                  src={exec.photo_url}
                                  alt={exec.display_name ?? ""}
                                  className="h-16 w-16 rounded-2xl object-cover border border-border shrink-0 shadow-sm"
                                />
                              ) : (
                                <div className="h-16 w-16 rounded-2xl gradient-hero text-primary-foreground flex items-center justify-center font-display text-xl font-bold shrink-0">
                                  {initials(exec.display_name)}
                                </div>
                              )}
                              <div className="min-w-0">
                                <Badge className="bg-accent-soft text-primary border-0 text-[11px] font-semibold mb-1.5">
                                  {exec.position}
                                </Badge>
                                <h2 className="font-display text-xl font-bold truncate">
                                  {exec.display_name ?? "Executive"}
                                </h2>
                              </div>
                            </div>

                            {m.quote && (
                              <blockquote className="relative rounded-xl bg-secondary/60 border border-border/60 p-4">
                                <Quote className="h-4 w-4 text-accent mb-1.5" />
                                <p className="text-sm font-medium italic text-foreground leading-relaxed">
                                  "{m.quote}"
                                </p>
                              </blockquote>
                            )}

                            {m.vision && (
                              <div>
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                                  Core Vision
                                </div>
                                <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                                  {m.vision}
                                </p>
                              </div>
                            )}

                            {prog.total > 0 && (
                              <div className="space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-semibold uppercase tracking-wider text-muted-foreground text-[11px]">
                                    Delivery Progress
                                  </span>
                                  <span className="font-semibold text-primary">
                                    {prog.completed}/{prog.total} done ({prog.percent}%)
                                  </span>
                                </div>
                                <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                                  <div
                                    className="h-full bg-accent transition-all duration-300"
                                    style={{ width: `${prog.percent}%` }}
                                  />
                                </div>
                                <div className="grid gap-2 pt-1">
                                  {m.pillars.slice(0, 3).map((pillar, idx) => (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between gap-2.5 text-xs rounded-lg bg-background/80 border border-border/60 px-3 py-2"
                                    >
                                      <span className="font-medium text-foreground truncate">
                                        {pillar.title}
                                      </span>
                                      <StatusBadge status={pillar.status} />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="mt-6 pt-4 border-t border-border/60 flex items-center justify-between gap-2">
                            <span className="text-xs text-muted-foreground">
                              {prog.total} {prog.total === 1 ? "pledge" : "pledges"}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => openModal(exec)}
                              className="text-primary hover:text-accent font-semibold"
                            >
                              View Full Portfolio <ArrowRight className="h-3.5 w-3.5 ml-1" />
                            </Button>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Remaining Manifestos */}
              {remaining.length > 0 && (
                <div className="space-y-4">
                  {featuredTop.length > 0 && (
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground pt-2">
                      <Compass className="h-3.5 w-3.5 text-accent" /> Directorate &amp; Council Manifestos
                    </div>
                  )}
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {remaining.map((exec) => {
                      const m = resolveExecutiveManifesto(exec)!;
                      const prog = getManifestoProgress(m.pillars);
                      return (
                        <Card
                          key={exec.user_id}
                          className="p-6 border-border shadow-card-soft hover:shadow-elegant hover:-translate-y-0.5 transition-smooth flex flex-col justify-between"
                        >
                          <div className="space-y-4">
                            <div className="flex items-center gap-3.5">
                              {exec.photo_url ? (
                                <img
                                  src={exec.photo_url}
                                  alt={exec.display_name ?? ""}
                                  className="h-12 w-12 rounded-xl object-cover border border-border shrink-0"
                                />
                              ) : (
                                <div className="h-12 w-12 rounded-xl gradient-hero text-primary-foreground flex items-center justify-center font-display text-base font-bold shrink-0">
                                  {initials(exec.display_name)}
                                </div>
                              )}
                              <div className="min-w-0">
                                <h3 className="font-display font-bold text-base truncate">
                                  {exec.display_name ?? "Executive"}
                                </h3>
                                <p className="text-xs font-medium text-accent truncate">
                                  {exec.position}
                                </p>
                              </div>
                            </div>

                            {m.quote && (
                              <p className="text-xs italic font-medium text-foreground/90 bg-secondary/50 rounded-lg px-3 py-2.5 border border-border/50 line-clamp-2">
                                "{m.quote}"
                              </p>
                            )}

                            {m.vision && (
                              <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
                                {m.vision}
                              </p>
                            )}

                            {prog.total > 0 && (
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                  <span>Progress</span>
                                  <span className="font-semibold text-primary">
                                    {prog.completed}/{prog.total} done
                                  </span>
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                                  <div
                                    className="h-full bg-accent transition-all duration-300"
                                    style={{ width: `${prog.percent}%` }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="mt-5 pt-3.5 border-t border-border/60 flex items-center justify-between">
                            <span className="text-[11px] text-muted-foreground">
                              {prog.total} {prog.total === 1 ? "pledge" : "pledges"}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => openModal(exec)}
                              className="h-8 px-2.5 text-xs font-semibold text-primary hover:text-accent"
                            >
                              View Portfolio <ArrowRight className="h-3.5 w-3.5 ml-1" />
                            </Button>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Full Manifesto & Portfolio Modal */}
      <Dialog open={!!selectedExec} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto p-6 md:p-8">
          {selectedExec && selectedManifesto && selectedProgress && (
            <div className="space-y-6">
              <DialogHeader>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    {selectedExec.photo_url ? (
                      <img
                        src={selectedExec.photo_url}
                        alt={selectedExec.display_name ?? ""}
                        className="h-16 w-16 rounded-2xl object-cover border border-border shrink-0"
                      />
                    ) : (
                      <div className="h-16 w-16 rounded-2xl gradient-hero text-primary-foreground flex items-center justify-center font-display text-xl font-bold shrink-0">
                        {initials(selectedExec.display_name)}
                      </div>
                    )}
                    <div>
                      <Badge className="bg-accent-soft text-primary border-0 text-xs font-semibold mb-1">
                        {selectedExec.position}
                      </Badge>
                      <DialogTitle className="font-display text-2xl font-bold">
                        {selectedExec.display_name ?? "Executive"}
                      </DialogTitle>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => copyPortfolioLink(selectedExec.user_id)}
                    className="rounded-full"
                  >
                    <Share2 className="h-3.5 w-3.5 mr-1.5" /> Share Portfolio
                  </Button>
                </div>
              </DialogHeader>

              {selectedManifesto.quote && (
                <blockquote className="rounded-xl gradient-hero text-primary-foreground p-5">
                  <Quote className="h-5 w-5 text-accent mb-2" />
                  <p className="text-base font-medium italic leading-relaxed">
                    "{selectedManifesto.quote}"
                  </p>
                </blockquote>
              )}

              {selectedManifesto.vision && (
                <div className="space-y-2">
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
                    Vision Statement
                  </h3>
                  <p className="text-sm md:text-base text-foreground leading-relaxed whitespace-pre-wrap">
                    {selectedManifesto.vision}
                  </p>
                </div>
              )}

              {selectedProgress.total > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
                      Pledges &amp; Delivery Tracker
                    </h3>
                    <span className="text-xs font-semibold text-primary">
                      {selectedProgress.completed} Done • {selectedProgress.inProgress} In Progress •{" "}
                      {selectedProgress.planned} Planned ({selectedProgress.percent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full bg-accent transition-all duration-300"
                      style={{ width: `${selectedProgress.percent}%` }}
                    />
                  </div>
                  <div className="space-y-3 pt-1">
                    {selectedManifesto.pillars.map((pillar, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-border bg-secondary/35 p-4 flex items-start gap-3.5"
                      >
                        <div className="h-7 w-7 rounded-lg bg-primary text-primary-foreground font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {String(idx + 1).padStart(2, "0")}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="font-display font-semibold text-sm text-foreground">
                              {pillar.title}
                            </h4>
                            <StatusBadge status={pillar.status} />
                          </div>
                          {pillar.description && (
                            <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">
                              {pillar.description}
                            </p>
                          )}
                          {pillar.impact && (
                            <p className="text-xs text-primary font-medium pt-1">
                              Impact: {pillar.impact}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(selectedExec.email_public ||
                selectedExec.whatsapp ||
                selectedExec.linkedin ||
                selectedExec.twitter ||
                selectedExec.instagram) && (
                <div className="pt-4 border-t border-border flex items-center justify-between flex-wrap gap-3">
                  <span className="text-xs font-medium text-muted-foreground">
                    Connect with {selectedExec.display_name?.split(" ")[0] || "Executive"}
                  </span>
                  <div className="flex items-center gap-1">
                    {selectedExec.email_public && (
                      <Button asChild variant="ghost" size="icon" className="h-9 w-9 rounded-full">
                        <a href={`mailto:${selectedExec.email_public}`} aria-label="Email">
                          <Mail className="h-4 w-4" />
                        </a>
                      </Button>
                    )}
                    {selectedExec.whatsapp && (
                      <Button asChild variant="ghost" size="icon" className="h-9 w-9 rounded-full">
                        <a
                          href={`https://wa.me/${selectedExec.whatsapp.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="WhatsApp"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                      </Button>
                    )}
                    {selectedExec.linkedin && (
                      <Button asChild variant="ghost" size="icon" className="h-9 w-9 rounded-full">
                        <a href={selectedExec.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">
                          <Linkedin className="h-4 w-4" />
                        </a>
                      </Button>
                    )}
                    {selectedExec.twitter && (
                      <Button asChild variant="ghost" size="icon" className="h-9 w-9 rounded-full">
                        <a href={selectedExec.twitter} target="_blank" rel="noreferrer" aria-label="Twitter">
                          <Twitter className="h-4 w-4" />
                        </a>
                      </Button>
                    )}
                    {selectedExec.instagram && (
                      <Button asChild variant="ghost" size="icon" className="h-9 w-9 rounded-full">
                        <a href={selectedExec.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
                          <Instagram className="h-4 w-4" />
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Manifestos;

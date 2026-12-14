export type PillarStatus = "planned" | "in_progress" | "completed";

export interface ManifestoPillar {
  title: string;
  description: string;
  status?: PillarStatus;
  impact?: string;
}

export interface ExecutiveWithManifesto {
  user_id: string;
  display_name: string | null;
  bio: string | null;
  position: string | null;
  photo_url: string | null;
  email_public: string | null;
  whatsapp: string | null;
  twitter: string | null;
  linkedin: string | null;
  instagram: string | null;
  display_order: number;
  manifesto_quote: string | null;
  manifesto_vision: string | null;
  manifesto_pillars: ManifestoPillar[] | null;
}

export interface ResolvedManifesto {
  quote: string;
  vision: string;
  pillars: Array<ManifestoPillar & { status: PillarStatus }>;
}

export interface ManifestoProgress {
  total: number;
  completed: number;
  inProgress: number;
  planned: number;
  percent: number;
}

export const getPositionRank = (position: string | null): number => {
  if (!position) return 99;
  const pos = position.toLowerCase().trim();

  if (pos === "president") return 1;
  if (pos.includes("vice president")) return 2;
  if (pos.includes("stakeholder") || pos.includes("chairman")) return 3;
  if (pos.includes("software") || pos.includes("technology") || pos.includes("tech")) return 4;
  if (pos.includes("general secretary") || pos === "secretary") return 5;
  if (pos.includes("assistant general secretary") || pos.includes("assistant secretary")) return 6;
  if (pos.includes("financial secretary")) return 7;
  if (pos.includes("treasurer")) return 8;
  if (
    pos.includes("p.r.o") ||
    pos.includes("pro") ||
    pos.includes("public relations") ||
    pos.includes("information") ||
    pos.includes("publicity")
  )
    return 9;
  if (pos.includes("academic")) return 10;
  if (pos.includes("welfare")) return 11;
  if (pos.includes("social")) return 12;
  if (pos.includes("sports")) return 13;
  if (pos.includes("women")) return 14;

  return 20;
};

export const sortExecutives = <
  T extends { position: string | null; display_order: number; display_name: string | null }
>(
  a: T,
  b: T
) => {
  const rankA = getPositionRank(a.position);
  const rankB = getPositionRank(b.position);
  if (rankA !== rankB) return rankA - rankB;
  if (a.display_order !== b.display_order) return a.display_order - b.display_order;
  return (a.display_name ?? "").localeCompare(b.display_name ?? "");
};

/**
 * Returns the executive's published manifesto ONLY if they have actually entered one.
 * Returns null if no quote, vision, or pillars have been submitted yet.
 */
export function resolveExecutiveManifesto(
  exec: ExecutiveWithManifesto
): ResolvedManifesto | null {
  const pillars = Array.isArray(exec.manifesto_pillars)
    ? exec.manifesto_pillars
        .filter((p) => p && (p.title?.trim() || p.description?.trim()))
        .map((p) => ({
          title: p.title?.trim() ?? "",
          description: p.description?.trim() ?? "",
          status: (p.status ?? "planned") as PillarStatus,
          impact: p.impact?.trim() || undefined,
        }))
    : [];

  const quote = exec.manifesto_quote?.trim() ?? "";
  const vision = exec.manifesto_vision?.trim() ?? "";

  if (!quote && !vision && pillars.length === 0) {
    return null;
  }

  return { quote, vision, pillars };
}

export function getManifestoProgress(
  pillars: Array<{ status?: PillarStatus }>
): ManifestoProgress {
  const total = pillars.length;
  if (total === 0) {
    return { total: 0, completed: 0, inProgress: 0, planned: 0, percent: 0 };
  }
  const completed = pillars.filter((p) => p.status === "completed").length;
  const inProgress = pillars.filter((p) => p.status === "in_progress").length;
  const planned = total - completed - inProgress;
  return {
    total,
    completed,
    inProgress,
    planned,
    percent: Math.round((completed / total) * 100),
  };
}

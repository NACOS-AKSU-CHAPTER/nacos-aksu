export interface ManifestoPillar {
  title: string;
  description: string;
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
  pillars: ManifestoPillar[];
  isCustom: boolean;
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

const OFFICE_DEFAULTS: Array<{
  match: (pos: string) => boolean;
  quote: string;
  vision: string;
  pillars: ManifestoPillar[];
}> = [
  {
    match: (p) => p === "president",
    quote: "Building a united, skill-driven, and nationally competitive NACOS AKSU.",
    vision:
      "To position NACOS AKSU as a thriving hub of academic excellence, hands-on engineering, and student welfare where every computing student has a clear path from classroom theory to real-world impact.",
    pillars: [
      {
        title: "Industry-Ready Tech Culture",
        description:
          "Host flagship hackathons, engineering sprints, and alumni mentorship clinics that bridge campus learning with modern software careers.",
      },
      {
        title: "Transparent & Responsive Governance",
        description:
          "Maintain open communication with every level via the digital portal, town halls, and accountable project delivery.",
      },
      {
        title: "Academic & Welfare First",
        description:
          "Strengthen peer tutoring, curated study archives, and student advocacy across all levels (100L–400L).",
      },
    ],
  },
  {
    match: (p) => p.includes("vice president"),
    quote: "Empowering every chapter initiative with coordination, inclusion, and follow-through.",
    vision:
      "To support seamless executive coordination, champion student inclusion across all levels, and ensure every committee and directorate delivers measurable value to NACOS AKSU members.",
    pillars: [
      {
        title: "Cross-Directorate Synergy",
        description:
          "Coordinate academics, software, welfare, and media teams so events and student programs run smoothly on schedule.",
      },
      {
        title: "Freshman Onboarding & Mentorship",
        description:
          "Pair incoming 100-level students with senior mentors to ease their transition into computing at AKSU.",
      },
      {
        title: "Community Partnerships",
        description:
          "Build lasting relationships with tech communities, student chapters, and campus stakeholders.",
      },
    ],
  },
  {
    match: (p) => p.includes("software") || p.includes("tech"),
    quote: "Shipping real software that solves real departmental problems.",
    vision:
      "To cultivate a strong engineering culture inside NACOS AKSU by maintaining open departmental digital infrastructure, running practical coding workshops, and showcasing student-built projects.",
    pillars: [
      {
        title: "Digital Campus Infrastructure",
        description:
          "Maintain and continuously upgrade the NACOS AKSU portal, studies hub, AI study companion, and project archive.",
      },
      {
        title: "Hands-On Dev Workshops",
        description:
          "Run practical bootcamps covering Git, web engineering, AI/ML, and cloud deployment for beginners and builders.",
      },
      {
        title: "Open-Source Student Showcase",
        description:
          "Spotlight student projects and research in the departmental archive so builders gain visibility.",
      },
    ],
  },
  {
    match: (p) => p.includes("academic"),
    quote: "No computing student left behind — structured study, sharp mastery.",
    vision:
      "To elevate academic performance across 100L–400L through organized past-question banks, peer-led tutorials, and exam readiness sessions.",
    pillars: [
      {
        title: "Complete Course Material Bank",
        description:
          "Ensure up-to-date lecture notes, handouts, and past questions are accessible for every core course.",
      },
      {
        title: "Peer-Led Tutorials & Clinics",
        description:
          "Organize weekly problem-solving sessions for challenging programming, math, and theory courses.",
      },
      {
        title: "Quiz & Active Recall Culture",
        description:
          "Curate practice quizzes and study guides so students prepare early and confidently.",
      },
    ],
  },
  {
    match: (p) => p.includes("secretary"),
    quote: "Clarity in records, precision in communication, continuity in leadership.",
    vision:
      "To uphold accurate, transparent documentation of all executive resolutions, correspondence, and chapter milestones so NACOS AKSU operates with institutional memory.",
    pillars: [
      {
        title: "Digital Record Keeping",
        description:
          "Maintain organized minutes, member registries, and official departmental correspondence.",
      },
      {
        title: "Timely Official Notices",
        description:
          "Deliver clear, prompt circulars and updates on departmental schedules and meetings.",
      },
      {
        title: "Smooth Administrative Flow",
        description:
          "Support every directorate with structured planning and documentation.",
      },
    ],
  },
  {
    match: (p) => p.includes("financial") || p.includes("treasurer") || p.includes("finance"),
    quote: "Every naira accounted for, every student investment felt.",
    vision:
      "To ensure transparent budgeting, accountable dues management, and responsible resource allocation that directly funds student-centered programs.",
    pillars: [
      {
        title: "Transparent Financial Reporting",
        description:
          "Provide clear, verifiable records of chapter income, sponsorships, and project expenditures.",
      },
      {
        title: "Streamlined Dues & Receipts",
        description:
          "Simplify membership verification and record-keeping for all computing students.",
      },
      {
        title: "Impact-Driven Budgeting",
        description:
          "Prioritize spending on academic programs, tech events, and student welfare.",
      },
    ],
  },
  {
    match: (p) => p.includes("information") || p.includes("p.r.o") || p.includes("public"),
    quote: "Amplifying the NACOS AKSU story with creativity and clarity.",
    vision:
      "To keep every student informed, engaged, and proud of our department through timely announcements, compelling media coverage, and active digital presence.",
    pillars: [
      {
        title: "Real-Time Event & News Coverage",
        description:
          "Publish accurate updates, photo highlights, and recaps across the website and social channels.",
      },
      {
        title: "Brand & Media Excellence",
        description:
          "Produce clean visual campaigns for NACOS Week, workshops, and student spotlights.",
      },
      {
        title: "Student Feedback Loop",
        description:
          "Keep communication channels open so student questions and ideas reach the board quickly.",
      },
    ],
  },
  {
    match: (p) => p.includes("welfare"),
    quote: "A supportive department where every student feels seen and cared for.",
    vision:
      "To champion student well-being, fair representation, and a welcoming environment where computing students can thrive academically and personally.",
    pillars: [
      {
        title: "Responsive Student Advocacy",
        description:
          "Channel student concerns constructively through the suggestion box and executive-staff liaison.",
      },
      {
        title: "Supportive Campus Environment",
        description:
          "Coordinate orientation support, peer check-ins, and timely assistance for students in need.",
      },
      {
        title: "Inclusive Community Care",
        description:
          "Ensure events and departmental spaces remain accessible and welcoming to all.",
      },
    ],
  },
  {
    match: (p) => p.includes("social"),
    quote: "Building lifelong friendships beyond the code editor.",
    vision:
      "To create memorable, energizing social experiences — from NACOS Week to tech hangouts — that strengthen bonds across all levels.",
    pillars: [
      {
        title: "Flagship NACOS Week & Hangouts",
        description:
          "Curate engaging cultural, social, and networking events that bring computing students together.",
      },
      {
        title: "Healthy Work-Life Balance",
        description:
          "Give students spaces to unwind, connect, and collaborate outside lecture halls.",
      },
      {
        title: "Creative Student Showcases",
        description:
          "Celebrate student talent in music, design, gaming, and digital arts.",
      },
    ],
  },
  {
    match: (p) => p.includes("sport"),
    quote: "Sharp minds, active bodies — competing with pride and teamwork.",
    vision:
      "To build vibrant departmental sports participation, inter-faculty competitiveness, and team spirit across NACOS AKSU.",
    pillars: [
      {
        title: "Inter-Level & Faculty Tournaments",
        description:
          "Organize football, chess, e-sports, and track events that unite students across 100L–400L.",
      },
      {
        title: "Regular Training & Team Readiness",
        description:
          "Support departmental teams with structured practice schedules and kit coordination.",
      },
      {
        title: "Inclusivity in Athletics",
        description:
          "Create opportunities for both casual fitness and competitive sports.",
      },
    ],
  },
  {
    match: (p) => p.includes("women"),
    quote: "Championing women in computing to build, lead, and thrive.",
    vision:
      "To inspire, mentor, and expand opportunities for female computing students in engineering, research, and campus leadership.",
    pillars: [
      {
        title: "Women-in-Tech Mentorship",
        description:
          "Connect female students with industry mentors, alumni, and peer study circles.",
      },
      {
        title: "Leadership & Skill Workshops",
        description:
          "Host targeted technical and career-readiness sessions that build confidence and portfolio projects.",
      },
      {
        title: "Safe & Supportive Network",
        description:
          "Foster an encouraging community where every woman in computing feels empowered to lead.",
      },
    ],
  },
];

const FALLBACK_MANIFESTO = {
  quote: "Serving NACOS AKSU with dedication, integrity, and student-first action.",
  vision:
    "To work collaboratively with the executive board and student body to advance academic excellence, technical growth, and a stronger computing community at AKSU.",
  pillars: [
    {
      title: "Student-Centered Service",
      description: "Listen actively to student needs and deliver practical, timely solutions.",
    },
    {
      title: "Collaborative Execution",
      description: "Partner across directorates to make departmental programs impactful.",
    },
    {
      title: "Continuous Innovation",
      description: "Bring fresh ideas that help NACOS AKSU grow stronger each session.",
    },
  ],
};

export function resolveExecutiveManifesto(exec: ExecutiveWithManifesto): ResolvedManifesto {
  const customPillars = Array.isArray(exec.manifesto_pillars)
    ? exec.manifesto_pillars.filter((p) => p && (p.title?.trim() || p.description?.trim()))
    : [];

  const hasCustom =
    Boolean(exec.manifesto_quote?.trim()) ||
    Boolean(exec.manifesto_vision?.trim()) ||
    customPillars.length > 0;

  const pos = (exec.position ?? "").toLowerCase().trim();
  const matched = OFFICE_DEFAULTS.find((entry) => entry.match(pos)) ?? FALLBACK_MANIFESTO;

  return {
    quote: exec.manifesto_quote?.trim() || matched.quote,
    vision: exec.manifesto_vision?.trim() || matched.vision,
    pillars: customPillars.length > 0 ? customPillars : matched.pillars,
    isCustom: hasCustom,
  };
}

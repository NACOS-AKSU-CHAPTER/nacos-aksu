import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  UserPen,
  UserCheck,
  ChevronLeft,
  Calendar,
  BookOpen,
  Tag,
  Download,
  Building2,
  Layers,
  SlidersHorizontal,
  Loader2,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  fetchArchiveProject,
  fetchArchiveProjects,
  downloadArchivePdf,
  type ArchiveProject,
} from "@/lib/archiveApi";

interface InfoCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
}

const InfoCard = ({ icon: Icon, label, value }: InfoCardProps) => (
  <div className="border border-primary/30 rounded-lg p-3.5 bg-card">
    <div className="flex items-center gap-2 text-muted-foreground mb-1">
      <Icon size={13} />
      <span className="text-[10px] font-semibold uppercase tracking-widest">
        {label}
      </span>
    </div>
    <p className="text-sm font-semibold text-foreground">{value}</p>
  </div>
);

const ArchiveDetail = () => {
  const { id } = useParams<{ id: string }>();
  const searchRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [downloading, setDownloading] = useState(false);

  const {
    data: project,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["archive-project", id],
    queryFn: () => fetchArchiveProject(id!),
    enabled: Boolean(id),
  });

  useEffect(() => {
    document.title = project
      ? `${project.title} — Project Archive — NACOS AKSU`
      : "Project Details — Project Archive — NACOS AKSU";
  }, [project]);

  const { data: relatedData } = useQuery({
    queryKey: [
      "archive-projects",
      { department: project?.department, page: 1, per_page: 10 },
    ],
    queryFn: () =>
      fetchArchiveProjects({
        departments: project?.department ? [project.department] : [],
        page: 1,
        per_page: 10,
      }),
    enabled: Boolean(project?.department),
  });

  const related = (relatedData?.results ?? [])
    .filter((p) => p.id !== project?.id)
    .slice(0, 3);

  const handleRelatedClick = (item: ArchiveProject) => {
    navigate(`/archive/projects/${item.id}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    const value = searchRef.current?.value?.trim();
    if (!value) return;
    navigate(`/archive/results?q=${encodeURIComponent(value)}`);
  };

  const handleDownload = async () => {
    if (!project) return;
    setDownloading(true);
    try {
      await downloadArchivePdf(project);
    } catch (err) {
      toast.error((err as Error)?.message || "PDF not available for this project.");
    } finally {
      setDownloading(false);
    }
  };

  if (isLoading) {
    return (
      <section className="w-full max-w-3xl mx-auto px-4 py-12 space-y-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-6 bg-muted animate-pulse rounded" />
        ))}
      </section>
    );
  }

  if (isError || !project) {
    return (
      <section className="w-full max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">Project not found.</p>
        <button
          type="button"
          onClick={() => navigate("/archive/results")}
          className="mt-4 text-primary text-sm font-medium hover:underline"
        >
          Back to Archive
        </button>
      </section>
    );
  }

  return (
    <section className="w-full max-w-3xl mx-auto px-4 py-8 md:py-12">
      {/* Quick Search */}
      <form
        onSubmit={handleSearch}
        className="flex border border-border rounded-lg overflow-hidden bg-background shadow-sm focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary transition"
      >
        <input
          ref={searchRef}
          className="flex-1 pl-4 py-3 text-sm bg-transparent outline-none text-foreground placeholder:text-muted-foreground"
          type="text"
          placeholder="Search topic, student or supervisor"
        />
        <button
          type="button"
          onClick={() => navigate("/archive/filter")}
          className="py-3 px-3.5 border-l border-border text-muted-foreground hover:text-primary hover:bg-secondary/50 transition"
          title="Filter projects"
          aria-label="Filter projects"
        >
          <SlidersHorizontal size={18} />
        </button>
        <button
          type="submit"
          className="py-3 px-5 text-primary-foreground bg-primary hover:bg-primary/90 transition flex items-center justify-center"
          aria-label="Search"
        >
          <Search size={18} />
        </button>
      </form>

      {/* Back */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="flex items-center gap-1 mt-6 text-sm font-medium text-primary hover:opacity-75 transition"
      >
        <ChevronLeft size={16} />
        Back
      </button>

      {/* Department badge */}
      <div className="mt-4 mb-3">
        <span className="text-[11px] font-bold uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded">
          {project.department} · {project.year}
        </span>
      </div>

      {/* Title */}
      <h1 className="text-xl md:text-2xl font-bold font-display leading-snug mt-3 text-foreground">
        {project.title}
      </h1>

      {/* Meta pills */}
      <div className="flex flex-wrap gap-2 mt-5 text-xs">
        <span className="inline-flex gap-1.5 font-medium items-center bg-primary/90 text-primary-foreground px-3 py-1.5 rounded">
          <UserPen size={14} /> <span>{project.student}</span>
        </span>
        <span className="inline-flex gap-1.5 font-medium items-center bg-secondary text-secondary-foreground px-3 py-1.5 rounded">
          <UserCheck size={14} /> <span>{project.supervisor}</span>
        </span>
        <span className="inline-flex gap-1.5 font-medium items-center bg-secondary text-secondary-foreground px-3 py-1.5 rounded">
          <Calendar size={14} /> <span>{project.year}</span>
        </span>
      </div>

      <hr className="border-border my-6" />

      {/* Abstract */}
      <div>
        <div className="flex items-center gap-2 mb-3 text-foreground">
          <BookOpen size={16} className="text-primary" />
          <h2 className="font-bold text-sm uppercase tracking-widest">Abstract</h2>
        </div>
        <div className="whitespace-pre-line text-muted-foreground leading-relaxed text-sm md:text-base">
          {project.abstract}
        </div>
      </div>

      <hr className="border-border my-6" />

      {/* Keywords */}
      {project.keywords?.length > 0 && (
        <>
          <div>
            <div className="flex items-center gap-2 mb-3 text-foreground">
              <Tag size={16} className="text-primary" />
              <h2 className="font-bold text-sm uppercase tracking-widest">Keywords</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {project.keywords.map((kw) => (
                <span
                  key={kw}
                  className="text-xs px-3 py-1 rounded border border-primary/40 bg-secondary/40 font-medium text-foreground"
                >
                  {kw}
                </span>
              ))}
            </div>
          </div>
          <hr className="border-border my-6" />
        </>
      )}

      {/* Project Info */}
      <div>
        <div className="flex items-center gap-2 mb-3 text-foreground">
          <Layers size={16} className="text-primary" />
          <h2 className="font-bold text-sm uppercase tracking-widest">
            Project Information
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <InfoCard icon={Building2} label="Department" value={project.department} />
          <InfoCard icon={Calendar} label="Academic Year" value={project.academic_year} />
        </div>
      </div>

      {/* Download */}
      <button
        type="button"
        onClick={handleDownload}
        disabled={downloading}
        className="mt-6 w-full flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary/90 disabled:opacity-60 text-primary-foreground text-sm font-semibold py-3.5 px-6 transition"
      >
        {downloading ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Download size={16} />
        )}
        {downloading ? "Downloading PDF..." : "Download Full Project (PDF)"}
      </button>

      {/* Related */}
      {related.length > 0 && (
        <>
          <hr className="border-border my-8" />
          <div>
            <div className="flex items-center gap-2 mb-4 text-foreground">
              <BookOpen size={16} className="text-primary" />
              <h2 className="font-bold text-sm uppercase tracking-widest">
                Related Projects
              </h2>
            </div>
            <div className="space-y-3">
              {related.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleRelatedClick(item)}
                  className="border-l-4 border-primary px-4 py-3 rounded-r-md cursor-pointer hover:bg-primary/10 transition bg-card"
                >
                  <h3 className="text-sm font-semibold leading-snug font-display text-foreground">
                    {item.title}
                  </h3>
                  <div className="flex flex-wrap gap-2 mt-1.5 text-xs text-muted-foreground">
                    <span>{item.student}</span>
                    <span>·</span>
                    <span>{item.supervisor}</span>
                    <span>·</span>
                    <span>{item.year}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
};

export default ArchiveDetail;

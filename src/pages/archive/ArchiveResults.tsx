import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
  Search,
  UserPen,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  Calendar,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { fetchArchiveProjects, type ArchiveProject } from "@/lib/archiveApi";

const ITEMS_PER_PAGE = 5;

const ArchiveResults = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const query = searchParams.get("q") ?? "";
  const years = searchParams.getAll("year");
  const departments = searchParams.getAll("department");
  const supervisors = searchParams.getAll("supervisor");
  const currentPage = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const [inputValue, setInputValue] = useState(query);

  useEffect(() => {
    setInputValue(query);
  }, [query]);

  useEffect(() => {
    document.title = query
      ? `"${query}" — Project Archive — NACOS AKSU`
      : "Browse Projects — Project Archive — NACOS AKSU";
  }, [query]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentPage]);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["archive-projects", { q: query, years, departments, supervisors, page: currentPage }],
    queryFn: () =>
      fetchArchiveProjects({
        q: query,
        years,
        departments,
        supervisors,
        page: currentPage,
        per_page: ITEMS_PER_PAGE,
      }),
    placeholderData: keepPreviousData,
  });

  const projects = data?.results ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.total_pages ?? 1);
  const activeFilterCount = years.length + departments.length + supervisors.length;

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const next = new URLSearchParams();
    if (inputValue.trim()) next.set("q", inputValue.trim());
    setSearchParams(next);
  };

  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages) return;
    const next = new URLSearchParams(searchParams);
    next.set("page", String(page));
    setSearchParams(next);
  };

  const clearFilters = () => {
    const next = new URLSearchParams();
    if (query) next.set("q", query);
    setSearchParams(next);
  };

  const handleProjectClick = (item: ArchiveProject) => {
    navigate(`/archive/projects/${item.id}`);
  };

  const openFilterPage = () => {
    const filterParams = new URLSearchParams();
    years.forEach((y) => filterParams.append("year", y));
    departments.forEach((d) => filterParams.append("department", d));
    supervisors.forEach((s) => filterParams.append("supervisor", s));
    const qs = filterParams.toString();
    navigate(qs ? `/archive/filter?${qs}` : "/archive/filter");
  };

  return (
    <section className="w-full max-w-3xl mx-auto px-4 py-8 md:py-12">
      {/* Sub-header */}
      <div className="mb-6">
        <button
          type="button"
          onClick={() => navigate("/archive")}
          className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:opacity-75 transition mb-2"
        >
          <ChevronLeft size={16} />
          Archive Home
        </button>
        <h1 className="text-xl md:text-2xl font-bold font-display text-foreground">
          Final Year Project Archive
        </h1>
        <p className="text-xs md:text-sm text-muted-foreground">
          Faculty of Computing and Information Technology (AKSU)
        </p>
      </div>

      {/* Search bar */}
      <form
        onSubmit={handleSubmit}
        className="flex border border-border rounded-lg overflow-hidden bg-background shadow-sm focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary transition"
      >
        <input
          className="flex-1 pl-4 py-3 text-sm bg-transparent outline-none text-foreground placeholder:text-muted-foreground"
          type="text"
          placeholder="Search topic, student or supervisor"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
        />
        <button
          type="button"
          onClick={openFilterPage}
          className="relative py-3 px-3.5 border-l border-border text-muted-foreground hover:text-primary hover:bg-secondary/50 transition"
          title="Filter projects"
          aria-label="Filter projects"
        >
          <SlidersHorizontal size={18} />
          {activeFilterCount > 0 && (
            <span className="absolute top-1.5 right-1.5 h-4 min-w-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </button>
        <button
          type="submit"
          className="py-3 px-5 text-primary-foreground bg-primary hover:bg-primary/90 transition flex items-center justify-center"
          aria-label="Search"
        >
          <Search size={18} />
        </button>
      </form>

      {/* Active filters strip */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap items-center gap-2 mt-4">
          {years.map((y) => (
            <span key={`y-${y}`} className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium">
              Year: {y}
            </span>
          ))}
          {departments.map((d) => (
            <span key={`d-${d}`} className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium">
              {d}
            </span>
          ))}
          {supervisors.map((s) => (
            <span key={`s-${s}`} className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium">
              {s}
            </span>
          ))}
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition ml-1"
          >
            <X size={12} /> Clear filters
          </button>
        </div>
      )}

      {/* Result count */}
      <div className="py-4 mt-2 border-b border-border flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Matching Results:{" "}
          <span className="font-semibold text-foreground">{isLoading ? "..." : total}</span>
        </p>
        {totalPages > 1 && (
          <p className="text-xs text-muted-foreground">
            Page {currentPage} of {totalPages}
          </p>
        )}
      </div>

      {/* Results list */}
      <div className="mt-6 space-y-6">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="border-b border-border/60 pb-6 space-y-3">
              <div className="h-5 bg-muted animate-pulse rounded w-3/4" />
              <div className="h-4 bg-muted animate-pulse rounded w-full" />
              <div className="h-4 bg-muted animate-pulse rounded w-2/3" />
            </div>
          ))
        ) : isError ? (
          <div className="text-center py-12 px-4 border border-dashed border-destructive/30 rounded-lg bg-destructive/5">
            <p className="text-destructive font-medium text-sm">
              {(error as Error)?.message || "Failed to load results. Please try again."}
            </p>
          </div>
        ) : projects.length > 0 ? (
          projects.map((item) => (
            <article key={item.id} className="border-b border-border/60 pb-6">
              <div className="mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-widest text-primary bg-primary/10 px-2 py-0.5 rounded">
                  {item.department}
                </span>
              </div>
              <h2
                onClick={() => handleProjectClick(item)}
                className="font-bold cursor-pointer hover:text-primary transition text-base md:text-lg leading-snug font-display text-foreground"
              >
                {item.title}
              </h2>
              <p className="mt-2 text-muted-foreground text-sm leading-relaxed line-clamp-3">
                {item.abstract}
              </p>
              <div className="flex flex-wrap gap-2 mt-4 text-xs">
                <span className="inline-flex gap-1.5 font-medium items-center bg-primary/90 text-primary-foreground px-2.5 py-1.5 rounded">
                  <UserPen size={14} /> <span>{item.student}</span>
                </span>
                <span className="inline-flex gap-1.5 font-medium items-center bg-secondary text-secondary-foreground px-2.5 py-1.5 rounded">
                  <UserCheck size={14} /> <span>{item.supervisor}</span>
                </span>
                <span className="inline-flex gap-1.5 font-medium items-center bg-secondary text-secondary-foreground px-2.5 py-1.5 rounded">
                  <Calendar size={14} /> <span>{item.year}</span>
                </span>
              </div>
            </article>
          ))
        ) : (
          <div className="text-center text-muted-foreground py-12 border border-dashed border-border rounded-lg">
            No projects found matching your search.
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 pt-8">
          <button
            type="button"
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-2 rounded-md border border-border disabled:opacity-40 hover:bg-secondary transition"
            aria-label="Previous page"
          >
            <ChevronLeft size={18} />
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              type="button"
              key={page}
              onClick={() => goToPage(page)}
              className={`w-9 h-9 rounded-md border text-sm font-medium transition ${
                page === currentPage
                  ? "bg-primary text-primary-foreground border-primary hover:opacity-90"
                  : "border-border hover:bg-secondary text-foreground"
              }`}
            >
              {page}
            </button>
          ))}
          <button
            type="button"
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="p-2 rounded-md border border-border disabled:opacity-40 hover:bg-secondary transition"
            aria-label="Next page"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </section>
  );
};

export default ArchiveResults;

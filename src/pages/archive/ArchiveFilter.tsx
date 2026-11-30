import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, SlidersHorizontal } from "lucide-react";
import { fetchArchiveFilterOptions } from "@/lib/archiveApi";

interface FilterChipProps {
  label: string;
  selected: boolean;
  onClick: () => void;
}

const FilterChip = ({ label, selected, onClick }: FilterChipProps) => (
  <button
    type="button"
    onClick={onClick}
    className={`text-xs font-medium px-3.5 py-2 rounded-md border transition ${
      selected
        ? "bg-primary text-primary-foreground border-primary"
        : "bg-background text-foreground border-border hover:border-primary hover:text-primary"
    }`}
  >
    {label}
  </button>
);

const SkeletonChips = () => (
  <div className="flex flex-wrap gap-2">
    {Array.from({ length: 5 }).map((_, i) => (
      <div key={i} className="h-8 w-24 rounded-md bg-muted animate-pulse" />
    ))}
  </div>
);

const ArchiveFilter = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [selectedYears, setSelectedYears] = useState<string[]>(() => searchParams.getAll("year"));
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>(() =>
    searchParams.getAll("department")
  );
  const [selectedSupervisors, setSelectedSupervisors] = useState<string[]>(() =>
    searchParams.getAll("supervisor")
  );

  useEffect(() => {
    document.title = "Filter Projects — Project Archive — NACOS AKSU";
  }, []);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["archive-filter-options"],
    queryFn: fetchArchiveFilterOptions,
  });

  const years = data?.years ?? [];
  const departments = data?.departments ?? [];
  const supervisors = data?.supervisors ?? [];

  const toggle = (
    value: string,
    setList: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setList((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  };

  const clearAll = () => {
    setSelectedYears([]);
    setSelectedDepartments([]);
    setSelectedSupervisors([]);
  };

  const activeCount =
    selectedYears.length + selectedDepartments.length + selectedSupervisors.length;

  const handleApply = () => {
    const params = new URLSearchParams();
    selectedYears.forEach((y) => params.append("year", y));
    selectedDepartments.forEach((d) => params.append("department", d));
    selectedSupervisors.forEach((s) => params.append("supervisor", s));
    const qs = params.toString();
    navigate(qs ? `/archive/results?${qs}` : "/archive/results");
  };

  return (
    <section className="w-full max-w-3xl mx-auto px-4 py-8 md:py-12 pb-28">
      {/* Back + Clear */}
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm font-medium text-primary hover:opacity-75 transition"
        >
          <ChevronLeft size={16} />
          Back
        </button>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs font-medium text-muted-foreground hover:text-destructive transition"
          >
            Clear all ({activeCount})
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 mb-8">
        <SlidersHorizontal size={18} className="text-primary" />
        <h1 className="text-xl font-bold font-display text-foreground">Filter Projects</h1>
      </div>

      {isError ? (
        <div className="text-center py-10 px-4 border border-dashed border-destructive/30 rounded-lg bg-destructive/5 text-destructive text-sm">
          {(error as Error)?.message || "Failed to load filter options."}
        </div>
      ) : (
        <>
          {/* Year */}
          <div className="mb-8">
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
              Year
            </p>
            {isLoading ? (
              <SkeletonChips />
            ) : years.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {years.map((y) => (
                  <FilterChip
                    key={y}
                    label={y}
                    selected={selectedYears.includes(y)}
                    onClick={() => toggle(y, setSelectedYears)}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No years available yet.</p>
            )}
          </div>

          {/* Department */}
          <div className="mb-8">
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
              Department
            </p>
            {isLoading ? (
              <SkeletonChips />
            ) : departments.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {departments.map((d) => (
                  <FilterChip
                    key={d}
                    label={d}
                    selected={selectedDepartments.includes(d)}
                    onClick={() => toggle(d, setSelectedDepartments)}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No departments available yet.</p>
            )}
          </div>

          {/* Supervisor */}
          <div className="mb-8">
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
              Supervisor
            </p>
            {isLoading ? (
              <SkeletonChips />
            ) : supervisors.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {supervisors.map((s) => (
                  <FilterChip
                    key={s}
                    label={s}
                    selected={selectedSupervisors.includes(s)}
                    onClick={() => toggle(s, setSelectedSupervisors)}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No supervisors available yet.</p>
            )}
          </div>

          {/* Apply bar */}
          <div className="sticky bottom-4 pt-4">
            <button
              type="button"
              onClick={handleApply}
              className="w-full rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-semibold py-3.5 shadow-md transition"
            >
              {activeCount > 0
                ? `Show Results · ${activeCount} filter${activeCount > 1 ? "s" : ""} applied`
                : "Show All Results"}
            </button>
          </div>
        </>
      )}
    </section>
  );
};

export default ArchiveFilter;

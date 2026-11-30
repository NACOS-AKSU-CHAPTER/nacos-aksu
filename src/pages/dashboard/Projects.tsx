import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  FolderOpen,
  Building2,
  UserCheck,
  Calendar,
  PlusCircle,
  Search,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  UploadCloud,
  Tag,
  X,
  Save,
  ExternalLink,
  Loader2,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  fetchArchiveProjects,
  fetchArchiveFilterOptions,
  createArchiveProject,
  updateArchiveProject,
  deleteArchiveProject,
  type ArchiveProject,
  type ArchiveProjectInput,
} from "@/lib/archiveApi";

const ITEMS_PER_PAGE = 10;

const DEPARTMENTS = [
  "Computer Science",
  "Data Science",
  "Information Technology",
  "Cybersecurity",
  "Software Engineering",
  "Information Systems",
];

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 10 }, (_, i) => String(CURRENT_YEAR - i));

interface FormState {
  title: string;
  abstract: string;
  student: string;
  supervisor: string;
  department: string;
  year: string;
  academicYear: string;
  keywords: string[];
  pdfFile: File | null;
}

const emptyForm: FormState = {
  title: "",
  abstract: "",
  student: "",
  supervisor: "",
  department: "",
  year: "",
  academicYear: "",
  keywords: [],
  pdfFile: null,
};

const StatCard = ({
  icon: Icon,
  label,
  value,
  sub,
  loading,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  sub: string;
  loading: boolean;
}) => (
  <Card>
    <CardContent className="p-5 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
          <Icon size={15} className="text-primary" />
        </div>
      </div>
      {loading ? (
        <div className="h-8 w-16 bg-muted animate-pulse rounded" />
      ) : (
        <p className="text-2xl md:text-3xl font-bold font-display">{value}</p>
      )}
      <p className="text-xs text-muted-foreground">{sub}</p>
    </CardContent>
  </Card>
);

const DashboardProjects = () => {
  const queryClient = useQueryClient();

  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ArchiveProject | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [keywordInput, setKeywordInput] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [deleteTarget, setDeleteTarget] = useState<ArchiveProject | null>(null);

  useEffect(() => {
    document.title = "Project Archive — Dashboard";
  }, []);

  const { data: projectsData, isLoading: loadingProjects, isError, error } = useQuery({
    queryKey: ["dashboard-archive-projects", { q: query, page: currentPage }],
    queryFn: () =>
      fetchArchiveProjects({ q: query, page: currentPage, per_page: ITEMS_PER_PAGE }),
    placeholderData: keepPreviousData,
  });

  const { data: filterOptions, isLoading: loadingFilters } = useQuery({
    queryKey: ["archive-filter-options"],
    queryFn: fetchArchiveFilterOptions,
  });

  const projects = projectsData?.results ?? [];
  const total = projectsData?.total ?? 0;
  const totalPages = Math.max(1, projectsData?.total_pages ?? 1);

  const invalidateArchiveQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["dashboard-archive-projects"] });
    queryClient.invalidateQueries({ queryKey: ["archive-projects"] });
    queryClient.invalidateQueries({ queryKey: ["archive-filter-options"] });
  };

  const saveMutation = useMutation({
    mutationFn: async (input: ArchiveProjectInput) => {
      if (editingProject) {
        return updateArchiveProject(editingProject, input);
      }
      return createArchiveProject(input);
    },
    onSuccess: () => {
      invalidateArchiveQueries();
      if (editingProject) {
        queryClient.invalidateQueries({
          queryKey: ["archive-project", editingProject.id],
        });
      }
      toast.success(editingProject ? "Project updated" : "Project uploaded");
      setFormOpen(false);
      setEditingProject(null);
      setForm(emptyForm);
    },
    onError: (err) => {
      toast.error((err as Error)?.message || "Failed to save project");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteArchiveProject,
    onSuccess: () => {
      invalidateArchiveQueries();
      toast.success("Project deleted");
      setDeleteTarget(null);
    },
    onError: (err) => {
      toast.error((err as Error)?.message || "Failed to delete project");
    },
  });

  const openCreateModal = () => {
    setEditingProject(null);
    setForm(emptyForm);
    setKeywordInput("");
    setFormErrors({});
    setFormOpen(true);
  };

  const openEditModal = (project: ArchiveProject) => {
    setEditingProject(project);
    setForm({
      title: project.title ?? "",
      abstract: project.abstract ?? "",
      student: project.student ?? "",
      supervisor: project.supervisor ?? "",
      department: project.department ?? "",
      year: project.year ?? "",
      academicYear: project.academic_year ?? "",
      keywords: project.keywords ?? [],
      pdfFile: null,
    });
    setKeywordInput("");
    setFormErrors({});
    setFormOpen(true);
  };

  const addKeyword = () => {
    const kw = keywordInput.trim();
    if (!kw || form.keywords.includes(kw)) return;
    setForm((prev) => ({ ...prev, keywords: [...prev.keywords, kw] }));
    setKeywordInput("");
  };

  const removeKeyword = (kw: string) => {
    setForm((prev) => ({
      ...prev,
      keywords: prev.keywords.filter((k) => k !== kw),
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type !== "application/pdf") {
      setFormErrors((prev) => ({ ...prev, pdfFile: "Only PDF files are allowed." }));
      return;
    }
    setForm((prev) => ({ ...prev, pdfFile: file ?? null }));
    setFormErrors((prev) => ({ ...prev, pdfFile: "" }));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.title.trim()) errs.title = "Title is required.";
    if (!form.abstract.trim()) errs.abstract = "Abstract is required.";
    if (!form.student.trim()) errs.student = "Student name is required.";
    if (!form.supervisor.trim()) errs.supervisor = "Supervisor name is required.";
    if (!form.department) errs.department = "Department is required.";
    if (!form.year) errs.year = "Year is required.";
    if (!form.academicYear.trim()) errs.academicYear = "Academic year is required.";
    if (!editingProject && !form.pdfFile) errs.pdfFile = "Please upload the project PDF.";

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    saveMutation.mutate({
      title: form.title.trim(),
      abstract: form.abstract.trim(),
      student: form.student.trim(),
      supervisor: form.supervisor.trim(),
      department: form.department,
      year: form.year,
      academic_year: form.academicYear.trim(),
      keywords: form.keywords,
      pdfFile: form.pdfFile,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold">Project Archive</h1>
          <p className="text-sm text-muted-foreground">
            Upload, edit, and manage final year student projects.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/archive">
              <ExternalLink className="h-4 w-4 mr-1.5" />
              Public Archive
            </Link>
          </Button>
          <Button size="sm" onClick={openCreateModal}>
            <PlusCircle className="h-4 w-4 mr-1.5" />
            Upload Project
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          icon={FolderOpen}
          label="Total Projects"
          value={total}
          sub="Archived projects"
          loading={loadingProjects}
        />
        <StatCard
          icon={Building2}
          label="Departments"
          value={filterOptions?.departments?.length ?? 0}
          sub="Unique departments"
          loading={loadingFilters}
        />
        <StatCard
          icon={UserCheck}
          label="Supervisors"
          value={filterOptions?.supervisors?.length ?? 0}
          sub="Unique supervisors"
          loading={loadingFilters}
        />
        <StatCard
          icon={Calendar}
          label="Years Covered"
          value={filterOptions?.years?.length ?? 0}
          sub="Academic years"
          loading={loadingFilters}
        />
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search title, student or supervisor..."
          className="pl-9"
        />
      </div>

      {/* Error banner if migration hasn't been applied yet */}
      {isError && (
        <Card className="border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {(error as Error)?.message || "Failed to load archived projects."}
        </Card>
      )}

      {/* Projects table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left bg-muted/30">
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground w-10">
                  #
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Title
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground hidden md:table-cell">
                  Student
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground hidden lg:table-cell">
                  Supervisor
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground hidden md:table-cell">
                  Dept
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Year
                </th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loadingProjects ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="px-4 py-4">
                      <div className="h-4 bg-muted animate-pulse rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : projects.length > 0 ? (
                projects.map((project, idx) => (
                  <tr key={project.id} className="hover:bg-muted/30 transition">
                    <td className="px-4 py-3.5 text-muted-foreground text-xs">
                      {(currentPage - 1) * ITEMS_PER_PAGE + idx + 1}
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      <p className="font-semibold leading-snug line-clamp-2 text-xs md:text-sm">
                        {project.title}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground text-xs hidden md:table-cell whitespace-nowrap">
                      {project.student}
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground text-xs hidden lg:table-cell whitespace-nowrap">
                      {project.supervisor}
                    </td>
                    <td className="px-4 py-3.5 hidden md:table-cell">
                      <Badge variant="secondary" className="text-[10px] whitespace-nowrap">
                        {project.department}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground text-xs whitespace-nowrap">
                      {project.year}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => openEditModal(project)}
                          title="Edit project"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteTarget(project)}
                          title="Delete project"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                    No projects archived yet. Click "Upload Project" to add the first one.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <Button
              key={page}
              variant={page === currentPage ? "default" : "outline"}
              size="sm"
              className="h-9 w-9 p-0"
              onClick={() => setCurrentPage(page)}
            >
              {page}
            </Button>
          ))}
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Upload / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editingProject ? "Edit Project" : "Upload New Project"}
            </DialogTitle>
            <DialogDescription>
              {editingProject
                ? "Update the project metadata or replace its PDF."
                : "Fill in the details and attach the final year project PDF."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleFormSubmit} className="space-y-4 mt-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Project Title
              </label>
              <Input
                value={form.title}
                onChange={(e) => {
                  setForm((p) => ({ ...p, title: e.target.value }));
                  setFormErrors((p) => ({ ...p, title: "" }));
                }}
                placeholder="Full title of the project"
              />
              {formErrors.title && (
                <p className="text-xs text-destructive mt-1">{formErrors.title}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Abstract
              </label>
              <Textarea
                rows={5}
                value={form.abstract}
                onChange={(e) => {
                  setForm((p) => ({ ...p, abstract: e.target.value }));
                  setFormErrors((p) => ({ ...p, abstract: "" }));
                }}
                placeholder="Detailed abstract. Use double line breaks for multiple paragraphs."
              />
              {formErrors.abstract && (
                <p className="text-xs text-destructive mt-1">{formErrors.abstract}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Student Name
                </label>
                <Input
                  value={form.student}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, student: e.target.value }));
                    setFormErrors((p) => ({ ...p, student: "" }));
                  }}
                  placeholder="Full name"
                />
                {formErrors.student && (
                  <p className="text-xs text-destructive mt-1">{formErrors.student}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Supervisor
                </label>
                <Input
                  value={form.supervisor}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, supervisor: e.target.value }));
                    setFormErrors((p) => ({ ...p, supervisor: "" }));
                  }}
                  placeholder="e.g. Dr. John Doe"
                />
                {formErrors.supervisor && (
                  <p className="text-xs text-destructive mt-1">{formErrors.supervisor}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Department
                </label>
                <select
                  value={form.department}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, department: e.target.value }));
                    setFormErrors((p) => ({ ...p, department: "" }));
                  }}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Select...</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                {formErrors.department && (
                  <p className="text-xs text-destructive mt-1">{formErrors.department}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Year
                </label>
                <select
                  value={form.year}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, year: e.target.value }));
                    setFormErrors((p) => ({ ...p, year: "" }));
                  }}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Select...</option>
                  {YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                {formErrors.year && (
                  <p className="text-xs text-destructive mt-1">{formErrors.year}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Academic Year
                </label>
                <Input
                  value={form.academicYear}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, academicYear: e.target.value }));
                    setFormErrors((p) => ({ ...p, academicYear: "" }));
                  }}
                  placeholder="e.g. 2023/2024"
                />
                {formErrors.academicYear && (
                  <p className="text-xs text-destructive mt-1">{formErrors.academicYear}</p>
                )}
              </div>
            </div>

            {/* Keywords */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Keywords
              </label>
              <div className="flex gap-2">
                <Input
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addKeyword();
                    }
                  }}
                  placeholder="Type a keyword and press Enter"
                />
                <Button type="button" variant="secondary" onClick={addKeyword}>
                  <Tag className="h-4 w-4" />
                </Button>
              </div>
              {form.keywords.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {form.keywords.map((kw) => (
                    <Badge key={kw} variant="outline" className="gap-1 pr-1.5">
                      {kw}
                      <button
                        type="button"
                        onClick={() => removeKeyword(kw)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <X size={12} />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* PDF upload */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                {editingProject ? "Replace PDF (optional)" : "Project PDF"}
              </label>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-border hover:border-primary rounded-lg transition px-4 py-6 cursor-pointer bg-muted/30">
                <UploadCloud className="h-6 w-6 text-muted-foreground mb-1.5" />
                <span className="text-sm text-muted-foreground">
                  {form.pdfFile ? form.pdfFile.name : "Click to select a PDF file"}
                </span>
                <span className="text-xs text-muted-foreground/70 mt-0.5">PDF only</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
              {formErrors.pdfFile && (
                <p className="text-xs text-destructive mt-1">{formErrors.pdfFile}</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {editingProject ? "Save Changes" : "Upload Project"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">Delete Project?</DialogTitle>
            <DialogDescription className="line-clamp-2">
              {deleteTarget?.title}
            </DialogDescription>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">
            This will permanently remove the project and its PDF from the archive.
          </p>
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DashboardProjects;

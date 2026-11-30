import { supabase } from "@/integrations/supabase/client";

export interface ArchiveProject {
  id: string;
  title: string;
  abstract: string;
  student: string;
  supervisor: string;
  department: string;
  year: string;
  academic_year: string;
  keywords: string[];
  pdf_path: string | null;
  pdf_url: string | null;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaginatedArchiveProjects {
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
  results: ArchiveProject[];
}

export interface ArchiveFilterOptions {
  years: string[];
  departments: string[];
  supervisors: string[];
}

export interface ArchiveProjectInput {
  title: string;
  abstract: string;
  student: string;
  supervisor: string;
  department: string;
  year: string;
  academic_year: string;
  keywords: string[];
  pdfFile?: File | null;
}

const BUCKET = "projects";

function sanitizeSearchTerm(raw: string): string {
  // Strip PostgREST filter syntax characters (commas, parens) so .or() stays valid
  return raw.replace(/[,()]/g, " ").trim();
}

async function uploadProjectPdf(file: File): Promise<{ path: string; url: string }> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "pdf";
  if (ext !== "pdf" && file.type !== "application/pdf") {
    throw new Error("Only PDF files are accepted.");
  }
  const path = `${crypto.randomUUID()}.pdf`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: "application/pdf",
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { path, url: data.publicUrl };
}

async function removeProjectPdf(path: string | null | undefined): Promise<void> {
  if (!path) return;
  await supabase.storage.from(BUCKET).remove([path]).catch(() => {});
}

// ─── Public ───────────────────────────────────────────────────────────────────

export async function fetchArchiveProjects({
  q = "",
  years = [],
  departments = [],
  supervisors = [],
  page = 1,
  per_page = 5,
}: {
  q?: string;
  years?: string[];
  departments?: string[];
  supervisors?: string[];
  page?: number;
  per_page?: number;
} = {}): Promise<PaginatedArchiveProjects> {
  let query = supabase
    .from("archive_projects")
    .select("*", { count: "exact" });

  const term = sanitizeSearchTerm(q);
  if (term) {
    query = query.or(
      `title.ilike.%${term}%,student.ilike.%${term}%,supervisor.ilike.%${term}%`
    );
  }
  if (years.length > 0) {
    query = query.in("year", years);
  }
  if (departments.length > 0) {
    query = query.in("department", departments);
  }
  if (supervisors.length > 0) {
    query = query.in("supervisor", supervisors);
  }

  const from = (page - 1) * per_page;
  const to = from + per_page - 1;

  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) throw error;

  const total = count ?? 0;
  return {
    total,
    page,
    per_page,
    total_pages: Math.max(1, Math.ceil(total / per_page)),
    results: (data ?? []) as ArchiveProject[],
  };
}

export async function fetchArchiveProject(id: string): Promise<ArchiveProject> {
  const { data, error } = await supabase
    .from("archive_projects")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data as ArchiveProject;
}

export async function fetchArchiveFilterOptions(): Promise<ArchiveFilterOptions> {
  const { data, error } = await supabase
    .from("archive_projects")
    .select("year, department, supervisor");

  if (error) throw error;

  const rows = data ?? [];
  const years = Array.from(new Set(rows.map((r) => r.year).filter(Boolean))).sort((a, b) =>
    b.localeCompare(a)
  );
  const departments = Array.from(
    new Set(rows.map((r) => r.department).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));
  const supervisors = Array.from(
    new Set(rows.map((r) => r.supervisor).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  return { years, departments, supervisors };
}

export async function downloadArchivePdf(project: ArchiveProject): Promise<void> {
  let url = project.pdf_url;
  if (!url && project.pdf_path) {
    url = supabase.storage.from(BUCKET).getPublicUrl(project.pdf_path).data.publicUrl;
  }
  if (!url) {
    throw new Error("PDF not available for this project.");
  }

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to fetch PDF.");
    const blob = await res.blob();
    const objectUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    const safeName =
      project.title.replace(/[\\/:*?"<>|]/g, "").slice(0, 60).trim() ||
      `project-${project.id}`;
    link.setAttribute("download", `${safeName}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(objectUrl);
  } catch {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

// ─── Staff CRUD (uses NACOS Supabase auth) ────────────────────────────────────

export async function createArchiveProject(
  input: ArchiveProjectInput
): Promise<ArchiveProject> {
  if (!input.pdfFile) {
    throw new Error("Please upload the project PDF.");
  }

  const { path, url } = await uploadProjectPdf(input.pdfFile);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("archive_projects")
    .insert({
      title: input.title,
      abstract: input.abstract,
      student: input.student,
      supervisor: input.supervisor,
      department: input.department,
      year: input.year,
      academic_year: input.academic_year,
      keywords: input.keywords,
      pdf_path: path,
      pdf_url: url,
      uploaded_by: user?.id ?? null,
    })
    .select("*")
    .single();

  if (error) {
    await removeProjectPdf(path);
    throw error;
  }

  return data as ArchiveProject;
}

export async function updateArchiveProject(
  project: ArchiveProject,
  input: ArchiveProjectInput
): Promise<ArchiveProject> {
  let pdf_path = project.pdf_path;
  let pdf_url = project.pdf_url;
  let newUploadedPath: string | null = null;

  if (input.pdfFile) {
    const uploaded = await uploadProjectPdf(input.pdfFile);
    pdf_path = uploaded.path;
    pdf_url = uploaded.url;
    newUploadedPath = uploaded.path;
  }

  const { data, error } = await supabase
    .from("archive_projects")
    .update({
      title: input.title,
      abstract: input.abstract,
      student: input.student,
      supervisor: input.supervisor,
      department: input.department,
      year: input.year,
      academic_year: input.academic_year,
      keywords: input.keywords,
      pdf_path,
      pdf_url,
    })
    .eq("id", project.id)
    .select("*")
    .single();

  if (error) {
    if (newUploadedPath) {
      await removeProjectPdf(newUploadedPath);
    }
    throw error;
  }

  if (newUploadedPath && project.pdf_path) {
    await removeProjectPdf(project.pdf_path);
  }

  return data as ArchiveProject;
}

export async function deleteArchiveProject(project: ArchiveProject): Promise<void> {
  const { error } = await supabase
    .from("archive_projects")
    .delete()
    .eq("id", project.id);

  if (error) throw error;
  await removeProjectPdf(project.pdf_path);
}

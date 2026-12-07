import type { MDXInstance } from "astro";

interface ProjectMeta {
  title: string;
  area: string;
  order?: number;
  summary?: string;
  notes?: string;
  repo?: string;
  external?: string;
  collaborators?: string[];
  progress?: number | null;
  completed?: string;
  next?: string;
  publications?: string[];
  upcoming?: (string | { title: string; status?: string; url?: string })[];
}

const modules = import.meta.glob<MDXInstance<ProjectMeta>>("./*.mdx", { eager: true });
export const projects = Object.entries(modules).map(([path, module]) => {
  const slug = path.slice(2, -4);
  const meta = module.frontmatter;
  if (meta.collaborators != null && (!Array.isArray(meta.collaborators) ||
      meta.collaborators.some(name => typeof name !== "string" || !name.trim()))) {
    throw new Error(`Collaborators in ${path} must be a YAML list of names.`);
  }
  if (meta.progress != null && (!Number.isInteger(meta.progress) || meta.progress < 0 || meta.progress > 100)) {
    throw new Error("Project progress must be a whole percentage from 0 to 100 in " + path);
  }
  if (meta.upcoming != null && !Array.isArray(meta.upcoming)) {
    throw new Error(`Upcoming papers in ${path} must be a YAML list, one entry per paper.`);
  }
  const upcoming = (meta.upcoming ?? []).map(entry =>
    typeof entry === "string" ? { title: entry, status: "In preparation" } :
      { ...entry, status: entry.status ?? "In preparation" });
  return { ...meta, upcoming, slug, Content: module.Content };
});

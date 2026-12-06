import type { MDXInstance } from "astro";

interface ProjectMeta {
  title: string;
  area: string;
  summary?: string;
  ready?: boolean;
  notes?: string;
  external?: string;
  collaborators?: string[];
  progress?: number | null;
  completed?: string;
  next?: string;
  publications?: string[];
  upcoming?: { title: string; status: string; url?: string }[];
}

const modules = import.meta.glob<MDXInstance<ProjectMeta>>("./*.mdx", { eager: true });
const preview = import.meta.env.DEV || process.env.PREVIEW_DECKS === "1";
export const projects = Object.entries(modules).map(([path, module]) => {
  const slug = path.slice(2, -4);
  const meta = module.frontmatter;
  if (meta.progress != null && (!Number.isInteger(meta.progress) || meta.progress < 0 || meta.progress > 100)) {
    throw new Error("Project progress must be a whole percentage from 0 to 100 in " + path);
  }
  const showBody = Boolean(meta.ready || preview);
  return { ...meta, slug, Content: module.Content, showBody,
    listed: Boolean(showBody || meta.external || meta.notes || meta.publications?.length) };
});

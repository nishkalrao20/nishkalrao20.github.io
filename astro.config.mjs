import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import mdx from "@astrojs/mdx";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://nishkalrao20.github.io",
  base: "/",
  devToolbar: { enabled: false },
  redirects: {
    "/projects/bh-decoherence/notes": "/projects/bh-decoherence/",
    "/projects/imrct-tgr/notes": "/projects/imrct-tgr/",
    "/projects/nc-ringdown/notes": "/projects/nc-ringdown/",
    "/projects/overlapping-gw/notes": "/projects/overlapping-gw/",
    "/projects/quadratic-modes/notes": "/projects/quadratic-modes/",
    "/projects/quasi-local-horizons/notes": "/projects/quasi-local-horizons/",
    "/projects/roq-bns/notes": "/projects/roq_bns_report.pdf",
  },
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    mdx({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
    sitemap(),
  ],
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
  },
});

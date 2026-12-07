import type { MarkdownInstance } from "astro";
import type { Trip } from "../blogConfig";

interface EntryMeta {
  title: string;
  pubDate: string;
  description?: string;
  coverImage?: string;
  author?: string;
  categories?: string[];
}
const files = import.meta.glob<MarkdownInstance<EntryMeta>>("../contents/blog/*.md", { eager: true });
export const entries = Object.entries(files).map(([path, post]) => ({
  slug: path.slice(path.lastIndexOf("/") + 1, -3),
  ...post.frontmatter,
  Content: post.Content,
}));

export function entriesFor(trip: Trip) {
  // The configured itinerary breaks ties for posts published on the same date.
  return trip.postSlugs.flatMap(slug => entries.filter(entry => entry.slug === slug))
    .sort((a, b) => Date.parse(a.pubDate) - Date.parse(b.pubDate));
}

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
export function entryDate(value: string) {
  return dateFormat.format(new Date(value));
}

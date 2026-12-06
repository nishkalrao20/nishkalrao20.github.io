# Editing a project reading page

Each MDX file supplies one project. Its filename is the slug in `/projects/<slug>/`. Use the existing project as a starting point and run `npm run dev` to read the result.

## Project details

Set the title, research area and one-sentence summary in the frontmatter. Put collaborators in display order. The index links the whole row to the reading page. Notes and GitHub links appear inside. For a companion article already in `src/contents`, set `notes` to `/projects/<slug>/notes/`. GitHub defaults to the repository in the site configuration.

These fields are optional. The sample values show the format and do not represent an actual project.

```yaml
collaborators: []
progress: null
completed: ""
next: ""
publications: []
upcoming: []
```

Set `progress` to your estimate as a whole number from 0 to 100. A null value hides the indicator. Reported values colour the corresponding fraction of a waveform. Use `completed` and `next` for short descriptions of finished and remaining work. The reading page displays those descriptions when supplied.

Put your paper’s arXiv ID in `publications`. The page looks up its title and journal in the site's bibliography. For upcoming work, add an entry with a title, a status such as “In preparation”, and an optional public URL. The Relevant Work section appears only when it has entries.

## Reading sections

```mdx
import Section from "../components/ResearchSection.astro";

<Section id="geometry" title="The horizon geometry">
  Write the paragraph, then add your figure and its caption.
</Section>
```

Give each section a stable ID for direct links. Sections appear in document order. Include alt text for figures and check any light and dark variants.

## Review and publish

Local development and `PREVIEW_DECKS=1 npm run build` include draft bodies. The ordinary build includes the body when `ready: true`. A draft with notes or associated publications shows its title, summary, and resources in the ordinary build. A draft without either stays in preview until ready.

For a standalone exposition, set `external` to its URL and supply a title and area. It appears as a direct link in the index.

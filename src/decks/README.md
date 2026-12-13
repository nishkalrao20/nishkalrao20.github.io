# Editing a project reading page

Each MDX file supplies one project. Its filename is the slug in `/projects/<slug>/`. Use the existing project as a starting point and run `npm run dev` to read the result.

## Project details

Keep the project write-up and figures in its deck. Set the title, research area and one-sentence summary in the frontmatter. List names in display order under `collaborators`. The project index and each reading page use the same byline. An empty list leaves it blank until you add names. The index links the whole row to the reading page. Use `order` to set the listing position within the research area. Lower numbers appear first, followed by decks without an order. Use `notes` for a resource link on projects without a listed publication. Set `repo` to the URL for the GitHub button. Omit the field to hide the button.

These fields are optional. The sample values show the format and do not represent an actual project.

```yaml
collaborators:
  - "First collaborator"
  - "Second collaborator"
progress: null
completed: ""
next: ""
publications: []
upcoming:
  - "First paper title"
  - "Second paper title"
```

Set `progress` to your estimate as a whole number from 0 to 100. A null value hides the indicator. Reported values colour the corresponding fraction of a waveform. Use `completed` and `next` for short descriptions of finished and remaining work. The reading page displays those descriptions when supplied.

Put your paper’s arXiv ID in `publications`. The page looks up its title and journal in the site's bibliography. List upcoming titles on separate YAML list lines. For a custom status or link, use an entry with `title`, `status`, and optional `url`. The Relevant Work section appears only when it has entries.

## Reading sections

For upcoming projects, keep the deck body empty or include just the figures until the author supplies the write-up.

Store each project's images in `public/images/projects/<slug>/`, using the deck filename without `.mdx` as the slug. Name the index thumbnail `cover.jpg`, `cover.jpeg`, `cover.png`, or `cover.webp` (one per project). Put other figures beside it with descriptive names, pairing `-light` and `-dark` when needed. Reference them in the deck as `/images/projects/<slug>/<filename>`. The same cover can also appear as a figure.

```mdx
import Section from "../components/ResearchSection.astro";

<Section id="geometry" title="The horizon geometry">
  Write the paragraph, then add your figure and its caption.
</Section>
```

Give each section a stable ID for direct links. Sections appear in document order. Include alt text for figures and check any light and dark variants.

Every deck appears in the public project index. For a standalone exposition, set `external` to its URL and supply a title and area. It appears as a direct link in the index.

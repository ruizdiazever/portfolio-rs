# Design system

The portfolio is a reading-first personal site. It uses one typeface, a small
neutral palette, hairline structure and a single active state. The interface
follows the system color scheme and keeps a dark, Linear-like canvas as its dark
theme.

The visual owner is this file. The operational owner is [AGENTS.md](AGENTS.md).
The skill routing and review process are in
[docs/skills/SKILLS.md](docs/skills/SKILLS.md).

## Principles

1. **Reading first.** Type, measure and contrast carry the site. Decoration
   never competes with the work.
2. **Structure from hairlines.** Cards and panels use a 1px border and a surface
   shift. Content cards do not use shadows.
3. **One active state.** The selected filter and the primary action use paper
   white on dark and black on light. There is no yellow, acid lime or second
   accent.
4. **Interaction is explicit.** Content is reachable by a visible control.
   Nothing important exists only behind hover, and card notes are reached by a
   click or keyboard flip.
5. **Motion explains state.** Transitions are short, interruptible and
   removable. Reduced motion keeps the state change and drops the movement.
6. **The platform first.** Prefer native elements, system color scheme,
   `light-dark()`, native `<dialog>`, real buttons and links, and the browser's
   focus behavior.

## Color

The site follows the system color scheme by default. A light or dark override
is stored only when it differs from the system. Toggling back to the system
value removes the override. `color-scheme` is `light dark` on `:root`; the
`<meta name="color-scheme">` element is mapped back into CSS; tokens use
`light-dark()`.

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| `--background` | `#ffffff` | `#08090a` | Page canvas |
| `--foreground` | `#000000` | `#ffffff` | Headings and emphasis |
| `--card` | `#ffffff` | `#0f1011` | Cards and panels |
| `--card-foreground` | `#000000` | `#d0d6e0` | Body copy on cards |
| `--popover` | `#ffffff` | `#161718` | Dialogs and elevated surfaces |
| `--muted-foreground` | `#666666` | `#8a8f98` | Metadata and captions |
| `--border` | `rgb(0 0 0 / 12%)` | `#23252a` | Hairline borders |
| `--input` | `#767676` | `#62666d` | Form borders, at least 3:1 |
| `--primary` | `#000000` | `#ffffff` | Active filter and primary action |
| `--primary-foreground` | `#ffffff` | `#08090a` | Text on primary |
| `--secondary` | `#f1f1f1` | `#161718` | Badges and quiet fills |
| `--accent` | `#f1f1f1` | `#23252a` | Hover and selected surfaces |
| `--destructive` | semantic red | `#eb5757` | Errors only |

Content color is allowed in library covers, technology marks, the contribution
graph, the home avatar, the about portrait and the footer mascot, but it is
revealed on demand: these surfaces stay monochrome until hovered or focused.
Shape, position and the accessible name carry the meaning, so color is never the
only cue. UI chrome uses the tokens above. Do not add a colored hover, a gradient
behind UI text or a card shadow. The machine view is the deliberate exception:
it is dark only and its entrance runs in a transient green, then the document
settles to the neutral system.

Body and control pairs must meet their WCAG contrast ratio in both themes.
Muted text is for secondary metadata, not for body copy. State is never carried
by color alone.

## Typography

Inter Variable is loaded once through the Astro Fonts API. Use the Tailwind
scale in `frontend/src/styles/app.css`; do not add a second family or local
`@font-face` blocks. The raw agent document is the one place where the system
monospace stack is appropriate.

| Role | Size | Line height | Weight |
| --- | --- | --- | --- |
| Caption, metadata | 13px | 1.5 | 400 to 510 |
| Body, long form | 16px | 1.6 | 400 |
| Lead, intro | 18px | 1.5 | 400 |
| Card title | 18 to 20px | 1.4 | 510 |
| Subheading | 20 to 24px | 1.3 | 510 |
| Section title | 24 to 28px | 1.25 | 510 |
| Page title | 28 to 36px | 1.15 | 510 |

The reference for this restraint is [pheralb.dev](https://pheralb.dev/): 16px
body, 20px section headings, a 30 to 36px post title and no display size above
36px. The full study and the token table are in
[docs/typography.md](docs/typography.md). Keep page titles at or below 36px and
section titles at or below 28px.

Rules:

- Weights are 400, 510 and 590. Avoid 700 and 800.
- Display tracking is `-0.022em`; medium sizes use `-0.012em`; uppercase
  microcopy uses `0.08em` to `0.1em`.
- The scale steps at the layout breakpoints. Do not use a separate fluid display
  size for every viewport; it makes line breaks unpredictable.
- Enable `cv01` and `ss03`; use `font-variant-numeric: slashed-zero` and
  `tabular-nums` for counters, dates and table figures.
- Long-form copy is 60 to 75 characters per line: `max-w-measure` (35rem) for
  16px text and `max-w-lead` (42rem) for an 18px lead. Do not use `ch` for this;
  Inter's zero is wider than its average letter. Use `text-wrap: balance` on
  headings and `text-wrap: pretty` on paragraphs, never balance on body copy.
- Chinese uses the same scale with the system CJK fallback stack. Mixed
  direction values use `<bdi>` when needed.
- Keep control text at 12px or larger. Book microcopy is the deliberate lower
  exception at 11px; it is not a general UI size.
- Use typographic punctuation in copy: curly quotes and the ellipsis
  character. Code keeps straight punctuation.

## Layout and spacing

Use a 4px base with common steps of 8, 12, 16, 24, 32, 48 and 64px. The reading
column is 768px; the library may use 1024px with the header and footer matching
that width.

- Cards use 12px radii; buttons and inputs 6px; badges 4px; filters are pills.
- Content cards have no shadows. Use `border-border`, changing to
  `border-foreground/30` on hover or focus.
- One vertical rhythm: 64px between sections and from the last section to the
  footer's content, 24px from a section title to its content and between the
  blocks of the home intro, 32px from a page header to the page content. The
  parent stack sets the space with `gap`; sections carry no outer margins.
- Grids of content cards use a 24px gap and 16px of card padding.
- Keep the reading measure and section rhythm stable. Group with space first,
  then a surface, and only then a line.
- Keep text starts on shared axes across sections. A title and its metadata
  share the leading edge; actions align to the trailing edge.
- At 320px, content must reflow without clipping, horizontal page scroll or
  hidden actions. At 200% text scaling, the same applies.
- Use the supported breakpoints: 640, 768 and 1024px. The library uses one
  column on small screens, two at `md`, four at `lg`.
- The header is sticky. Its height is part of `scroll-padding-top`, so focused
  anchors are not hidden under it.
- Safe areas are respected on mobile with `env(safe-area-inset-*)`; the viewport
  opts into `viewport-fit=cover`.

## Components

### Header

Solid `background`, no blur. A two-line wordmark in 510 weight. Mobile controls
are 40px; desktop controls are 36px. The language, theme and machine view
controls are icon-only with accessible names, not visible labels. The language
control is a Morphicon between `中` and `A`, showing the target language; it
never uses a flag. It is 20px, `reducedMotion="user"` and same size as the theme
control.

Stateful header icons use Morphicons with Lucide icon data. The theme control
morphs `Sun` to `Moon`. It is 20px, `spring="snappy"`, and
`reducedMotion="user"`, so the OS preference is honored. The machine view
control is a static `Terminal` icon, not a stateful morph; the floating
Human/Machine switch inside the view carries the state.
The theme script switches with `set()` on initial paint and `morphTo()` after a
click or system change. The SVG is server-rendered, so there is no layout shift
while the custom element upgrades. Do not keep a second hand-drawn copy of these
states.

The header has no text links: the wordmark on the left, icons on the right. Work,
Writing and CV are linked from the footer.

### Daily tools

Hovering or focusing a tool moves only the arrow at the right: it leaves through
its corner and comes back from the other one, once, in 400ms. The logos stay
still. Reduced motion turns it off.

### Page header

Top-level section pages use one shared header, left aligned to the page's
content column. It carries the page's only `h1` at the editorial page size
(28/32/36px), an optional 18px lead at `max-w-lead`, and an optional
row for the page's actions or filters. The top offset is the same on every
section so the title lands in the same place when moving between pages. Titles
use `text-wrap: balance`; leads use `text-wrap: pretty`.

The Library is wider than the reading pages, so its header starts at the card
grid's leading edge rather than the 768px column. Filters sit in the header's
action row and share that edge. The Writing index carries its RSS link in the
same row.

Project pages keep the compact page title because they are subpages with a back
link and status above the title. Articles use the post title size on the same
axis and top offset, with one metadata row under the lead.

### Articles

`.article-body` in `app.css` owns the rhythm: 48px above a section, 12px under
its title, 16px between paragraphs, 24px after media and tables. Text keeps
the reading measure; media and tables take the full column. Every table sits in
`.table-scroll` (`ArticleTable.astro` for Astro and MDX). Do not style article
elements one by one.

### External links

An underline and a 14px `arrow-up-right` icon. Never the `↗` character, which
iOS can draw as an emoji. `arrow-right` is for links inside the site.

### Section links

A bordered card with a label, an arrow, one line of 13px metadata and a
miniature of the page it opens. The whole card is the link. Hover changes the
border and surface; focus uses the global ring; active presses to a subtle scale.

- About shows a print of the portrait, CV shows its first page,
  Contact shows a greeting in the three working languages and Library shows
  three covers. All of them share one top and right edge and are cut by the
  bottom of the card.
- Miniatures are grayscale and turn to color on hover or focus. The print
  and the sheet straighten, covers fan out and greetings rise, in 200ms. Reduced
  motion keeps the color and drops the movement.
- Miniatures are decorative: `aria-hidden`, empty `alt`, and their words are
  painted by CSS from `data-text`, so they never reach the link name or the
  Markdown version. Their microcopy goes below the 12px minimum, like a
  drawing of a page.
- Below 640px the miniature moves under the text.

### Questions

A native `<details>` accordion between hairlines, on the home and Contact pages.
Every question starts closed and `name` keeps at most one open at a time. Questions
are 18px `h3` headings, muted until open, hovered or focused; answers are in
first person at the reading measure and end in one link, left out when it points
to the current page. The plus turns into a minus and the answer slides in 180ms;
reduced motion makes both instant.

### CV page

Only the basics: a primary PDF download, then hairline-separated rows
with a 16px heading on the left and its content on the right. Below 768px the
heading sits on top. Responsibilities stay on the home page and in the PDF; do
not repeat them here.

The PDF is ink on white with the same hairlines: dates and labels hang on the
left, their text sits on the right. Section titles take a line of their own,
because applicant tracking systems find sections by it. It must stay on one A4
page, with real text in reading order.

### Back links

A text link with the `arrow-left` icon before the label, used to return to the
previous page or section. The label names the destination and the icon is
decorative. On hover the icon nudges 1.5px in the direction of travel, matching
the title arrows, and the unselected text brightens to the foreground.

### Writing cards

An article with a heading, description, view count, tag count and date. The
title is an `h3` on the home page and an `h2` on the Writing page. Metadata is
13px. Dates use `Intl.DateTimeFormat` and the active locale.

### Experience

A vertical rule with a dot per job joins the rows, from the first dot to the last.
The dot is decorative, opaque and centered on the company, and its fill marks the
current job. Rows sit between hairlines, in three columns from 768px: the company with the role
and dates, what the job was about, and its results as figures. The company is an
`h3`, and its link is external and clearly underlined. Figures are 32px over a
13px label, at most two per job, and only facts that can be backed up: a
number, or a word such as "Live". A job
without figures lets its text take the third column. Older jobs, with no
`summary` in `experiences.json`, take one line: company, role and dates. Below
768px the columns stack and the figures follow the text. Dates and figures are
`tabular-nums`.

### Project cards

A bordered card with a title, a three-line description, an optional repository link and a
technology row. Technology targets are at least 24px. The row stays on one line:
when the remaining marks do not fit they collapse into a `+N` count, and the
count names the hidden marks on hover and for screen readers. The full
description and stack live on the project page. Cards in a row share height
and keep their technology row on the same baseline; a trailing odd card stays
in the leading column. A project with `captures` in `projects.json` takes the
full width: text on the left and two overlapping captures cut by the bottom
edge, a wide one behind and an upright crop in front. Under 640px they sit below
the text. The captures are decorative, follow the same grayscale rule and part
by 4px on hover. Technology marks stay grayscale until the card is hovered or
contains focus, then show their brand color.

### Library card

The card is a 3D flip surface with perspective 1200px. The cover or game capsule
stays grayscale until the card is hovered or focused, then shows its color over
200ms. Book covers come from S3; Steam capsules load from Steam's CDN.

- Front: cover or capsule, title, creator, year, type and, for a game, a
  `Finished` tag. A small `FLIP` hint sits on the art and is decorative for
  assistive technology.
- Back: notes, title, creator, description and a two-column metadata grid. For a
  game, a link to its Steam store page follows the grid. It fills the same box
  as the front.
- Clicking the front, or pressing Enter or Space on the card control, flips it.
  The back contains a real `Flip back` control. No dialog opens.
- The hidden face is `inert`; the trigger reports
  `aria-pressed`. The focus ring is visible.
- Cards in a row share height. The back is scrollable if content exceeds the
  card; the overlay must not block that scroll.
- Reduced motion changes faces without the 3D rotation.

### Filter pills

Outlined, 14px, 510 weight, fully rounded. Inactive uses `border-border`;
active uses `bg-primary` and `text-primary-foreground`. No yellow. The Library
opens on Technical, the default URL is `?filter=technical`, and filtering is
reflected in the query string. The number of visible items is announced in a
polite status region.

### Contribution graph

A 53 week by 7 day GitHub-style calendar. Columns and month offsets come from
the data, never a fixed 51. Dates, totals and month labels use `Intl`. Months sit
above the grid; `Mon`, `Wed` and `Fri` sit to the left. Use 9px square cells with
a 3px gap and a fixed pitch so the graph keeps GitHub's rhythm instead of
stretching cells. The graph scrolls horizontally on narrow screens while the
weekday labels stay fixed; a fade and swipe cue make the overflow visible. A
`Less` to `More` legend sits under the grid, with the count documentation link
opposite it. The graph and the legend stay monochrome until the graph area is
hovered or focused, then reveal the green activity levels. The card uses its
content height; keep at least 24px between it and the section links below. The
GitHub profile link is at least 32px.

The activity overview below the grid is a shadcn-svelte `Collapsible`, closed by
default, with a 180ms slide that becomes instant under reduced motion. The
trigger includes a short public contribution count. The expanded panel holds
owner chips, the top repositories, a public-only note, four absolute counts and
a four-axis radar chart for commits, pull requests, issues and code review. The
panel stacks on mobile and uses a top-aligned two-column layout from `md`. Only
public GitHub data is available from the GraphQL token, so label it explicitly
and never infer private percentages from the calendar total.

### Tables

Organization and icon tables keep names on one line where they are compared,
but descriptions and long values wrap. Long values retain access to the full
string through a title or a detail surface. Empty results use a localized empty
state. Pagination, column visibility, sorting and filtering have text labels or
accessible names; menus are localized. The sort header icon is a 16px Morphicon
between `ChevronsUpDown`, `ArrowUp` and `ArrowDown`, with `reducedMotion="user"`.
Tables never force the page wider than the viewport; the table wrapper scrolls
if necessary.

### Not found

The page keeps the header and footer. Its board is a contribution grid that
spells 404, 43 by 17 cells and 21 by 19 below 640px, rendered by the server.
It follows the contribution graph's rule: neutral until hovered or played, then
green. Play, a left or right arrow or a sideways swipe starts Snake; up and down
only steer once a game is on, so they still scroll the page. Escape stops it.
Nothing moves until the reader starts it. The same page answers every unknown
address, so its copy never says why one is missing.

### Feedback dialog

Native `<dialog>` opened with `showModal()`, named with `aria-labelledby`, with
`autofocus` on the textarea, `closedby="any"` and a `::backdrop`. Do not add
`role="dialog"`, `aria-modal`, a focus trap or manual focus return. The page
behind is inert by the platform. The message field has a visible or
screen-reader label; the counter and error remain associated.

### Machine view

The machine view is a reader for the exact Markdown brief an agent receives. It
is the one deliberate departure from the neutral palette: dark only, with a
transient green entrance. The document itself settles to the neutral system.

- **Entry.** An icon-only Terminal button in the header uses the same 36/40px
  geometry and focus treatment as the theme control, with no visible label. It
  opens `?view=machine`; the old `?mode=agent` link canonicalizes to it and
  `?mode=human` returns to Human. `Shift+M` also toggles the view.
- **Layout.** The header, footer and human page are hidden. The main landmark
  shows a 720px mono column with 1px side rules from 640px up, 24px inset and a
  100svh minimum. The head carries the kicker, title, source URL, a one-sentence
  note, Copy as Markdown and the `agent.md` link. The body is the generated
  brief, one block per line, with white headings, neutral body copy and
  underlined URLs. Long URLs wrap.
- **Dark only.** The color-scheme meta becomes dark, the root gets `dark`, and
  both stay dark through system changes. On exit, restore the stored or system
  theme and sync the theme control. The theme and language controls are hidden.
- **Exit.** A floating Human/Machine switch, fixed bottom center with shadcn
  `Kbd` keycaps for `⇧M`, returns to the human page and restores focus to the
  header control. The switch is the only persistent chrome in the document.
- **Entrance.** On a URL entry or a switch to Machine, the head, the body, the
  copy action and the agent.md link enter in `--machine-signal` green. The body
  types its first screen with a block cursor and a green hairline under the
  head. When the first screen finishes, a green scanline sweeps the viewport:
  text ahead of its bright core stays green, and each line behind the core is
  left in its normal colour. The head also decodes as the core passes. The scan
  takes about a second, then the rest of the document is revealed. It stops
  after at most 2.4 seconds of typing, at the first screen or on scroll, touch,
  a key or a pointer; a skip goes straight to neutral without the scan.
  `prefers-reduced-motion` skips the whole entrance. The green only exists
  during the entrance and scan; it never becomes permanent text, links or
  controls.
- **Copy.** Copies the exact Markdown source rather than the rendered text and
  confirms in the button and a polite live region.
- **State.** `localStorage('portfolio-view')` and `?view=machine`, applied before
  first paint. The human view stays hidden from assistive technology; the
  machine view stays hidden when off.

The machine files and boundaries are documented in
[docs/agent-readiness.md](docs/agent-readiness.md).

### Toast and footer

Toasts follow the active theme and stay neutral. The footer mirrors the header
width, keeps the mascot and copyright readable, and respects the bottom safe
area. The mascot stays grayscale until its row is hovered, then shows its color.

## States

- **Hover:** only under `(hover: hover) and (pointer: fine)`. It is never the
  only way to reach content.
- **Focus:** global `:focus-visible` ring with a 2px foreground perimeter and
  offset. Do not remove it without an equivalent.
- **Active:** a short press scale or surface shift between 100 and 160ms.
- **Selected:** a surface or border change plus an accessible state attribute.
- **Disabled:** native `disabled`, reduced opacity and no press motion.
- **Loading:** keep the current context, disable duplicate submission and show
  a spinner or progress cue. Text loading states use an ellipsis.
- **Empty:** a localized message and a path forward. Never render a broken
  layout.
- **Error:** say what failed and what the reader can do next. Keep valid input.

## Motion

- UI transitions: 150 to 200ms with `--ease-out`.
- Book flip: 620ms with `cubic-bezier(0.34, 1.2, 0.64, 1)`.
- Use explicit transition properties, never `transition-all`.
- Animate `transform` and `opacity` for movement; colors use `ease`.
- Hover motion is gated; reduced motion keeps color and opacity and removes
  transforms, tilt and glare.
- Do not auto-rotate text. The header tagline is static.
- No motion on functional data while it is being read.

## Accessibility

- Native elements first: `<button>` for actions, `<a href>` for navigation,
  `<dialog>` for modals.
- Every control has an accessible name; icon-only controls use a localized
  label.
- Every pointer action has a keyboard path. Focus order follows DOM order.
- Focus is never hidden under the sticky header; `scroll-padding-top` covers it.
- Targets are at least 24px; primary mobile controls are 40px.
- The PIN field is one input drawn as six boxes (`ui/input-otp`). The active box
  carries the focus ring, only the last digit typed is readable, and the sixth
  digit submits. A wrong PIN clears the boxes and keeps the focus.
- Form fields have labels, error associations and a 3:1 boundary. Text inputs
  are at least 16px on mobile.
- Images have dimensions and meaningful alt text. Decorative icons are
  `aria-hidden`.
- Respect `prefers-reduced-motion` and 200% text scaling.
- Tables and the contribution graph have accessible summaries. An empty state
  is announced, not only drawn.

## Content and internationalization

- English and Chinese are native copy, not literal translations.
- No em dashes or en dashes in user-facing strings. Use commas, periods,
  colons, parentheses or a semicolon.
- Buttons are verb-first. Links describe their destination. Errors name a
  recovery.
- Use one vocabulary for an object across the site.
- Dates and numbers use `Intl`. Counters use plural rules, not string
  concatenation.
- Keep strings whole for translation; do not assemble sentences from
  fragments.

## Implementation

- Tokens live in `frontend/src/styles/app.css`; components consume semantic
  tokens and avoid literal UI colors.
- `light-dark()` and the color-scheme meta own theming. Do not add a second
  theme switch mechanism.
- The native `<dialog>` owns modal behavior; do not rebuild a focus trap.
- Use the project's Tailwind scale and existing component primitives. Do not
  add a second component library.
- Only keep reachable UI modules. Do not add a dependency no reachable file
  imports.
- Run the review in [docs/skills/SKILLS.md](docs/skills/SKILLS.md) before
  claiming a UI change is verified.
- Agent files and JSON-LD are data, not decoration. Keep them in sync with the
  page data and keep `docs/agent-readiness.md` current.
- Do not add an A2A or MCP surface without a real callable service.

## Review checklist

For every UI change, inspect the actual page in both themes:

- 1440px, a narrow layout and 320px; 200% text scaling.
- Long and wrapping content, one item, empty and error states.
- Hover, focus, active, disabled, loading and selected states, where affected.
- Shared component consumers, not only the edited surface.
- The full page composition, not only the isolated component.
- The keyboard path, accessible names and focus visibility.
- Machine view at 320px and 200%, dark in both system themes, with the human
  view hidden, the document readable and the floating switch and copy action
  reachable.
- No clipped content, hidden action, horizontal page scroll or overlapping
  label.
- No state carried by color or motion alone.
- No unverified claim: report what was inspected and what was not.

The DeepSeek Harness UI workflow and review cookbook are the source of the
evidence requirements:

- [UI development workflow](https://github.com/deepseek-ai/deepseek-harness/blob/master/.agents/skills/dsh-client-ui-ux/SKILL.md)
- [Review cookbook](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/cookbook/reviewing-ui-design.md)
- [UI design principles](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/ui-design-review-cases.md)

## Don'ts

- No yellow or acid-lime selector.
- No hardcoded root `color-scheme: light` or `color-scheme: dark`; map the meta.
- No modal for library details.
- No auto-rotating or auto-updating text without a pause control.
- No hover-only content.
- No card shadows.
- No weights above 590.
- No second typeface.
- No additional accent colors in UI chrome.
- No clipped content at 320px or 200% scaling.
- No dead UI tree or unused dependency.
- No em dashes or en dashes in user-facing copy.

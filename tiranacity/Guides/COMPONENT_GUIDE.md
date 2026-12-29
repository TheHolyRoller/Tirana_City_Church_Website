# Component Development and Design Guide

Instructions for an LLM building UI in this codebase. Follow every rule unless the user says otherwise.

**Stack:** Astro (static HTML), CSS Modules, small vanilla TypeScript only where needed.
**Style:** Minimal modernism, following the Figma design.

## 1. Priorities when rules conflict

1. **Accessibility and crawlability.**
2. **Spacing system** (section 6), for all margins, padding and gaps.
3. **Figma**, for layout, color, type, shape and imagery.
4. **Existing codebase conventions.**
5. **Minimal modernism defaults** (section 8), only where the above are silent.

If Figma fails an accessibility rule (for example, low contrast), do not silently change the design. Report it and propose the closest passing value.

## 2. Workflow for every component

1. **Read first.** Check the Astro version in `package.json`, the Figma frame, `src/styles/`, the fonts and existing components. Reuse or extend a component before creating one.
2. **Plan** the props, HTML elements, tokens and states. Decide whether any JavaScript is truly required.
3. **Write the HTML** so it makes sense with no CSS and no JS.
4. **Write the CSS Module**, mobile first.
5. **Add JS** only as an enhancement.
6. **Verify** with the checklist in section 11.
7. **Report** files changed, assumptions, and every place you departed from Figma.

**Stop and ask** if you cannot access the design, cannot identify the fonts, or need a new dependency. Never invent Figma values and claim they came from Figma.

## 3. File structure

Follow the existing structure. If there is none:

```
src/
  components/
    ArticleCard/
      ArticleCard.astro
      ArticleCard.module.css
  layouts/BaseLayout.astro
  pages/
  styles/
    tokens.css      # design values only
    global.css      # reset and element defaults
```

- One component per folder, PascalCase names.
- One `.module.css` per component.
- `tokens.css` and `global.css` are imported once, in `BaseLayout.astro`.

## 4. Astro, rendering and crawlability

### HTML first
- Write components as `.astro` files. Content must be present in the built HTML.
- Keep the default static output. Fetch data in the frontmatter at build time.
- Do not add React, Vue, Svelte or another UI framework for presentation.
- Never render indexable content with client-side JS, `client:only` or `server:defer`.
- If an island is approved, use `client:visible` or `client:idle` unless it must run immediately.

### Valid markup (Astro 7)
- Close every non-void element. Unclosed tags fail the build.
- Nest validly (no `<div>` inside `<p>`). The compiler no longer corrects it.
- Line breaks between inline elements are stripped. Add `{" "}` where a space is needed.

### Semantics
- Use `header`, `nav`, `main`, `article`, `section`, `aside` and `footer` for their real meaning.
- One `<h1>` per page. Do not skip heading levels. Let reusable components accept a heading level.
- `<a href>` navigates. `<button>` performs an action. Never make a clickable `div`.
- Every image has `alt` (`alt=""` if decorative). Use `<Image />` from `astro:assets` for local images.
- Every form control has a visible `<label>`.
- Use native `<details>` and `<dialog>` before writing custom widgets.
- Link text describes the destination. Avoid "click here".

### SEO
- Set `site` in the Astro config.
- Every page has a unique title, description, canonical URL, Open Graph tags and `lang`.
- Use `@astrojs/sitemap`, and include `public/robots.txt` and a 404 page.
- Paginated or filtered content that should be indexed needs its own real URL.
- Add JSON-LD only for content that is visible on the page:

```astro
<script type="application/ld+json" is:inline
  set:html={JSON.stringify(schema).replace(/</g, '\\u003c')}></script>
```

### Base layout

```astro
---
import '../styles/tokens.css';
import '../styles/global.css';

interface Props {
  title: string;
  description: string;
  image?: string;
}

const { title, description, image } = Astro.props;
const canonical = new URL(Astro.url.pathname, Astro.site);
---

<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    <meta name="description" content={description} />
    <link rel="canonical" href={canonical} />
    <meta property="og:type" content="website" />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:url" content={canonical} />
    {image && <meta property="og:image" content={new URL(image, Astro.site)} />}
  </head>
  <body>
    <a href="#main" class="skipLink">Skip to content</a>
    <slot name="header" />
    <main id="main">
      <slot />
    </main>
    <slot name="footer" />
  </body>
</html>
```

## 5. CSS rules

- Plain CSS in CSS Modules. No Tailwind, Sass, CSS-in-JS, `<style>` blocks or inline styles.
- Exception: `tokens.css` and `global.css` are ordinary global sheets.
- Class names are camelCase and describe purpose (`.summary`, not `.grayText`).
- Start every module selector with a class. A bare `h2 {}` in a module applies to the whole site.
- Keep specificity low. No IDs, no `!important`, nesting at most one level.
- Use tokens for color, type, spacing, radius, shadow and duration. No raw hex values in modules.
- Components do not set their own outer margin. The parent controls spacing with `gap`.
- Use Flexbox for one direction and Grid for two.
- Use classes for variants and ARIA or `data-*` attributes for states.
- Combine classes with `class:list`, and pass through a `class` prop on reusable components.

### tokens.css

Color, type and radius values below are **placeholders**. Replace them with Figma values.

```css
:root {
  /* Fonts: point these at the codebase's families (section 7) */
  --font-heading: system-ui, sans-serif;
  --font-body: system-ui, sans-serif;

  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.25rem;
  --text-xl: 1.5rem;
  --text-2xl: 2rem;
  --text-3xl: clamp(2.25rem, 1.5rem + 3vw, 3rem);
  --leading-tight: 1.15;
  --leading-body: 1.5;

  --color-bg: #ffffff;
  --color-surface: #f7f7f7;
  --color-text: #171717;
  --color-text-muted: #5c5c5c;
  --color-border: #e5e5e5;          /* decorative dividers */
  --color-border-strong: #767676;   /* inputs and control outlines */
  --color-accent: #1a4fd6;
  --color-focus: #1a4fd6;

  --space-1: 0.25rem;   /* 4 */
  --space-2: 0.5rem;    /* 8 */
  --space-3: 0.75rem;   /* 12 */
  --space-4: 1rem;      /* 16 */
  --space-6: 1.5rem;    /* 24 */
  --space-8: 2rem;      /* 32 */
  --space-12: 3rem;     /* 48 */
  --space-16: 4rem;     /* 64 */
  --space-24: 6rem;     /* 96 */
  --space-32: 8rem;     /* 128 */
  --space-section: clamp(var(--space-12), 8vw, var(--space-24));

  --container-max: 75rem;
  --measure: 65ch;
  --gutter: clamp(var(--space-4), 5vw, var(--space-12));

  --radius-sm: 0.25rem;
  --radius-md: 0.5rem;
  --shadow-overlay: 0 8px 24px rgb(0 0 0 / 0.12);
  --duration-fast: 150ms;
}
```

### global.css

```css
*, *::before, *::after { box-sizing: border-box; }
*:not(dialog) { margin: 0; }

body {
  font-family: var(--font-body);
  font-size: var(--text-base);
  line-height: var(--leading-body);
  color: var(--color-text);
  background: var(--color-bg);
}

h1, h2, h3, h4 {
  font-family: var(--font-heading);
  line-height: var(--leading-tight);
  text-wrap: balance;
}

img, video, svg { display: block; max-width: 100%; }
img, video { height: auto; }
input, button, textarea, select { font: inherit; }
:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
[hidden] { display: none !important; }

.skipLink { position: absolute; left: var(--space-4); top: -10rem; }
.skipLink:focus { top: var(--space-4); background: var(--color-bg); padding: var(--space-2); }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

## 6. Spacing and layout

Figma sets the composition. The spacing scale sets the exact distances.

### Snapping Figma values
- Use the nearest token (`13px` becomes `12px`, `30px` becomes `32px`).
- If exactly halfway (such as `20px`), round **down** inside a component and **up** between components or sections.
- Borders and small optical corrections for icons are exempt.
- List any change larger than 4px in your report.

### Principles
- **Proximity:** related items sit closer than unrelated ones. Space inside a group is smaller than space around it.
- **Consistency:** the same relationship gets the same token everywhere.
- **Rhythm:** sections share `--space-section`.

| Relationship | Token |
|---|---|
| Icon to label | `--space-2` |
| Label to input | `--space-2` |
| Heading to its text | `--space-2` or `--space-3` |
| Items within a component | `--space-4` |
| Card padding | `--space-4` mobile, `--space-6` desktop |
| Between cards or fields | `--space-6` |
| Between content blocks | `--space-12` |
| Between page sections | `--space-section` |

### Layout
- Container: `width: min(100% - 2 * var(--gutter), var(--container-max)); margin-inline: auto;`
- Limit running text to `var(--measure)`.
- Breakpoints: `48rem`, `64rem`, `80rem`, using `min-width`. CSS variables do not work inside media queries, so write the values directly.
- No horizontal scrolling at 320px width. Avoid fixed widths and heights on content.
- Interactive targets are at least 44 × 44px (`2.75rem`). Inline text links are exempt.

## 7. Typography and fonts

**Use only the font families already in the codebase.** Before styling, search:

1. `fonts` in `astro.config.*` and any `<Font />` component
2. `@font-face` rules in `src/`
3. `public/fonts/` and `src/assets/fonts/`
4. Font packages in `package.json`

Map what you find to `--font-heading` and `--font-body`. If Astro's Fonts API is in use, reference its CSS variables. Record them here:

- Heading: `[fill in]`
- Body: `[fill in]`
- Available weights: `[fill in]`

Rules:
- Never add a font or a third-party font link.
- Use only weights and italics that are actually loaded.
- Take sizes, weights, line height and letter spacing from Figma text styles. Express sizes in `rem`.
- Body text is at least `1rem`. Use `--text-sm` for secondary information only.
- If Figma names a font the codebase does not have, ask.

## 8. Design style: minimal modernism

**Every element must help the user read, understand or act. If removing it loses nothing, remove it.**

- **Layout:** a clear grid, strong alignment, generous whitespace. Left align text by default.
- **Hierarchy:** built with size, weight and space before color or decoration. One focal point per view.
- **Color:** mostly neutrals plus one accent. Reserve the accent for actions, links and current state. Never use color as the only signal.
- **Grouping:** try space first, then a thin divider, then a surface fill. Use a card only when the content is a distinct object.
- **Shape:** flat surfaces, 1px borders, small radii.
- **Depth:** shadows only on things that float, such as menus and dialogs.
- **Imagery:** real content, consistent aspect ratios.
- **Icons:** one set, one stroke weight, inline SVG.
- **Motion:** only in response to a user action, around 150 to 200ms.
- **Actions:** one primary button per view; everything else is quieter.
- **Copy:** short, plain, sentence case. Buttons say what they do ("Save changes").

Do not add these unless Figma shows them: gradients, glows, glass blur, decorative blobs, heavy shadows, oversized rounded corners, all-caps eyebrow labels, scroll-triggered fade-ins, or filler icons.

### Translating Figma

| Figma | Code |
|---|---|
| Auto layout | Flexbox or Grid with `gap` |
| Color variables and styles | Color tokens |
| Text styles | Type tokens |
| Component variants | Typed props |
| Fill container | `flex: 1` or `width: 100%` |
| Hug contents | Natural size, no fixed dimension |

If mobile frames or hover, focus, disabled, error or empty states are missing, design the quietest version consistent with the file and report it.

## 9. Reference component

`ArticleCard.astro`

```astro
---
import { Image } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import styles from './ArticleCard.module.css';

interface Props {
  title: string;
  summary: string;
  href: string;
  image: ImageMetadata;
  imageAlt: string;
  headingLevel?: 'h2' | 'h3';
}

const { title, summary, href, image, imageAlt, headingLevel: Heading = 'h3' } = Astro.props;
---

<article class={styles.card}>
  <Image
    class={styles.image}
    src={image}
    alt={imageAlt}
    widths={[400, 800]}
    sizes="(min-width: 48rem) 400px, 100vw"
  />
  <Heading class={styles.title}>
    <a class={styles.link} href={href}>{title}</a>
  </Heading>
  <p class={styles.summary}>{summary}</p>
</article>
```

`ArticleCard.module.css`

```css
.card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition: border-color var(--duration-fast) ease;
}

.card:hover { border-color: var(--color-border-strong); }
.card:has(.link:focus-visible) { outline: 2px solid var(--color-focus); outline-offset: 2px; }

.image { width: 100%; aspect-ratio: 3 / 2; object-fit: cover; }
.title { font-size: var(--text-lg); }
.link { color: inherit; text-decoration: none; }
.link:focus-visible { outline: none; }
.link::after { content: ""; position: absolute; inset: 0; } /* whole card is clickable */
.summary { color: var(--color-text-muted); }

@media (min-width: 48rem) {
  .card { padding: var(--space-6); }
}
```

## 10. JavaScript

- First ask whether HTML or CSS can do it.
- Use a `<script>` in the `.astro` file with vanilla TypeScript.
- Select elements by `data-*` attributes, never by module class names.
- Astro bundles a script once, so handle every instance with `querySelectorAll`.
- Keep content visible without JS. Controls that only work with JS start `hidden`.
- Keep ARIA state (`aria-expanded`, `aria-pressed`) in sync and support the keyboard.

```astro
<button type="button" data-copy-link hidden>Copy link</button>

<script>
  document.querySelectorAll<HTMLButtonElement>('[data-copy-link]').forEach((button) => {
    button.hidden = false;
    button.addEventListener('click', async () => {
      await navigator.clipboard.writeText(location.href);
      button.textContent = 'Copied';
    });
  });
</script>
```

If the project uses `<ClientRouter />`, initialize on the `astro:page-load` event instead.

## 11. Definition of done

Run what you can. Say clearly what you could not check.

- [ ] `astro check` and `astro build` pass (ask before installing `@astrojs/check`)
- [ ] Content and links appear in the built HTML
- [ ] The page is readable and navigable with JS disabled
- [ ] Keyboard access works, with visible focus in a logical order
- [ ] Text contrast is at least 4.5:1 (3:1 for large text and control boundaries)
- [ ] Layout works at 320, 768, 1024 and 1440px, and at 200% zoom
- [ ] Long, short, empty and missing content does not break the layout
- [ ] Only tokens and codebase fonts are used
- [ ] Spacing follows section 6
- [ ] Compared against Figma, with differences reported

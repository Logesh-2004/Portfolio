# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** Logesh V Portfolio
**Generated:** 2026-10-29 09:28:30
**Category:** Portfolio/Personal
**Design Dials:** Variance 7/10 (Cinematic, 2026-11-03) | Motion 9/10 (Scroll scenes, 2026-11-03) | Density 3/10 (Spacious)

---

## Global Rules

> **Cinematic identity (project decision, 2026-11-03).** Replaces the earlier light/dark monochrome + blue system and the Archivo-only type. Dark only; there is no light theme. Every scroll should read as a scene change: dark stage, gold spotlight, huge condensed headlines, terminal-style micro-labels.

### Color Palette

| Role | Value | CSS Variable |
|------|-------|--------------|
| Background | `#0a0b12` → `#12131f` (vertical) | `--background`, `--background-2` |
| Page glow | slate/purple radial, `rgb(110 100 170 / 0.16)` | `.atmosphere` |
| Foreground | `#ece9e2` | `--foreground` |
| Muted text | `#8a8c99` (5.8:1 on background) | `--muted-foreground` |
| Card (glass) | `rgb(255 255 255 / 0.04)` + 14px backdrop blur | `--card`, `.glass` |
| Border | `rgb(255 255 255 / 0.09)` | `--border` |
| Gold | `#f7e2a0` → `#e0b04a` → `#a8741f` | `--gold-1..3`, `--gold-gradient` |
| Accent / CTA | `#e0b04a`, text on it `#0a0b12` | `--accent`, `--on-accent` |
| Focus ring | `#f7e2a0` | `--ring` |

Overlays: film grain (SVG noise, 7% opacity, stepped jitter), vignette (radial to 55% black at edges).

### Typography

| Role | Font | Rules |
|------|------|-------|
| Headlines | Bebas Neue | ALL CAPS, line-height 0.86, up to ~11rem (`min(10.5vw, 17svh, 11rem)` in the hero) |
| Body | Inter 400–600 | 16px+, line-height 1.6 |
| Micro-labels | JetBrains Mono 400–500 | 11px, uppercase, 0.22em tracking, `01 // LABEL` or `// LABEL` |
| Signature | Great Vibes | Gold gradient, name only |

Headline pattern: first line off-white, following lines gold gradient text with a soft glow (`.text-gold`).

### Components

- **Glass card** (`.glass`): 16px radius, 1px border, gold glow along the top edge.
- **Chip** (`.chip`): mono, uppercase, pill, 1px border.
- **Buttons**: `.btn-gold` (gold gradient, glow on hover) and `.btn-ghost` (outline, gold on hover). Pills, mono uppercase, min height 46px.
- **Cursor**: gold dot + lagging ring that grows over links, buttons and cards. Fine pointers only, off for reduced motion; inputs keep the text cursor.

### Spacing Variables

*Density: 3/10 — Spacious*

| Token | Value | Usage |
|-------|-------|-------|
| `--space-xs` | `4px` / `0.25rem` | Tight gaps |
| `--space-sm` | `8px` / `0.5rem` | Icon gaps, inline spacing |
| `--space-md` | `24px` / `1.5rem` | Standard padding |
| `--space-lg` | `32px` / `2rem` | Section padding |
| `--space-xl` | `48px` / `3rem` | Large gaps |
| `--space-2xl` | `64px` / `4rem` | Section margins |
| `--space-3xl` | `96px` / `6rem` | Hero padding |

### Shadow Depths

| Level | Value | Usage |
|-------|-------|-------|
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | Subtle lift |
| `--shadow-md` | `0 4px 6px rgba(0,0,0,0.1)` | Cards, buttons |
| `--shadow-lg` | `0 10px 15px rgba(0,0,0,0.1)` | Modals, dropdowns |
| `--shadow-xl` | `0 20px 25px rgba(0,0,0,0.15)` | Hero images, featured cards |

---

## Component Specs

> Generated 2026-10-29 for the old light theme. Colours and shapes here are superseded by "Components" above; kept for spacing and state guidance only.

### Buttons

```css
/* Primary Button */
.btn-primary {
  background: #2563EB;
  color: #FFFFFF;
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: 600;
  transition: all 200ms ease;
  cursor: pointer;
}

.btn-primary:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

/* Secondary Button */
.btn-secondary {
  background: transparent;
  color: #18181B;
  border: 2px solid #18181B;
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: 600;
  transition: all 200ms ease;
  cursor: pointer;
}
```

### Cards

```css
.card {
  background: #FAFAFA;
  border-radius: 12px;
  padding: 24px;
  box-shadow: var(--shadow-md);
  transition: all 200ms ease;
  cursor: pointer;
}

.card:hover {
  box-shadow: var(--shadow-lg);
  transform: translateY(-2px);
}
```

### Inputs

```css
.input {
  padding: 12px 16px;
  border: 1px solid #E2E8F0;
  border-radius: 8px;
  font-size: 16px;
  transition: border-color 200ms ease;
}

.input:focus {
  border-color: #18181B;
  outline: none;
  box-shadow: 0 0 0 3px #18181B20;
}
```

### Modals

```css
.modal-overlay {
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
}

.modal {
  background: white;
  border-radius: 16px;
  padding: 32px;
  box-shadow: var(--shadow-xl);
  max-width: 500px;
  width: 90%;
}
```

---

## Style Guidelines

**Style:** Minimalism & Swiss Style

**Keywords:** Clean, simple, spacious, functional, white space, high contrast, geometric, sans-serif, grid-based, essential

**Best For:** Enterprise apps, dashboards, documentation sites, SaaS platforms, professional tools

**Key Effects:** Subtle hover (200-250ms), smooth transitions, sharp shadows if any, clear type hierarchy, fast loading

### Page Pattern

**Project decision (2026-10-29):** the generated "Scroll-Triggered Storytelling" pattern is not used. Section order comes from PORTFOLIO_PLAN.md (Hero, About, Featured projects, Experience, Research & publications, Skills, Hackathons, Education, Contact footer).

---

## Motion (project decision, 2026-11-03, replaces "Motion & 3D")

Libraries: GSAP 3.15.0 (ScrollTrigger, SplitText) and Lenis 1.3.27 for smooth scrolling. Three.js removed; the old point-cloud hero is in commit d4ba06b.

| Token | Value | Use |
|-------|-------|-----|
| `expo.out` / `--ease-out` | cubic-bezier(0.16, 1, 0.3, 1) | Things arriving |
| `--dur-fast` | 200ms | Hover, colour, focus |
| Base | 800ms | Scene reveals |
| Slow | 1100ms | Hero headline |
| Stagger | 28ms per letter, 60ms per block | |

- **Scene entrance** (every section): blur(12px) + opacity 0 + translateY(24px) → sharp, staggered per block or list item.
- **Hero intro**: spotlight flickers on → fog fades in → photo rises → headline letters rise blurred-to-sharp → the rest follows → signature wipes in.
- **Hero exit** (≥768px): hero is CSS-sticky; as the next scene slides over it, the hero scrubs to scale 0.92 and darkens to 85%. Once covered it is hidden and the fog loop stops.
- **Scrubbed, not trigger-once**: hero exit, project stack, timeline fill.

**Rules**
- ✅ Content is visible without JS; pre-hide styles apply only under `.js` + motion allowed, with a 2.5s CSS fallback.
- ✅ `prefers-reduced-motion: reduce`: no Lenis, no pinning or scrub, no cursor or tilt, fog draws one still frame, badge doesn't spin.
- ✅ Animate transform, opacity and filter only.
- ✅ Phones (≤767px): no pinning, lighter spotlight and fog, hamburger menu.
- ❌ No horizontal scroll at any width.

---

## Anti-Patterns (Do NOT Use)

- ❌ Corporate templates
- ❌ Generic layouts

### Additional Forbidden Patterns

- ❌ **Emojis as icons** — Use SVG icons (Heroicons, Lucide, Simple Icons)
- ❌ **Missing cursor:pointer** — All clickable elements must have cursor:pointer
- ❌ **Layout-shifting hovers** — Avoid scale transforms that shift layout
- ❌ **Low contrast text** — Maintain 4.5:1 minimum contrast ratio
- ❌ **Instant state changes** — Always use transitions (150-300ms)
- ❌ **Invisible focus states** — Focus states must be visible for a11y

---

## Pre-Delivery Checklist

Before delivering any UI code, verify:

- [ ] No emojis used as icons (use SVG instead)
- [ ] All icons from consistent icon set (Heroicons/Lucide)
- [ ] `cursor-pointer` on all clickable elements
- [ ] Hover states with smooth transitions (150-300ms)
- [ ] Light mode: text contrast 4.5:1 minimum
- [ ] Focus states visible for keyboard navigation
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive: 375px, 768px, 1024px, 1440px
- [ ] No content hidden behind fixed navbars
- [ ] No horizontal scroll on mobile

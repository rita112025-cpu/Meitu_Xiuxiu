---
name: Qing Xiu Editorial Editor
description: An editorial craft-course interface for private, browser-local image and video editing.
colors:
  primary-coral: "#ff7259"
  primary-coral-hover: "#ff856f"
  primary-coral-soft: "rgba(255,114,89,.14)"
  chrome-plum: "#15111a"
  chrome-plum-deep: "#100d14"
  stage-black: "#0d0a11"
  surface-raised: "#1d1724"
  surface-control: "#2a2233"
  line: "#342c3d"
  line-strong: "#4b4056"
  text-on-dark: "#fffaf4"
  text-muted: "#c7bbcc"
  text-quiet: "#9c8ea4"
  warm-paper: "#f3eadf"
  warm-paper-hover: "#e9dccd"
  paper-ink: "#211723"
  action-ink: "#20151d"
  danger: "#ff8275"
  success: "#73d5ad"
typography:
  display:
    fontFamily: "Fraunces, Noto Serif TC, PMingLiU, serif"
    fontSize: "30px"
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Fraunces, Noto Serif TC, PMingLiU, serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Microsoft JhengHei, PingFang TC, Noto Sans TC, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Microsoft JhengHei, PingFang TC, Noto Sans TC, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.5
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  pill: "99px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
  xl: "24px"
  xxl: "30px"
components:
  button-primary:
    backgroundColor: "{colors.primary-coral}"
    textColor: "{colors.action-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "9px 12px"
  button-primary-hover:
    backgroundColor: "{colors.primary-coral-hover}"
    textColor: "{colors.action-ink}"
    rounded: "{rounded.sm}"
  button-secondary:
    backgroundColor: "{colors.surface-control}"
    textColor: "{colors.text-on-dark}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "9px 12px"
  mode-active:
    backgroundColor: "{colors.warm-paper}"
    textColor: "{colors.paper-ink}"
    rounded: "{rounded.sm}"
    padding: "10px 12px"
  chip-selected:
    backgroundColor: "{colors.primary-coral-soft}"
    textColor: "{colors.primary-coral-hover}"
    rounded: "{rounded.sm}"
    padding: "6px 10px"
  field:
    backgroundColor: "{colors.surface-control}"
    textColor: "{colors.text-on-dark}"
    rounded: "{rounded.sm}"
    padding: "8px 9px"
  import-card:
    backgroundColor: "{colors.warm-paper}"
    textColor: "{colors.paper-ink}"
    rounded: "{rounded.md}"
    padding: "44px 48px 36px"
---

# Design System: Qing Xiu Editorial Editor

## Overview

**Creative North Star: "The Editorial Craft Studio"**

Qing Xiu treats browser-local editing like a compact, well-made course studio: dark plum working furniture surrounds a warm paper lesson surface, while coral marks the next meaningful action. The interface is dense enough for real image and video work but keeps its hierarchy legible for people who do not use professional editing software.

The visual world is editorial rather than technical-futurist. Serif display type gives the temporary qing/xiu brand and current Chinese headings a crafted voice; plain sans-serif controls stay fast to scan. Privacy and local processing remain product truths, expressed through calm utility rather than security theater.

**Key Characteristics:**

- Warm paper content surfaces set inside near-black plum chrome.
- Coral is reserved for current state, progress, focus, and primary action.
- Compact, structured controls use 6–10px corners; pills belong only to small status objects.
- The dotted stage reads as a working mat, not decorative wallpaper.
- Editorial serif moments are concentrated in the brand, panel headings, and import prompt.

## Colors

The palette combines dark aubergine furniture with warm paper and a single coral working accent.

### Primary

- **Working Coral:** the only primary accent; use it for export, selected tool rails, progress, focus outlines, and drag-over framing.
- **Lifted Coral:** the hover state for primary actions, never a second competing accent.
- **Coral Wash:** a restrained selection fill behind chips and checked choices.

### Neutral

- **Chrome Plum / Deep Chrome:** structural toolbars, panels, and the app background.
- **Stage Black:** the recessed canvas workspace beneath the subtle dotted grid.
- **Raised Plum / Control Plum:** menus, controls, and selected dark surfaces.
- **Warm Paper / Soft Paper:** import and active-mode surfaces that bring the editorial world into the workspace.
- **Paper Ink:** headings and copy placed on warm paper.
- **Ivory Text / Muted Lilac / Quiet Lilac:** the three-step hierarchy on dark chrome.
- **Hairline Plum / Strong Hairline:** dividers and control boundaries; use the stronger line only where interaction needs more definition.
- **Signal Red / Local Green:** error and hardware/privacy status colors, used sparingly and semantically.

**The One Working Accent Rule.** Coral carries current state and decisive action; do not introduce a second decorative accent.

**The Paper Means Content Rule.** Warm cream marks content, entry, or the selected high-level mode; it does not become general chrome.

## Typography

**Display Font:** Fraunces with Noto Serif TC, PMingLiU, and serif fallbacks  
**Body Font:** Microsoft JhengHei with PingFang TC, Noto Sans TC, system-ui, and sans-serif fallbacks

**Character:** Self-hosted Fraunces gives Latin brand and editorial display moments a soft, slightly idiosyncratic authority. The self-hosted Noto Serif TC display subset carries current Chinese headings, while familiar system sans-serif keeps every control immediate.

### Hierarchy

- **Display** (800, 30px, 1.08): the import prompt; reduce to 24px on narrow screens.
- **Headline** (800, 22px, 1.15): tool-panel headings; reduce to 17px on narrow screens.
- **Body** (400, 14px, 1.5): controls and core instructional copy.
- **Supporting Copy** (400, 12px, 1.6–1.65): hints, warnings, and explanatory text.
- **Label** (600–800, 10–13px): tool names, statuses, compact actions, and numerical readouts.

**The Serif Is a Marker Rule.** Use display serif only for brand and editorial headings; controls, metadata, and task instructions stay sans-serif.

## Layout

Desktop uses a fixed 64px top bar over a three-column workspace: an 86px vertical tool rail, a 324px configuration panel, and a flexible stage. At widths up to 1050px the rail and panel compact to 76px and 292px. The stage consumes the remaining space and keeps overlays anchored to its edges.

At 760px and below, the top bar becomes a horizontally scrollable 56px strip, history controls hide, and export remains visible. The workspace stacks into a 70px horizontal tool rail, a settings panel of at least 180px, and a stage of at least 260px. The import card starts from a 24px inset and caps at 340px; at 460px the inset tightens to 14px and nonessential format copy hides.

Spacing follows a compact 4/8/12px control rhythm with 20–30px reserved for panel and card separation. Configuration rows align labels, controls, and tabular readouts into predictable columns.

**The Task Path Rule.** Preserve the visible sequence: choose image or video mode, choose a tool, configure it in the middle panel, work on the stage, then export from the coral top action.

## Elevation & Depth

The system is flat by default and separates permanent regions with tone and one-pixel dividers. Strong shadows are reserved for temporary floating layers and the warm import card: menus and job dialogs use a deep 18px/48px ambient lift, while the import card uses a slightly tighter 18px/46px lift. Transient modal and drag-over veils may blur what is behind them; this is functional focus treatment, not decorative glass.

### Shadow Vocabulary

- **Floating Layer** (`0 18px 48px rgba(0,0,0,.42)`): export menus and processing dialogs.
- **Paper Lift** (`0 18px 46px rgba(0,0,0,.32)`): the centered warm-paper import surface.
- **Toast Lift** (`0 10px 30px rgba(0,0,0,.32)`): short-lived status feedback.

**The Flat Furniture Rule.** Tool rails and panels stay shadowless; only content entry and transient overlays lift from the workspace.

## Shapes

Controls use compact 6px corners, contained surfaces use 8px, and overlays use 10px. Circular or 99px pill geometry is reserved for spinners, progress tracks, scroll thumbs, status badges, the compare handle, and toasts. The import card stays a modest rounded rectangle rather than a promotional capsule.

Borders are quiet one-pixel plum lines. Active tools add a narrow coral rail rather than changing silhouette. The dotted stage is a functional texture built from a 22px repeat, while permanent surfaces remain solid and gradient-free.

**The Compact Corner Rule.** Use the 6–10px radius family for working UI; do not inflate containers into soft app-store cards.

## Components

### Buttons

- **Shape:** compact corners (6px) with dense 9px by 12px default padding.
- **Primary:** coral fill with dark action ink; the top export action uses 15px horizontal padding and a split caret.
- **Hover / Focus:** primary buttons lift to the lighter coral; every keyboard focus target receives a 2px coral outline with a 2px offset.
- **Secondary:** control-plum fill, strong hairline border, and ivory text; active press moves down by 1px.
- **Disabled:** retain the component form at 38% opacity and remove the pointer cursor.

### Chips

- **Style:** compact 6px corners, raised-plum fill, hairline border, and muted copy.
- **State:** selected chips receive coral border, coral wash, and light coral text; hover strengthens both surface and border.

### Cards / Containers

- **Corner Style:** contained surfaces use 8px; transient dialogs use 10px.
- **Background:** the import card is warm paper; dialogs and menus use raised plum.
- **Shadow Strategy:** permanent chrome is flat; import and transient layers use the documented ambient shadows.
- **Internal Padding:** the desktop import card uses 44px 48px 36px, compacting to 30px 26px 26px on narrow screens.

### Inputs / Fields

- **Style:** control-plum fill, one-pixel plum stroke, compact 6–7px corners, and 8px by 9px padding.
- **Focus:** the global coral focus-visible outline remains outside the field boundary.
- **Range:** native range controls use coral as their accent color.

### Navigation

Mode tabs are plain on dark chrome until selected, when the active mode becomes warm paper with paper ink. Tool navigation is a vertical icon-and-label rail on desktop and a horizontal scrolling rail on mobile. The active tool uses a control-plum surface, coral content, and a 4px coral side rail that becomes a 3px underline when stacked horizontally.

### Import Studio

The empty stage centers a warm-paper import surface with a coral add glyph, editorial headline, plain explanation, coral action, supported-format line, and local-privacy reassurance. During drag-over, the stage switches to a coral dashed studio frame inside a dark focus veil; this is the system's signature invitation state.

### Progress Dialog

Long-running AI work takes over the viewport with a focused raised-plum dialog, coral-tipped spinner, coral progress bar, tabular percentage, and a visible cancel action. Reduced-motion preference collapses animation and transition durations without removing state feedback.

## Do's and Don'ts

### Do:

- **Do** reserve coral for selection, focus, progress, drag-over, and the primary export/action path.
- **Do** keep the desktop workspace proportions at 86px tool rail, 324px panel, and a flexible stage unless a product need requires a new layout.
- **Do** keep export visible on narrow screens while hiding lower-priority history controls.
- **Do** use warm paper to make content entry and the active high-level mode immediately legible.
- **Do** honor reduced motion and maintain the coral keyboard focus outline.

### Don't:

- **Don't** add decorative gradients; the stage's radial pattern exists only to create its dotted working grid.
- **Don't** use glassmorphism on permanent surfaces or turn tonal chrome into translucent decoration.
- **Don't** use pills for ordinary buttons, cards, tabs, or fields.
- **Don't** spread the serif into dense controls or small utility text.
- **Don't** replace the compact working density with oversized dashboard cards or ornamental whitespace.

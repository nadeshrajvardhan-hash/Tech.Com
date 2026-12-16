import type { GuideChapterEntry } from './python-guide-types';

export const CSS_MASTERY_GUIDE_CHAPTERS: GuideChapterEntry[] = [
  {
    id: 'cssg-ch-01',
    number: 1,
    title: '1. CSS Basics',
    level: 'Beginner',
    description:
      'Master CSS rule syntax, selectors and combinators, stylesheet attachment, color systems, the CSS Box Model (margin/border/padding), typography, and styling links/lists/tables.',
    topics: [
      {
        id: 'cssg-01-01',
        title: '1.1 CSS Introduction and Syntax',
        summary:
          'Understand how CSS separates visual presentation from HTML structure using rule sets made of selectors and property: value declarations.',
        notes: [
          'A CSS rule pairs a selector (e.g. p, h1, h2) with a declaration block { property: value; }.',
          'Grouping selectors with commas applies shared styling cleanly without duplicating declarations.',
          'CSS comments (/* ... */) can span multiple lines and are ignored by the browser.',
        ],
        code: `/* CSS Syntax: selector + declaration block */
body {
  font-family: system-ui, sans-serif;
  background-color: #f8fafc;
}

h1, h2 {
  text-align: center;
  color: #0f172a;
}

p {
  color: #b91c1c;
  text-align: center;
  font-weight: 600;
}`,
        codeCaption: 'Grouped selectors, declaration blocks, and CSS comments',
      },
      {
        id: 'cssg-01-02',
        title: '1.2 CSS Selectors, Grouping, Combinators',
        summary:
          'Target HTML elements precisely using element, #id, .class, universal (*), descendant ( ), child (>), and sibling (+, ~) combinators.',
        notes: [
          'Element selectors (p), #id selectors (unique per page), .class selectors (reusable), and compound selectors (p.highlight).',
          'Descendant combinator (div p) matches any nested p; child combinator (div > p) matches only direct children.',
          'Adjacent sibling (div + p) targets the immediate next sibling; general sibling (div ~ p) targets all following siblings.',
        ],
        code: `/* Element, class, and combinator hierarchy */
.container {
  padding: 16px;
  border: 2px solid #cbd5e1;
  border-radius: 10px;
}

.container > h2 {
  color: #04AA6D;
}

h2 + p {
  background-color: #ecfdf5;
  padding: 8px 12px;
  border-left: 4px solid #04AA6D;
}`,
        codeCaption: 'Direct-child (>) and adjacent-sibling (+) CSS combinators',
      },
      {
        id: 'cssg-01-03',
        title: '1.3 How To Add CSS, Comments, Errors',
        summary:
          'Compare external stylesheets, internal <style>, and inline style="" cascade order, and learn why missing semicolons break declarations.',
        notes: [
          'Cascade priority when specificity ties: inline style > later internal/external stylesheet rules.',
          'A typo in a property name (e.g. colour) or missing semicolon/brace causes the browser to silently ignore that declaration.',
          'Inspect computed styles live inside browser DevTools (F12 -> Elements -> Styles).',
        ],
        code: `/* Later rules with equal specificity win the cascade */
body {
  background-color: #fefce8;
  color: #1e293b;
}

.card {
  background-color: #ffffff;
  border-left: 5px solid #2563eb;
  padding: 14px;
}

.card {
  border-left-color: #04AA6D; /* overrides earlier color rule cleanly */
}`,
        codeCaption: 'Cascading stylesheet order and clean rule overrides',
      },
      {
        id: 'cssg-01-04',
        title: '1.4 CSS Colors and Backgrounds',
        summary:
          'Apply named, RGB/RGBA, HEX, HSL, and currentColor values along with background-image positioning, repeat, attachment, and cover sizing.',
        notes: [
          'currentColor inherits the element’s computed text color for borders or SVG fills.',
          'Background properties control image repeat (no-repeat), alignment (right top), attachment (fixed/scroll), and background-size (cover/contain).',
        ],
        code: `h1 {
  color: Tomato;
  border-bottom: 3px solid currentColor;
  padding-bottom: 6px;
}

.hero, header {
  background: linear-gradient(135deg, #0f172a, #1e3a8a);
  color: #ffffff;
  padding: 18px;
  border-radius: 10px;
}

.card {
  background-color: hsla(158, 95%, 34%, 0.12);
  border: 1px solid #04AA6D;
  padding: 14px;
}`,
        codeCaption: 'Tomato + currentColor borders, gradient background, and HSLA tint',
      },
      {
        id: 'cssg-01-05',
        title: '1.5 CSS Borders, Margins, Padding, Height/Width, Box Model',
        summary:
          'Understand content + padding + border + margin geometry, margin: 0 auto centering, outline offsets, and why box-sizing: border-box prevents layout overflow.',
        notes: [
          'By default (content-box), width excludes padding and border. Setting * { box-sizing: border-box; } makes width include both.',
          'Shorthand order for 4-value margin/padding is clockwise: top right bottom left.',
          'margin: 0 auto centers a block element with an explicit width horizontally.',
        ],
        code: `* {
  box-sizing: border-box;
}

.card {
  width: 320px;
  margin: 18px auto;
  padding: 18px 22px;
  border: 3px solid #04AA6D;
  border-radius: 12px;
  outline: 2px dashed #94a3b8;
  outline-offset: 6px;
}`,
        codeCaption: 'Border-box sizing, auto centering, padding, rounded border, and outline-offset',
      },
      {
        id: 'cssg-01-06',
        title: '1.6 CSS Text and Fonts',
        summary:
          'Style readable typography with font-family fallback stacks, rem sizing, line-height, letter-spacing, text-decoration, and text-shadow.',
        notes: [
          'Always specify fallback font stacks ending in a generic family (sans-serif, serif, monospace).',
          'Use rem units so font sizes respect user root preferences and accessibility scaling.',
          'Combine text-transform, text-decoration: underline wavy, letter-spacing, and line-height: 1.6 for crisp hierarchy.',
        ],
        code: `body {
  font-family: "Inter", "Segoe UI", system-ui, sans-serif;
  line-height: 1.6;
}

h1 {
  font-size: 1.75rem;
  letter-spacing: -0.02em;
  text-shadow: 1px 1px 4px rgba(15, 23, 42, 0.18);
}

h2 {
  text-decoration: underline wavy #b91c1c;
  text-decoration-thickness: 2px;
  text-transform: uppercase;
  font-size: 0.95rem;
}`,
        codeCaption: 'Typography stack, rem scale, wavy underline, and subtle text-shadow',
      },
      {
        id: 'cssg-01-07',
        title: '1.7 CSS Icons, Links, Lists, Tables',
        summary:
          'Style link states in LoVe-HAte order (:link, :visited, :hover, :active), button links, bulletless nav lists, and zebra-striped tables.',
        notes: [
          'Link pseudo-classes must stay in LVHA order: a:link -> a:visited -> a:hover -> a:active.',
          'Remove default list styling with list-style: none; margin: 0; padding: 0;.',
          'Use border-collapse: collapse and tr:nth-child(even) to format clean responsive tables.',
        ],
        code: `a { color: #0369a1; text-decoration: none; font-weight: 600; }
a:hover { color: #b91c1c; text-decoration: underline; }

.btn {
  display: inline-block;
  background: #04AA6D;
  color: #ffffff;
  padding: 10px 20px;
  border-radius: 6px;
}
.btn:hover { background: #058a58; color: #ffffff; text-decoration: none; }

table { border-collapse: collapse; width: 100%; }
th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
th { background: #04AA6D; color: #fff; }
tr:nth-child(even) { background: #f1f5f9; }`,
        codeCaption: 'Interactive link button states and clean collapsed table styling',
      },
    ],
  },
  {
    id: 'cssg-ch-02',
    number: 2,
    title: '2. Layout and Positioning',
    level: 'Intermediate',
    description:
      'Control display modes, positioning (relative/absolute/fixed/sticky) with z-index and overflow, float/inline-block alignment, pseudo-classes/elements, navbars/dropdowns, attribute selectors, counters, and specificity/math.',
    topics: [
      {
        id: 'cssg-02-01',
        title: '2.1 CSS Display, Visibility, Max-width, Position, Z-index, Overflow',
        summary:
          'Contrast display: none vs. visibility: hidden, position elements with relative/absolute/sticky/fixed, layer with z-index, and clip overflow.',
        notes: [
          'display: none removes the element from layout flow; visibility: hidden hides it visually while reserving space.',
          'position: absolute positions relative to its nearest positioned ancestor (e.g. a .parent with position: relative).',
          'z-index controls vertical stacking order on positioned, flex, or grid items.',
        ],
        code: `.container {
  max-width: 540px;
  margin: 0 auto;
  position: relative;
  border: 1px solid #cbd5e1;
  padding: 20px;
  border-radius: 10px;
}

.badge {
  position: absolute;
  top: -10px;
  right: 14px;
  z-index: 2;
  background: #b91c1c;
  color: #ffffff;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}`,
        codeCaption: 'Positioned relative parent + absolute z-indexed badge overlay',
      },
      {
        id: 'cssg-02-02',
        title: '2.2 Float, Inline-block, Align',
        summary:
          'Align elements cleanly using inline-block boxes, clearfix floats, auto horizontal margins, and modern flexbox centering.',
        notes: [
          'inline-block flows horizontally like inline text while honoring width, height, and vertical margins.',
          'Always apply a .clearfix::after hack when floating children so the parent retains its height.',
          'display: flex + justify-content: center + align-items: center centers any element effortlessly on both axes.',
        ],
        code: `.box {
  display: inline-block;
  width: 110px;
  height: 70px;
  background: #04AA6D;
  color: white;
  text-align: center;
  line-height: 70px;
  border-radius: 8px;
  margin-right: 8px;
}

.center-flex {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 110px;
  background: #f1f5f9;
  border-radius: 8px;
}`,
        codeCaption: 'Inline-block boxes paired with dual-axis flexbox centering',
      },
      {
        id: 'cssg-02-03',
        title: '2.3 Pseudo-classes and Pseudo-elements, Opacity',
        summary:
          'Target dynamic states (:hover, :focus, :nth-child, :not, :has) and inject or style virtual fragments (::before, ::after, ::first-letter, ::selection).',
        notes: [
          'Pseudo-classes (single colon :) match element state or tree position (:hover, :focus, :nth-child(odd), :is(), :has()).',
          'Pseudo-elements (double colon ::) style sub-parts of an element (::first-letter, ::before, ::after, ::placeholder).',
          'opacity ranges from 0 (fully transparent) to 1 (fully opaque).',
        ],
        code: `p::first-letter {
  font-size: 175%;
  font-weight: 800;
  color: #b91c1c;
}

.card::before {
  content: "NOTE · ";
  color: #04AA6D;
  font-weight: 700;
}

li:nth-child(odd) {
  background: #f8fafc;
}

.btn {
  opacity: 0.9;
  transition: opacity 0.2s, transform 0.15s;
}
.btn:hover { opacity: 1; }
.btn:active { transform: scale(0.97); }`,
        codeCaption: 'Drop-cap ::first-letter, ::before prefix, odd striping, and active scale',
      },
      {
        id: 'cssg-02-04',
        title: '2.4 Navigation Bars, Dropdowns, Image Gallery, Sprites',
        summary:
          'Construct horizontal navigation bars, CSS hover dropdown panels, bordered gallery tiles, and background-position sprite icons.',
        notes: [
          'Build clean navbars with unstyled lists, active tab highlights, and hover states.',
          'Position dropdown menus using a relative .dropdown wrapper and an absolute .dropdown-content revealed on :hover.',
          'CSS sprites pack multiple icons into one image to cut HTTP round-trips.',
        ],
        code: `nav, ul.nav {
  list-style: none;
  margin: 0;
  padding: 0;
  overflow: hidden;
  background: #0f172a;
  border-radius: 8px;
}

nav a, ul.nav li a {
  display: inline-block;
  color: #ffffff;
  padding: 12px 16px;
  text-decoration: none;
}

nav a:hover, ul.nav li a:hover { background: #1e293b; }
nav a.active { background: #04AA6D; }`,
        codeCaption: 'Dark top navigation bar with active indicator and hover state',
      },
      {
        id: 'cssg-02-05',
        title: '2.5 Attribute Selectors, Forms, Counters, Units',
        summary:
          'Match elements by attributes ([type="text"], [href^="https"]), polish form controls, number sections with CSS counters, and compare px/rem/vw units.',
        notes: [
          'Attribute matchers: ^= (starts with), $= (ends with), *= (contains), ~= (space-separated word).',
          'CSS counters (counter-reset, counter-increment, counter()) auto-number headings or nested lists purely in CSS.',
          'Absolute unit: px. Relative units: %, em, rem, vw, vh, ch.',
        ],
        code: `input[type="text"], input[type="email"] {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  box-sizing: border-box;
}

input:focus {
  border-color: #04AA6D;
  outline: none;
}

body { counter-reset: section; }
h2::before {
  counter-increment: section;
  content: counter(section) ". ";
  color: #04AA6D;
}`,
        codeCaption: 'Styled attribute inputs and automatic CSS section numbering',
      },
      {
        id: 'cssg-02-06',
        title: '2.6 Inheritance, Specificity, !important, Math Functions',
        summary:
          'Predict CSS conflict winners using the specificity tuple (id, class, element), control inheritance, and size dynamically with calc(), min(), max(), and clamp().',
        notes: [
          'Typography and color inherit down the DOM; box spacing (margin, padding, border) does not unless set to inherit.',
          'Specificity weight increases: * (0) < element (0,0,1) < .class/attr (0,1,0) < #id (1,0,0) < inline style < !important.',
          'Fluid math functions like clamp(1rem, 2.5vw, 1.75rem) adapt smoothly across viewports.',
        ],
        code: `:root { --gap: 12px; }

.container {
  width: min(92%, 680px);
  margin: calc(var(--gap) * 2) auto;
}

h1 {
  font-size: clamp(1.25rem, 3vw, 2rem);
  color: #0f172a;
}

.child-inherit {
  color: inherit;
  border: initial;
}`,
        codeCaption: 'Fluid min(), calc() with CSS variables, and clamp() typography',
      },
    ],
  },
  {
    id: 'cssg-ch-03',
    number: 3,
    title: '3. Advanced CSS',
    level: 'Advanced',
    description:
      'Craft rounded shapes, gradients, layered shadows, 2D/3D transforms, transitions, @keyframes animations, custom tooltips, filters, CSS variables, @property, and @media queries.',
    topics: [
      {
        id: 'cssg-03-01',
        title: '3.1 Rounded Corners, Border Images, Backgrounds',
        summary:
          'Shape asymmetric border radii, layer multiple backgrounds, and clip gradients inside heading typography with background-clip: text.',
        notes: [
          'border-radius accepts up to 4 corner radii; 50% turns a square into a circle.',
          'Multiple backgrounds stack via comma-separated urls, positions, and sizes.',
          'background-clip: text with color: transparent paints gradients directly onto letters.',
        ],
        code: `.badge-pill {
  border-radius: 16px 4px 16px 4px;
  background: #0f172a;
  color: #ffffff;
  padding: 6px 14px;
  display: inline-block;
}

.gradient-title, h1 {
  background: linear-gradient(90deg, #b91c1c, #2563eb);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}`,
        codeCaption: 'Asymmetric border-radius and gradient-filled clipped heading text',
      },
      {
        id: 'cssg-03-02',
        title: '3.2 Gradients, Shadows, Text Effects, Custom Fonts',
        summary:
          'Compose linear, radial, and conic gradients alongside multi-stop box-shadow depth, inset shadows, and ellipsis text truncation.',
        notes: [
          'linear-gradient() transitions along an angle; radial-gradient() radiates from center; conic-gradient() sweeps like a color wheel.',
          'Stack multiple comma-separated box-shadows for natural elevation depth.',
          'white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cleanly truncates overflowing text with "...".',
        ],
        code: `.card {
  background: linear-gradient(135deg, #ecfdf5 0%, #eff6ff 100%);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.08), 0 12px 24px rgba(0, 0, 0, 0.1);
  border-radius: 12px;
  padding: 18px;
}

.truncate {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 260px;
}

.conic-ring {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: conic-gradient(#04AA6D, #38bdf8, #b91c1c, #04AA6D);
}`,
        codeCaption: 'Layered box-shadows, gradient card, ellipsis clamp, and conic wheel',
      },
      {
        id: 'cssg-03-03',
        title: '3.3 2D/3D Transforms, Transitions, Animations',
        summary:
          'Animate hardware-accelerated 2D/3D transforms, smooth hover transitions with timing curves, and continuous @keyframes loops.',
        notes: [
          'Transforms (translate, rotate, scale, skew, perspective + rotateY) run without triggering expensive layout reflows.',
          'transition: property duration timing-function delay smoothly interpolates state changes.',
          '@keyframes controls multi-step animations with duration, iteration-count, direction, and fill-mode.',
        ],
        code: `@keyframes pulseGlow {
  0%   { transform: scale(1); }
  50%  { transform: scale(1.05); }
  100% { transform: scale(1); }
}

.btn {
  background: #04AA6D;
  color: #ffffff;
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  transition: transform 0.25s ease-in-out, background-color 0.25s ease;
  animation: pulseGlow 2.4s ease-in-out infinite;
}

.btn:hover {
  transform: translateY(-2px) scale(1.04);
  background: #058a58;
}`,
        codeCaption: 'Continuous @keyframes pulse animation combined with smooth hover transition',
      },
      {
        id: 'cssg-03-04',
        title: '3.4 Tooltips, Image Styling, Modal, Centering, Filters, Shapes, object-fit, Masking',
        summary:
          'Build CSS-only hover tooltips with directional arrows, crop media cleanly with object-fit, and apply visual filters and clip-path polygons.',
        notes: [
          'object-fit: cover keeps aspect ratios intact while filling fixed thumbnail dimensions cleanly.',
          'filter chains visual effects like grayscale(), blur(), brightness(), contrast(), and drop-shadow().',
          'clip-path shapes elements into circles or polygons without extra image masks.',
        ],
        code: `.tooltip {
  position: relative;
  display: inline-block;
  border-bottom: 1px dotted #0f172a;
  cursor: help;
}

.tooltip .tip {
  visibility: hidden;
  opacity: 0;
  position: absolute;
  bottom: 125%;
  left: 50%;
  transform: translateX(-50%);
  background: #0f172a;
  color: #fff;
  padding: 5px 10px;
  border-radius: 6px;
  font-size: 12px;
  white-space: nowrap;
  transition: opacity 0.25s;
}

.tooltip:hover .tip { visibility: visible; opacity: 1; }`,
        codeCaption: 'CSS-only tooltip reveal on hover with smooth fade transition',
      },
      {
        id: 'cssg-03-05',
        title: '3.5 Buttons, Pagination, Columns, UI, Variables, @property, Media Queries',
        summary:
          'Define reusable theme tokens with CSS custom properties (--var), typed @property animations, multi-column text, pagination, and responsive @media queries.',
        notes: [
          'Declare global design tokens in :root { --main-color: #04AA6D; } and consume them with var(--main-color, fallback).',
          'CSS Variables respect DOM scope so you can override a theme token inside .dark without rewriting component rules.',
          '@supports (display: grid) and @media (prefers-reduced-motion: reduce) allow progressive enhancement and accessible motion control.',
        ],
        code: `:root {
  --main-color: #04AA6D;
  --pad: 16px;
}

.card {
  background: var(--main-color);
  color: #ffffff;
  padding: var(--pad);
  border-radius: 10px;
}

.pagination a {
  display: inline-block;
  padding: 6px 12px;
  text-decoration: none;
  color: #0f172a;
  border-radius: 6px;
}
.pagination a.active {
  background: var(--main-color);
  color: #ffffff;
}

@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}`,
        codeCaption: 'Root CSS custom properties, active pagination, and reduced-motion query',
      },
    ],
  },
  {
    id: 'cssg-ch-04',
    number: 4,
    title: '4. Flexbox, Grid, Responsive',
    level: 'Intermediate',
    description:
      'Architect responsive interfaces with Flexbox, CSS Grid, mobile-first Responsive Web Design, accessible high-performance CSS optimization, and reference cheat sheets.',
    topics: [
      {
        id: 'cssg-04-01',
        title: '4.1 Flexbox',
        summary:
          'Arrange rows and columns cleanly using display: flex, flex-wrap, gap, justify-content, align-items, and flexible child growth.',
        notes: [
          'flex-direction sets the main axis (row vs. column); justify-content aligns along the main axis; align-items aligns along the cross axis.',
          'flex: 1 1 200px allows items to grow/shrink from a 200px basis and wrap naturally when space runs out.',
          'margin-left: auto on a flex item pushes it and trailing items to the far edge.',
        ],
        code: `.flex {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: space-between;
  align-items: stretch;
}

.flex > div, .flex > .card {
  flex: 1 1 140px;
  background: #04AA6D;
  color: #ffffff;
  padding: 16px;
  border-radius: 8px;
  text-align: center;
  font-weight: 700;
}`,
        codeCaption: 'Responsive wrapping Flexbox row with equal-growth cards and gap',
      },
      {
        id: 'cssg-04-02',
        title: '4.2 CSS Grid',
        summary:
          'Design two-dimensional tracks using fr units, repeat(auto-fit, minmax()), grid-template-areas, and explicit column/row spans.',
        notes: [
          'repeat(auto-fit, minmax(200px, 1fr)) builds fluid responsive grids even without writing media queries.',
          'grid-template-areas lets you map named layout zones visually right inside CSS.',
          'Combine grid-column: span 2 and gap for asymmetric dashboards.',
        ],
        code: `.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}

.grid > div {
  background: #1e293b;
  color: #ffffff;
  padding: 16px;
  border-radius: 8px;
}

.grid .wide {
  grid-column: span 2;
  background: #04AA6D;
}`,
        codeCaption: 'Fluid CSS Grid with auto-fit tracks and a 2-column span item',
      },
      {
        id: 'cssg-04-03',
        title: '4.3 Responsive Web Design (RWD)',
        summary:
          'Build mobile-first layouts using box-sizing, fluid media, aspect-ratio containers, and progressive min-width breakpoints.',
        notes: [
          'Mobile-first CSS writes compact single-column rules by default, then adds @media (min-width: 768px) / (min-width: 1024px) expansions.',
          'img { max-width: 100%; height: auto; } ensures images shrink proportionally without horizontal scroll.',
          'aspect-ratio: 16 / 9 locks responsive video/card proportions cleanly.',
        ],
        code: `* { box-sizing: border-box; }

.rwd-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

@media only screen and (min-width: 520px) {
  .rwd-grid { grid-template-columns: repeat(2, 1fr); }
}

.ratio {
  aspect-ratio: 16 / 9;
  background: #0f172a;
  color: #fff;
  display: grid;
  place-items: center;
  border-radius: 8px;
}`,
        codeCaption: 'Mobile-first responsive breakpoint + native 16:9 aspect-ratio frame',
      },
      {
        id: 'cssg-04-04',
        title: '4.4 CSS Optimization, Accessibility and Website Layout',
        summary:
          'Combine accessible :focus-visible rings and .sr-only helpers with GPU-friendly transitions and a full header/nav/sidebar/footer page shell.',
        notes: [
          'Animate transform and opacity on the GPU, favor shorthand declarations, and avoid deeply nested selectors.',
          'Use :focus-visible so keyboard users see sharp focus rings while keeping mouse clicks uncluttered.',
          'A classic responsive page shell pairs flex/grid main+sidebar regions that stack vertically under 700px.',
        ],
        code: `body { margin: 0; font-family: system-ui, sans-serif; line-height: 1.5; }
.header { background: #0f172a; color: #fff; padding: 18px; text-align: center; }
.topnav { display: flex; background: #1e293b; }
.topnav a { color: #fff; padding: 10px 16px; text-decoration: none; }
.row { display: flex; flex-wrap: wrap; }
.side { flex: 30%; background: #f1f5f9; padding: 16px; }
.main { flex: 70%; padding: 16px; }
:focus-visible { outline: 3px solid #1a73e8; outline-offset: 2px; }
@media (max-width: 700px) { .row, .topnav { flex-direction: column; } }`,
        codeCaption: 'Responsive website layout shell with accessible :focus-visible outline',
      },
      {
        id: 'cssg-04-05',
        title: '4.5 CSS Property Quick Reference',
        summary:
          'Review CSS properties grouped by Box, Text, Background, Layout, Effects, Tables, Counters, and Modern At-Rules/Functions.',
        notes: [
          'Key areas: Box (width, margin, padding, box-sizing, box-shadow), Layout (display, flex-*, grid-*, position), Effects (transform, transition, animation, filter).',
          'Essential CSS functions: rgb/hsl(), calc/min/max/clamp(), var(), linear/radial/conic-gradient(), repeat()/minmax().',
        ],
        code: `/* Modern CSS Quick-Reference Card */
.card {
  box-sizing: border-box;
  padding: clamp(12px, 2vw, 24px);
  border-radius: 12px;
  background: linear-gradient(135deg, #ffffff, #f0fdf4);
  border: 1px solid #86efac;
  box-shadow: 0 6px 18px rgba(4, 170, 109, 0.14);
  transition: transform 0.2s ease;
}
.card:hover {
  transform: translateY(-3px);
}`,
        codeCaption: 'Demonstrating box, gradient, math clamp(), shadow, and transform functions',
      },
      {
        id: 'cssg-04-06',
        title: '4.6 Study Plan and Projects',
        summary:
          'Follow the 4-week CSS mastery roadmap and build reusable UI pieces—product cards, navbars, login boxes, responsive grids, and animated portfolios.',
        notes: [
          'Week 1: Selectors, colors, backgrounds, borders, box model, typography -> Styled article.',
          'Week 2: Display, position, float, align, pseudo-classes, navbars, forms -> Navbar + login form.',
          'Week 3: Flexbox, Grid, media queries, responsive images -> Responsive landing page.',
          'Week 4: Transforms, transitions, animations, variables, filters, gradients -> Animated portfolio.',
        ],
        code: `/* Week 1–4 Capstone Pricing/Project Card */
.card {
  max-width: 300px;
  margin: 16px auto;
  padding: 24px;
  border-radius: 14px;
  background: #0f172a;
  color: #f8fafc;
  text-align: center;
  box-shadow: 0 14px 28px rgba(15, 23, 42, 0.25);
}
.card .btn {
  display: inline-block;
  margin-top: 12px;
  padding: 10px 22px;
  background: #04AA6D;
  color: #fff;
  border-radius: 8px;
  text-decoration: none;
  font-weight: 700;
}`,
        codeCaption: 'Polished capstone dark card ready for DevTools experimentation',
      },
    ],
  },
];

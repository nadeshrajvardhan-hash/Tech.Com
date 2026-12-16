import type { GuideChapterEntry } from './python-guide-types';

export const HTML_MASTERY_GUIDE_CHAPTERS: GuideChapterEntry[] = [
  {
    id: 'htmg-ch-01',
    number: 1,
    title: '1. HTML Basics',
    level: 'Beginner',
    description:
      'Learn the HTML5 document skeleton, elements, attributes, headings/paragraphs/styles, text formatting, colors (names/RGB/HEX/HSL), and how to attach CSS.',
    topics: [
      {
        id: 'htmg-01-01',
        title: '1.1 HTML Introduction, Editors, Basic Page',
        summary:
          'Understand how HTML structures web documents and build a valid HTML5 skeleton with <!DOCTYPE html>, <head>, and <body>.',
        notes: [
          'HTML (HyperText Markup Language) describes the semantic structure of a web page using tags.',
          '<!DOCTYPE html> tells browsers to render in standards-compliant HTML5 mode.',
          '<head> contains metadata (charset, viewport, title); <body> holds all visible page content.',
        ],
        code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Basic HTML5 Page</title>
</head>
<body style="font-family: system-ui, sans-serif; padding: 20px;">
  <h1>This is a Heading</h1>
  <p>This is a paragraph inside a valid HTML5 skeleton.</p>
</body>
</html>`,
        codeCaption: 'Complete minimal HTML5 document skeleton',
      },
      {
        id: 'htmg-01-02',
        title: '1.2 HTML Elements',
        summary:
          'Distinguish standard start/content/end elements from void (empty) elements like <br> and <hr>, and practice clean nesting.',
        notes: [
          'An HTML element consists of a start tag, inner content, and an end tag: <tag>content</tag>.',
          'Empty (void) elements like <br>, <hr>, <img>, and <input> have no closing tag.',
          'Always close tags in proper nested order and use lowercase tag names as modern convention.',
        ],
        code: `<section style="font-family: system-ui, sans-serif; padding: 16px;">
  <h1>My Nested Heading</h1>
  <p>First line of text.<br>Second line after an empty &lt;br&gt; element.</p>
  <hr>
  <p>Separated cleanly by a horizontal rule.</p>
</section>`,
        codeCaption: 'Standard elements, nesting, <br>, and <hr>',
      },
      {
        id: 'htmg-01-03',
        title: '1.3 HTML Attributes',
        summary:
          'Attach metadata and behavior inside opening tags using attributes like href, alt, title, id, class, and style.',
        notes: [
          'Attributes always appear inside the opening tag as name="value" pairs.',
          'href sets link destinations; title provides hover tooltips; lang declares document language; alt provides fallback text for images.',
          'Always wrap attribute values in double quotes for clarity and safety.',
        ],
        code: `<div style="font-family: system-ui, sans-serif; padding: 16px;">
  <h2 id="intro-title" class="lead" title="Hover tooltip active!">HTML Attributes Demo</h2>
  <p style="color: #b91c1c; font-weight: 600;">Inline styled paragraph using the style attribute.</p>
  <a href="https://example.com" target="_blank" rel="noopener noreferrer" title="Opens Example">Visit Example Link</a>
</div>`,
        codeCaption: 'Using id, class, title tooltips, style, and href attributes',
      },
      {
        id: 'htmg-01-04',
        title: '1.4 Headings, Paragraphs, Styles',
        summary:
          'Create content hierarchy from <h1> to <h6>, manage whitespace collapsing vs. <pre>, and apply inline visual styles.',
        notes: [
          'Use <h1> for the primary page heading through <h6> for deepest subheadings; avoid skipping levels.',
          'Browsers collapse multiple spaces/newlines in <p>, whereas <pre> preserves exact whitespace.',
          'Combine style="property:value;" for quick visual formatting.',
        ],
        code: `<div style="background-color: #f8fafc; padding: 18px; font-family: system-ui, sans-serif;">
  <h1 style="color: #1e3a8a; margin-top: 0;">Heading 1 (Primary)</h1>
  <h2>Heading 2</h2>
  <h3>Heading 3</h3>
  <p style="font-size: 15px; color: #334155;">Browsers collapse   extra spaces   and line breaks inside paragraphs.</p>
  <pre style="background: #e2e8f0; padding: 10px; border-radius: 6px;">Preformatted:
  spaces and
  lines are kept.</pre>
</div>`,
        codeCaption: 'Headings h1-h3, collapsed paragraph text vs. <pre>',
      },
      {
        id: 'htmg-01-05',
        title: '1.5 Formatting, Quotations, Comments',
        summary:
          'Mark semantic emphasis with <strong>, <em>, <mark>, <del>, <ins>, <sub>, <sup>, <blockquote >, <abbr>, and HTML comments.',
        notes: [
          'Prefer <strong> (important) and <em> (emphasized) over purely visual <b> and <i> for accessibility.',
          'Use <sub>/<sup> for chemical formulas (H2O) and exponents (x^2), <mark> to highlight, and <del>/<ins> for edits.',
          'Quotations use <q>, <blockquote>, <cite>, and <abbr title="...">; comments <!-- ... --> stay hidden from rendering.',
        ],
        code: `<article style="font-family: system-ui, sans-serif; padding: 16px; line-height: 1.6;">
  <p>This text is <strong>important</strong>, <em>emphasized</em>, <mark>highlighted</mark>,
     <del>deleted</del>, and <ins>inserted</ins>. Formula: H<sub>2</sub>O and x<sup>2</sup>.</p>
  <blockquote style="border-left: 4px solid #04aa6d; padding-left: 12px; color: #475569;">
    Semantic HTML gives meaning to content for both browsers and screen readers.
  </blockquote>
  <p><abbr title="World Health Organization">WHO</abbr> · <q>Short inline quote</q></p>
  <!-- Hidden developer note -->
</article>`,
        codeCaption: 'Semantic text formatting tags, quotations, abbreviations, and comments',
      },
      {
        id: 'htmg-01-06',
        title: '1.6 HTML Colors (names, RGB, HEX, HSL)',
        summary:
          'Style backgrounds, text, and borders with named colors, rgb()/rgba(), hexadecimal #RRGGBB, and hsl()/hsla() models.',
        notes: [
          'HTML/CSS recognizes 140 standard color names like Tomato, DodgerBlue, and Violet.',
          'RGB specifies red/green/blue 0–255; HEX encodes RGB in base-16 (#ff6347); HSL uses hue (0–360), saturation %, and lightness %.',
          'RGBA and HSLA add an alpha opacity channel between 0.0 and 1.0.',
        ],
        code: `<div style="font-family: system-ui, sans-serif; display: grid; gap: 8px; padding: 12px;">
  <div style="background-color: Tomato; color: white; padding: 10px; border-radius: 6px;">Named: Tomato</div>
  <div style="background-color: rgb(30, 144, 255); color: white; padding: 10px; border-radius: 6px;">RGB(30, 144, 255)</div>
  <div style="background-color: #04AA6D; color: white; padding: 10px; border-radius: 6px;">HEX #04AA6D</div>
  <div style="background-color: hsla(270, 70%, 50%, 0.85); color: white; padding: 10px; border-radius: 6px;">HSLA(270, 70%, 50%, 0.85)</div>
</div>`,
        codeCaption: 'Comparing Named, RGB, HEX, and HSLA color syntax',
      },
      {
        id: 'htmg-01-07',
        title: '1.7 HTML CSS (Inline, Internal, External)',
        summary:
          'Compare inline style attributes, internal <style> blocks in <head>, and external stylesheet links.',
        notes: [
          'Inline CSS uses the style="" attribute on a single element and has highest specificity.',
          'Internal CSS lives inside a <style> tag in <head> and applies to that page.',
          'External CSS (<link rel="stylesheet" href="styles.css">) keeps styling maintainable across multi-page sites.',
        ],
        code: `<!DOCTYPE html>
<html lang="en">
<head>
  <style>
    body { background-color: #f0f9ff; font-family: system-ui, sans-serif; padding: 16px; }
    h1 { color: #0369a1; }
    p { color: #334155; }
  </style>
</head>
<body>
  <h1>Internal &lt;style&gt; Heading</h1>
  <p>Styled cleanly from the &lt;head&gt; stylesheet.</p>
  <p style="color: #b91c1c; font-weight: bold;">Overridden with inline CSS.</p>
</body>
</html>`,
        codeCaption: 'Combining internal <style> rules with an inline override',
      },
    ],
  },
  {
    id: 'htmg-ch-02',
    number: 2,
    title: '2. Links, Images, Tables, Lists',
    level: 'Beginner',
    description:
      'Build hyperlinks and page bookmarks, embed responsive images/SVG art/picture fallbacks, configure page titles and favicons, and structure HTML tables and lists.',
    topics: [
      {
        id: 'htmg-02-01',
        title: '2.1 HTML Links',
        summary:
          'Create absolute, relative, new-tab, email/phone, styled state, and same-page #id bookmark hyperlinks.',
        notes: [
          'Use target="_blank" with rel="noopener noreferrer" when opening external links in a new tab.',
          'Special schemes include mailto:someone@example.com and tel:+911234567890.',
          'Same-page bookmarks link href="#sectionId" to an element with a matching id attribute.',
        ],
        code: `<div style="font-family: system-ui, sans-serif; padding: 16px;">
  <style>
    .nav-link:link { color: #04AA6D; text-decoration: none; font-weight: 600; }
    .nav-link:hover { color: #b91c1c; text-decoration: underline; }
  </style>
  <p><a class="nav-link" href="#chapter4">Jump to Chapter 4 Bookmark ↓</a></p>
  <p><a class="nav-link" href="mailto:hello@example.com">Email Support</a></p>
  <h3 id="chapter4" style="margin-top: 24px;">Chapter 4 Target</h3>
  <p>You jumped directly to #chapter4 using a fragment identifier.</p>
</div>`,
        codeCaption: 'Link states, mailto link, and fragment bookmark navigation',
      },
      {
        id: 'htmg-02-02',
        title: '2.2 HTML Images, Image Map, Background, Picture',
        summary:
          'Embed accessible images/SVGs with alt attributes, CSS backgrounds, clickable <map> areas, and responsive <picture> elements.',
        notes: [
          'Always provide descriptive alt text for accessibility and set explicit dimensions or CSS responsive sizing.',
          '<map> and <area> define clickable rectangular, circular, or polygonal hotspots on top of an image.',
          '<picture> picks the best <source> matching media breakpoints with an <img> fallback.',
        ],
        code: `<div style="font-family: system-ui, sans-serif; padding: 16px;">
  <figure style="margin: 0; border: 1px solid #cbd5e1; padding: 12px; border-radius: 10px; max-width: 340px;">
    <svg width="310" height="90" viewBox="0 0 310 90" role="img" aria-label="Decorative mountain landscape banner">
      <rect width="310" height="90" rx="8" fill="#0f172a"/>
      <polygon points="20,90 95,25 170,90" fill="#04AA6D"/>
      <polygon points="110,90 205,18 295,90" fill="#10b981" opacity="0.85"/>
    </svg>
    <figcaption style="margin-top: 8px; font-size: 13px; color: #475569;">Vector artwork with accessible figcaption &amp; responsive box</figcaption>
  </figure>
</div>`,
        codeCaption: 'Accessible figure media presentation with caption',
      },
      {
        id: 'htmg-02-03',
        title: '2.3 Favicon and Page Title',
        summary:
          'Configure browser tab titles with <title> and link a custom favicon icon inside <head>.',
        notes: [
          '<title> sets the browser tab label, bookmark title, and primary search-result heading.',
          '<link rel="icon" type="image/svg+xml" href="..."> supplies the small browser tab icon.',
        ],
        code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>HTML Tutorial — Favicon &amp; Title Demo</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><circle cx='8' cy='8' r='8' fill='%2304AA6D'/></svg>">
</head>
<body style="font-family: system-ui, sans-serif; padding: 16px;">
  <h2>&lt;title&gt; and Favicon configured in &lt;head&gt;</h2>
  <p>Check the document head metadata for the tab title and inline SVG favicon.</p>
</body>
</html>`,
        codeCaption: 'Configuring document <title> and <link rel="icon"> inside <head>',
      },
      {
        id: 'htmg-02-04',
        title: '2.4 HTML Tables',
        summary:
          'Build structured data tables with <caption>, <thead>, <tbody>, <tfoot>, colspan/rowspan merges, and zebra-striped CSS.',
        notes: [
          'Organize semantic sections with <thead>, <tbody>, and <tfoot>; add <caption> as an accessible table title.',
          'Merge horizontal columns with colspan="N" and vertical rows with rowspan="N".',
          'Use border-collapse: collapse; and tr:nth-child(even) for clean, legible styling.',
        ],
        code: `<style>
  table { border-collapse: collapse; width: 100%; font-family: system-ui, sans-serif; }
  th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
  th { background-color: #04AA6D; color: white; }
  tr:nth-child(even) { background-color: #f8fafc; }
</style>
<table>
  <caption>Monthly Savings</caption>
  <thead><tr><th>Name</th><th>Role</th><th>Score</th></tr></thead>
  <tbody>
    <tr><td>Jill Smith</td><td>Engineer</td><td>92</td></tr>
    <tr><td>Eve Jackson</td><td>Designer</td><td>96</td></tr>
    <tr><td colspan="2">Combined Team Average</td><td>94</td></tr>
  </tbody>
</table>`,
        codeCaption: 'Zebra-striped semantic HTML table with caption and colspan merge',
      },
      {
        id: 'htmg-02-05',
        title: '2.5 HTML Lists',
        summary:
          'Organize items with unordered bullet lists (<ul>), ordered numbered/lettered lists (<ol>), description lists (<dl>), and nested lists.',
        notes: [
          '<ul> displays bulleted items (customizable via list-style-type); <ol> supports type="A|a|I|i", start="N", and reversed.',
          '<dl> pairs <dt> terms with <dd> descriptions.',
          'Strip bullets with list-style: none and apply display: flex to turn a <ul> into a horizontal navigation menu.',
        ],
        code: `<div style="font-family: system-ui, sans-serif; display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; padding: 12px;">
  <div>
    <strong>Unordered (&lt;ul&gt;)</strong>
    <ul><li>Coffee</li><li>Tea<ul><li>Green Tea</li></ul></li><li>Milk</li></ul>
  </div>
  <div>
    <strong>Ordered (&lt;ol type="A"&gt;)</strong>
    <ol type="A"><li>First</li><li>Second</li><li>Third</li></ol>
  </div>
  <div>
    <strong>Description (&lt;dl&gt;)</strong>
    <dl><dt>HTML</dt><dd>Structure</dd><dt>CSS</dt><dd>Presentation</dd></dl>
  </div>
</div>`,
        codeCaption: 'Unordered nested list, alphabetic ordered list, and description list',
      },
    ],
  },
  {
    id: 'htmg-ch-03',
    number: 3,
    title: '3. Layout, Blocks, Classes, Elements',
    level: 'Intermediate',
    description:
      'Master block vs. inline elements, classes/IDs, global attributes, inline JavaScript, semantic landmarks, responsive CSS Grid/Flexbox layouts, entities, and SEO metadata.',
    topics: [
      {
        id: 'htmg-03-01',
        title: '3.1 Block & Inline, Div, Classes, Id',
        summary:
          'Distinguish full-width block elements from inline text containers, and style reusable .class groups vs. unique #id targets.',
        notes: [
          'Block elements (<div>, <p>, <h1>, <section>) begin on a new line and expand to full width.',
          'Inline elements (<span>, <a>, <em>) flow inline within text without breaking lines.',
          'A class can appear on many elements (.card); an id must be unique across the page (#hero).',
        ],
        code: `<style>
  .city { background: #1e293b; color: white; padding: 12px; margin-bottom: 8px; border-radius: 8px; }
  #mainHeader { background: #dbeafe; color: #1e3a8a; padding: 10px; border-radius: 6px; text-align: center; }
</style>
<div style="font-family: system-ui, sans-serif;">
  <h2 id="mainHeader">Unique #mainHeader</h2>
  <div class="city"><h3>London</h3><p>Capital with <span style="color: #34d399; font-weight: bold;">inline span</span> highlight.</p></div>
  <div class="city"><h3>Paris</h3><p>Reusing the .city class.</p></div>
</div>`,
        codeCaption: 'Block div containers, inline span styling, #id selector, and reusable .class',
      },
      {
        id: 'htmg-03-02',
        title: '3.2 Global Attributes, Buttons, Iframes',
        summary:
          'Apply universal attributes (data-*, contenteditable, tabindex, title) alongside interactive buttons and embedded iframes.',
        notes: [
          'Global attributes like id, class, style, title, hidden, tabindex, draggable, contenteditable, and data-* work on any HTML element.',
          'Buttons support type="button|submit|reset" and disabled.',
          '<iframe> embeds an isolated browsing context; keep untrusted embeds locked down with sandbox.',
        ],
        code: `<div style="font-family: system-ui, sans-serif; padding: 14px;">
  <p contenteditable="true" data-role="note" title="Click to edit!" style="border: 1px dashed #94a3b8; padding: 8px; border-radius: 6px;">
    Editable note (try clicking and typing here!).
  </p>
  <button type="button" onclick="this.textContent='Clicked!'" style="background:#04AA6D; color:#fff; border:none; padding:10px 18px; border-radius:6px; cursor:pointer;">Click Me!</button>
  <button type="button" disabled style="margin-left:8px; padding:10px 18px; opacity:.5;">Disabled</button>
</div>`,
        codeCaption: 'contenteditable, custom data-role attribute, and active/disabled buttons',
      },
      {
        id: 'htmg-03-03',
        title: '3.3 HTML JavaScript, File Paths, Head',
        summary:
          'Connect interactive <script> logic to DOM elements, understand relative/root file paths, and structure <head> metadata.',
        notes: [
          'Use <script> (or <script src="app.js" defer>) to wire dynamic DOM behavior; provide <noscript> fallback text.',
          'Relative paths resolve from the current page (images/pic.jpg, ../up.jpg), while /from-root resolves from the domain root.',
          '<head> permits <title>, <style>, <meta>, <link>, <script>, and <base>.',
        ],
        code: `<div style="font-family: system-ui, sans-serif; padding: 14px;">
  <p id="demo">Original DOM Text</p>
  <button type="button" onclick="toggleMsg()" style="background:#1e40af; color:#fff; border:none; padding:8px 14px; border-radius:6px; cursor:pointer;">Run Script</button>
  <script>
    function toggleMsg() {
      const el = document.getElementById('demo');
      el.textContent = 'Updated dynamically by JavaScript!';
      el.style.color = '#04AA6D';
      el.style.fontWeight = '700';
    }
  </script>
</div>`,
        codeCaption: 'DOM update via inline <script> event handler',
      },
      {
        id: 'htmg-03-04',
        title: '3.4 HTML Layout (Float, Flexbox, Grid) and Semantic Elements',
        summary:
          'Replace generic <div> soup with semantic <header>, <nav>, <main>, <article>, <aside>, and <footer> inside Flexbox and Grid layouts.',
        notes: [
          'Semantic elements clarify document regions for search engines, screen readers, and assistive tools.',
          'Use Flexbox (display: flex) for one-dimensional rows/columns and CSS Grid (display: grid) for two-dimensional tracks.',
        ],
        code: `<style>
  .layout-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 12px; font-family: system-ui, sans-serif; }
  header, footer { grid-column: span 2; background: #0f172a; color: white; padding: 12px; border-radius: 6px; }
  article { background: #f8fafc; padding: 12px; border: 1px solid #cbd5e1; border-radius: 6px; }
  aside { background: #ecfdf5; padding: 12px; border: 1px solid #a7f3d0; border-radius: 6px; }
</style>
<div class="layout-grid">
  <header><strong>&lt;header&gt; &amp; &lt;nav&gt;</strong> · Home | Courses</header>
  <article><h3>&lt;article&gt;</h3><p>Primary independent content area.</p></article>
  <aside><h4>&lt;aside&gt;</h4><p>Related notes &amp; tips.</p></aside>
  <footer>&lt;footer&gt; © 2026</footer>
</div>`,
        codeCaption: 'Semantic HTML5 regions laid out with CSS Grid',
      },
      {
        id: 'htmg-03-05',
        title: '3.5 HTML Responsive, Computer Code, Dialog, Details',
        summary:
          'Build responsive auto-fit cards, display formatted code/keyboard tags (<code>, <kbd>, <samp>), and use native <details> and <dialog>.',
        notes: [
          'Always include <meta name="viewport" content="width=device-width, initial-scale=1.0"> for mobile responsiveness.',
          'Use <code>, <kbd>, <samp>, and <var> to represent inline technical snippets and shortcuts semantically.',
          'Native <details>/<summary> and <dialog> provide accessible accordions and modals with minimal JavaScript.',
        ],
        code: `<div style="font-family: system-ui, sans-serif; padding: 14px;">
  <p>Shortcut: <kbd style="background:#e2e8f0; padding:2px 6px; border-radius:4px;">Ctrl + S</kbd> · Code: <code>let x = 5;</code></p>
  <details open style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px;">
    <summary style="cursor:pointer; font-weight:600;">Click to toggle native &lt;details&gt; accordion</summary>
    <p style="margin-bottom:0; color:#475569;">Native expandable content requires zero JavaScript!</p>
  </details>
</div>`,
        codeCaption: 'Keyboard <kbd> badge, <code>, and native expandable <details>',
      },
      {
        id: 'htmg-03-06',
        title: '3.6 Style Guide, Entities, Symbols, Emojis, Charsets, Language, URL Encoding',
        summary:
          'Follow clean HTML conventions and render reserved symbols, currency/math entities, UTF-8 emojis, and language attributes.',
        notes: [
          'HTML style guide: use <!DOCTYPE html>, lowercase tags, quoted attributes, lang="", UTF-8 charset, and descriptive alt text.',
          'Escape reserved characters with entities: &lt; (<), &gt; (>), &amp; (&), &copy; (©), &nbsp;.',
          'Declare <meta charset="UTF-8"> so international text and emojis display reliably.',
        ],
        code: `<div style="font-family: system-ui, sans-serif; padding: 14px;">
  <p>Reserved entities: 5 &lt; 10 &amp; 20 &gt; 10 · Price: &euro;49 / &#8377;4,200 · &copy; 2026</p>
  <p style="font-size: 28px; margin: 6px 0;">UTF-8 Emojis: &#128640; &#128187; &#10024;</p>
</div>`,
        codeCaption: 'Character entities (&lt;, &amp;, &euro;, &#8377;) and UTF-8 emojis',
      },
      {
        id: 'htmg-03-07',
        title: '3.7 Performance and SEO',
        summary:
          'Accelerate initial page loads and maximize search visibility with defer scripts, lazy images, canonical links, meta descriptions, and OpenGraph tags.',
        notes: [
          'Performance: defer non-critical scripts, lazy-load below-the-fold images (loading="lazy"), serve WebP/AVIF, and declare width/height.',
          'SEO: write a unique 50–60 character <title>, 150–160 character meta description, one clear <h1>, canonical URL, and OpenGraph tags.',
        ],
        code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Learn Semantic HTML — Performance &amp; SEO Guide</title>
  <meta name="description" content="Master HTML structure, lazy loading, and search metadata cleanly.">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="https://example.com/html">
  <meta property="og:title" content="Learn Semantic HTML">
</head>
<body style="font-family: system-ui, sans-serif; padding: 14px;">
  <h1>SEO-Ready Document Structure</h1>
  <p>Inspect the &lt;head&gt; tags above: meta description, robots, canonical link, and og:title.</p>
</body>
</html>`,
        codeCaption: 'Essential SEO, canonical, and OpenGraph metadata in <head>',
      },
    ],
  },
  {
    id: 'htmg-ch-04',
    number: 4,
    title: '4. Forms, Graphics, Media',
    level: 'Intermediate',
    description:
      'Collect and validate user input using forms, modern HTML5 input controls, progress/meter indicators, 2D Canvas & SVG graphics, and audio/video tags.',
    topics: [
      {
        id: 'htmg-04-01',
        title: '4.1 HTML Forms and Form Elements',
        summary:
          'Wire accessible forms using <label for>, text/password inputs, radio groups, checkboxes, <select> dropdowns, <textarea>, and <datalist>.',
        notes: [
          'Link every <label for="id"> to its input id so screen readers and clicks focus cleanly.',
          'Every submitted control requires a name attribute.',
          'Radio buttons sharing the same name enforce single-choice selection; <fieldset>/<legend> groups related inputs.',
        ],
        code: `<form onsubmit="event.preventDefault(); this.querySelector('output').textContent='Submitted!';" style="font-family: system-ui, sans-serif; max-width: 380px; padding: 12px; border: 1px solid #cbd5e1; border-radius: 8px;">
  <label for="fname"><strong>Name:</strong></label><br>
  <input type="text" id="fname" name="fname" value="Ada" style="margin: 4px 0 10px; padding: 6px; width: 100%; box-sizing: border-box;"><br>
  <label for="track"><strong>Track:</strong></label>
  <select id="track" name="track">
    <option value="html">HTML5</option>
    <option value="css" selected>CSS3</option>
  </select>
  <button type="submit" style="margin-left: 8px; padding: 6px 14px; background:#04AA6D; color:#fff; border:none; border-radius:4px; cursor:pointer;">Send</button>
  <output style="display:block; margin-top:8px; color:#04AA6D; font-weight:600;"></output>
</form>`,
        codeCaption: 'Accessible form with <label>, <input>, <select>, and live <output>',
      },
      {
        id: 'htmg-04-02',
        title: '4.2 Input Types and Input Attributes',
        summary:
          'Leverage native HTML5 controls for email, number, range slider, date, color picker, placeholder, required, and pattern.',
        notes: [
          'Specialized types (email, url, tel, number, range, date, color, file) trigger tailored mobile keyboards and built-in pickers.',
          'Constraints include min, max, step, minlength, maxlength, pattern, readonly, disabled, and required.',
        ],
        code: `<div style="font-family: system-ui, sans-serif; display: grid; gap: 10px; max-width: 340px; padding: 12px;">
  <label>Email: <input type="email" placeholder="you@example.com" required></label>
  <label>Quantity (1–5): <input type="number" min="1" max="5" value="3"></label>
  <label>Volume: <input type="range" min="0" max="100" value="65"></label>
  <label>Accent Color: <input type="color" value="#04AA6D"></label>
  <label>Date: <input type="date" value="2026-12-15"></label>
</div>`,
        codeCaption: 'Interactive HTML5 email, number, range, color, and date inputs',
      },
      {
        id: 'htmg-04-03',
        title: '4.3 Form Validation, Progress and Meter',
        summary:
          'Enforce declarative client-side validation with required/pattern/:valid/:invalid CSS, and display task progress with <progress> and <meter>.',
        notes: [
          'Browsers automatically validate required, type="email", minlength, min/max, and regex pattern before submission.',
          'CSS pseudo-classes :valid and :invalid provide instant visual feedback.',
          'Use <progress> for completion of a task and <meter> for scalar gauges within a known range.',
        ],
        code: `<style>
  .val-input:valid { border: 2px solid #04AA6D; }
  .val-input:invalid { border: 2px solid #dc2626; }
</style>
<div style="font-family: system-ui, sans-serif; display: grid; gap: 10px; max-width: 340px; padding: 12px;">
  <label>Username (2+ chars): <input class="val-input" type="text" required minlength="2" value="Nani"></label>
  <label>Download Progress (68%): <progress value="68" max="100"></progress></label>
  <label>Disk Usage (60%): <meter value="0.6" min="0" max="1" low="0.3" high="0.8" optimum="0.5">60%</meter></label>
</div>`,
        codeCaption: 'Live CSS :valid/:invalid styling alongside <progress> and <meter>',
      },
      {
        id: 'htmg-04-04',
        title: '4.4 HTML Canvas and SVG',
        summary:
          'Draw pixel-based 2D scenes with <canvas> + JavaScript and crisp resolution-independent vector graphics with <svg>.',
        notes: [
          '<canvas> renders procedural 2D shapes, gradients, and animations onto a bitmap via getContext("2d").',
          '<svg> defines scalable vector primitives (<rect>, <circle>, <polygon>, <text>) directly in the DOM so they never pixelate.',
        ],
        code: `<div style="display:flex; gap:16px; flex-wrap:wrap; padding:12px;">
  <canvas id="myCanvas" width="200" height="120" style="border:1px solid #cbd5e1; border-radius:6px;"></canvas>
  <svg width="200" height="120" style="border:1px solid #cbd5e1; border-radius:6px;">
    <rect x="12" y="14" width="90" height="50" rx="8" fill="#fb7185" stroke="#0f172a" stroke-width="2"/>
    <circle cx="145" cy="55" r="32" fill="#38bdf8"/>
    <text x="14" y="102" font-size="13" font-family="system-ui, sans-serif">Crisp SVG Vector</text>
  </svg>
  <script>
    const ctx = document.getElementById("myCanvas").getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 200, 0);
    g.addColorStop(0, "#04AA6D"); g.addColorStop(1, "#0284c7");
    ctx.fillStyle = g; ctx.fillRect(15, 20, 170, 50);
    ctx.fillStyle = "#fff"; ctx.font = "14px sans-serif"; ctx.fillText("2D Canvas Gradient", 32, 50);
  </script>
</div>`,
        codeCaption: 'Side-by-side 2D Canvas gradient and declarative SVG vector art',
      },
      {
        id: 'htmg-04-05',
        title: '4.5 HTML Media: Video, Audio, YouTube',
        summary:
          'Embed native <video> and <audio> players with multiple <source> fallbacks, <track> captions, controls, and responsive iframes.',
        notes: [
          '<video> supports controls, muted, loop, poster, preload="metadata", and <track kind="subtitles"> for accessibility.',
          'Provide fallback <source> formats (mp4/webm for video; mp3/ogg for audio) plus fallback text.',
          'Browsers block unmuted autoplay; include muted alongside autoplay when autoplaying media.',
        ],
        code: `<div style="font-family: system-ui, sans-serif; padding: 14px; border: 1px solid #cbd5e1; border-radius: 8px; max-width: 380px;">
  <h4 style="margin-top: 0;">Native HTML5 &lt;video&gt; &amp; &lt;audio&gt; Template</h4>
  <video width="340" height="140" controls preload="metadata" style="background:#0f172a; border-radius:6px; width:100%;">
    <source src="movie.mp4" type="video/mp4">
    Your browser does not support HTML video.
  </video>
  <audio controls style="margin-top:10px; width:100%;">
    <source src="clip.mp3" type="audio/mpeg">
  </audio>
</div>`,
        codeCaption: 'Native HTML5 <video> and <audio> containers with fallback messages',
      },
    ],
  },
  {
    id: 'htmg-ch-05',
    number: 5,
    title: '5. Accessibility, Web APIs, Advanced',
    level: 'Advanced',
    description:
      'Build inclusive ARIA interfaces, integrate Web Storage / Popover / Drag-and-Drop / Web Components, master the full tag reference, HTTP status codes, and capstone projects.',
    topics: [
      {
        id: 'htmg-05-01',
        title: '5.1 Web Accessibility, ARIA, Keyboard, Landmarks, Skip Links, Contrast',
        summary:
          'Ensure every user can navigate via screen readers and keyboards with ARIA labels, landmarks, skip links, visible focus rings, and WCAG contrast.',
        notes: [
          'Always provide descriptive alt="" on informative images (alt="" on decorative images) and explicit <label> tags on form inputs.',
          'Keep keyboard navigation intact: never remove :focus outlines without a high-contrast replacement, and avoid positive tabindex > 0.',
          'Use ARIA attributes (aria-label, aria-live, aria-expanded) and WCAG AA contrast (4.5:1 normal text, 3:1 large text).',
        ],
        code: `<div style="font-family: system-ui, sans-serif; padding: 14px;">
  <style>
    .skip { position: absolute; left: -999px; background: #0f172a; color: #fff; padding: 6px 10px; }
    .skip:focus { left: 10px; top: 10px; }
    .a11y-btn:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }
  </style>
  <a href="#main-content" class="skip">Skip to main content</a>
  <nav aria-label="Main Navigation" style="margin-bottom: 10px;">
    <button class="a11y-btn" aria-expanded="false" aria-label="Open menu">Menu ▾</button>
  </nav>
  <main id="main-content" role="main">
    <div role="status" aria-live="polite" style="padding:8px 12px; background:#ecfdf5; border-left:4px solid #04AA6D;">Accessible landmark &amp; live region active!</div>
  </main>
</div>`,
        codeCaption: 'Skip link, aria-label, landmark roles, and visible keyboard focus outline',
      },
      {
        id: 'htmg-05-02',
        title: '5.2 HTML Web APIs: Geolocation, Drag/Drop, Popover, Storage, Workers, SSE',
        summary:
          'Explore modern browser capabilities including the declarative Popover API, Drag-and-Drop events, Web Storage, Geolocation, Workers, and Server-Sent Events.',
        notes: [
          'The native Popover API toggles floating overlays purely via popovertarget="id" and popover attributes with light-dismiss built in.',
          'Web Storage (localStorage & sessionStorage) persists string/JSON key-value pairs cleanly in the browser.',
          'Web Workers offload CPU work off the UI thread; SSE streams live server events over HTTP.',
        ],
        code: `<div style="font-family: system-ui, sans-serif; padding: 16px;">
  <button popovertarget="mypopover" style="background:#04AA6D; color:#fff; border:none; padding:10px 16px; border-radius:6px; cursor:pointer;">Toggle Native Popover</button>
  <div id="mypopover" popover style="padding:14px 18px; border-radius:10px; border:1px solid #cbd5e1; box-shadow:0 10px 25px rgba(0,0,0,.15);">
    <strong>Native HTML Popover API!</strong><br>Click outside or toggle to dismiss.
  </div>
</div>`,
        codeCaption: 'Zero-JS declarative HTML Popover API toggle',
      },
      {
        id: 'htmg-05-03',
        title: '5.3 HTML and the DOM, Web Components, Security, Advanced Forms',
        summary:
          'Build encapsulated Shadow DOM Web Components with customElements.define, prevent XSS with textContent, and inspect FormData API patterns.',
        notes: [
          'Never assign untrusted user input to innerHTML; prefer textContent alongside HTTPS, Content-Security-Policy, and sandboxed iframes.',
          'Web Components extend HTMLElement and attach an isolated Shadow DOM so styles do not leak across components.',
          'FormData collects form fields effortlessly for async fetch POST requests.',
        ],
        code: `<div style="font-family: system-ui, sans-serif; padding: 14px;">
  <my-card name="Ada Lovelace"></my-card>
  <script>
    if (!customElements.get("my-card")) {
      class MyCard extends HTMLElement {
        connectedCallback() {
          const root = this.attachShadow({ mode: "open" });
          const p = document.createElement("p");
          p.style.cssText = "padding:12px 16px; background:#fef2f2; color:#991b1b; border-left:4px solid #b91c1c; border-radius:6px; font-weight:600;";
          p.textContent = "Shadow DOM Component: Hello, " + this.getAttribute("name");
          root.appendChild(p);
        }
      }
      customElements.define("my-card", MyCard);
    }
  </script>
</div>`,
        codeCaption: 'Encapsulated Shadow DOM Web Component safely setting textContent',
      },
      {
        id: 'htmg-05-04',
        title: '5.4 HTML Tag Reference (all main elements)',
        summary:
          'Organize the core HTML5 tag families—Document, Text, Code, Media, Lists, Tables, Forms, Semantic, and Templates—with their primary attributes.',
        notes: [
          'Grouped into Document (<head>, <meta>, <link>), Text (<h1>–<h6>, <p>, <strong>), Code (<code>, <kbd>, <pre>), Media (<img>, <svg>, <canvas>), Tables, Forms, and Semantic landmarks.',
          'Master the 14 high-frequency attributes: href, src, alt, id, class, style, title, name, value, type, placeholder, required, target, and lang.',
        ],
        code: `<table style="width:100%; border-collapse:collapse; font-family:system-ui, sans-serif; font-size:13px;">
  <thead><tr style="background:#0f172a; color:#fff;"><th style="padding:8px; text-align:left;">Group</th><th style="padding:8px; text-align:left;">Essential Tags</th></tr></thead>
  <tbody>
    <tr><td style="padding:8px; border:1px solid #cbd5e1;"><strong>Semantic</strong></td><td style="padding:8px; border:1px solid #cbd5e1;">&lt;header&gt; &lt;nav&gt; &lt;main&gt; &lt;article&gt; &lt;section&gt; &lt;aside&gt; &lt;footer&gt; &lt;details&gt; &lt;dialog&gt;</td></tr>
    <tr><td style="padding:8px; border:1px solid #cbd5e1;"><strong>Forms</strong></td><td style="padding:8px; border:1px solid #cbd5e1;">&lt;form&gt; &lt;input&gt; &lt;label&gt; &lt;select&gt; &lt;textarea&gt; &lt;button&gt; &lt;datalist&gt; &lt;progress&gt;</td></tr>
    <tr><td style="padding:8px; border:1px solid #cbd5e1;"><strong>Media &amp; Graphics</strong></td><td style="padding:8px; border:1px solid #cbd5e1;">&lt;img&gt; &lt;picture&gt; &lt;video&gt; &lt;audio&gt; &lt;canvas&gt; &lt;svg&gt;</td></tr>
  </tbody>
</table>`,
        codeCaption: 'Categorized HTML5 Element Quick Reference Table',
      },
      {
        id: 'htmg-05-05',
        title: '5.5 HTTP Status Codes and Methods',
        summary:
          'Understand how HTML forms and Web APIs communicate over HTTP methods (GET, POST, PUT, PATCH, DELETE) and standard 2xx–5xx status codes.',
        notes: [
          '2xx Success (200 OK, 201 Created, 204 No Content); 3xx Redirects (301 Permanent, 302 Found, 304 Not Modified).',
          '4xx Client errors (400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 429 Too Many Requests); 5xx Server errors (500, 502, 503, 504).',
          'HTTP verbs map CRUD operations: GET (read), POST (create), PUT (replace), PATCH (partial update), DELETE (remove).',
        ],
        code: `<div style="font-family: system-ui, sans-serif; display:grid; grid-template-columns:repeat(2,1fr); gap:10px; padding:12px;">
  <div style="padding:10px; border-radius:8px; background:#ecfdf5; border:1px solid #6ee7b7;"><strong>2xx Success</strong><br>200 OK · 201 Created · 204 No Content</div>
  <div style="padding:10px; border-radius:8px; background:#eff6ff; border:1px solid #93c5fd;"><strong>3xx Redirects</strong><br>301 Moved · 302 Found · 304 Cached</div>
  <div style="padding:10px; border-radius:8px; background:#fef2f2; border:1px solid #fca5a5;"><strong>4xx Client Errors</strong><br>400 Bad · 401 Auth · 403 Forbidden · 404 Missing</div>
  <div style="padding:10px; border-radius:8px; background:#fff7ed; border:1px solid #fdba74;"><strong>HTTP Methods</strong><br>GET · POST · PUT · PATCH · DELETE</div>
</div>`,
        codeCaption: 'Visual reference grid of HTTP status classes and request methods',
      },
      {
        id: 'htmg-05-06',
        title: '5.6 HTML Projects and Study Plan',
        summary:
          'Put all 5 chapters together by building a polished profile card component and following the 4-week HTML mastery practice schedule.',
        notes: [
          'Recommended progressive projects: personal page, quote card, hobbies list, profile card, semantic blog, validated registration form, and portfolio.',
          'Inspect every layout with browser DevTools (F12) to examine box spacing, semantics, and computed accessibility roles.',
        ],
        code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>My Profile Card</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #f1f5f9; display: flex; justify-content: center; padding: 28px; margin: 0; }
    .card { background: #fff; width: 280px; border-radius: 14px; text-align: center; box-shadow: 0 8px 20px rgba(0,0,0,.12); padding: 24px; }
    .avatar { width: 76px; height: 76px; margin: 0 auto 12px; border-radius: 50%; background: #04AA6D; color: #fff; display: grid; place-items: center; font-size: 28px; font-weight: 700; }
    .card a { display: inline-block; margin-top: 12px; padding: 8px 20px; background: #04AA6D; color: #fff; border-radius: 6px; text-decoration: none; font-weight: 600; }
  </style>
</head>
<body>
  <article class="card">
    <div class="avatar" aria-hidden="true">N</div>
    <h2 style="margin:0 0 6px;">Nani</h2>
    <p style="margin:0; color:#475569; font-size:14px;">CS Student · AI Engineering</p>
    <a href="mailto:me@example.com">Contact</a>
  </article>
</body>
</html>`,
        codeCaption: 'Complete semantic Profile Card capstone from Section 5.6',
      },
    ],
  },
];

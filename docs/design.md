# DOM Metadata Monitor: design

```
VOICE    for whoever runs SEO on a site; short English labels, no jargon beyond the metadata names
IDEA     a control room screen: dark, calm, with colour only where something needs attention
PICTURE  the form to add a URL, then the list of monitored pages with their status
COLOUR   background #020816, text #e4fbff, muted #84adc0, accent cyan #6ff3ff, warm accent #ffab4d, ok #71f6c9, warning #ffb65c, error #ff6b8c
TYPE     Bahnschrift (fallback Arial Narrow) for headings and labels; Aptos (fallback Segoe UI) for text
LAYOUT   one column of panels on a phone; on a laptop the panels sit side by side
```

- Colours live as CSS variables at the top of `public/styles.css` (`:root`). Use the variables, not new hex values.
- Status chips carry meaning (`chipClass` in `public/app.js`): green for a page that matches its baseline, amber for a change, red for a failed check, blue for a new baseline or a check in progress, grey for a paused page.
- The whole dashboard is behind Basic Auth.

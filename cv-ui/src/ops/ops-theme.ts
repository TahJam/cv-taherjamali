/**
 * /ops keeps its own look, whatever the public site's theme does (phase 9 plan, Step 1). Injected by
 * OpsAuth and OpsDashboard while /ops is mounted. Besides forcing dark, it pins everything /ops reads from
 * the site's globals: the colour tokens, the default border colour (per scheme, as it was), the fonts
 * (Space Grotesk / DM Sans, still self-hosted for /ops only) and the body letter-spacing.
 */
export const OPS_THEME_CSS = `
  :root {
    --background: 240 6% 10% !important;
    --foreground: 0 0% 98% !important;
    --card: 240 5% 12% !important;
    --card-foreground: 0 0% 98% !important;
    --muted-foreground: 240 5% 65% !important;
    --primary: 24 94% 53% !important;
    --primary-foreground: 0 0% 9% !important;
    --accent: 187 75% 55% !important;
    --font-sans: "DM Sans", system-ui, sans-serif !important;
    --font-display: "Space Grotesk", system-ui, sans-serif !important;
    color-scheme: dark;
  }
  :root.light { --border: 240 6% 85% !important; --muted: 220 6% 86% !important; }
  :root.dark { --border: 240 4% 20% !important; --muted: 240 4% 14% !important; }
  body { letter-spacing: 0.01em; }
`

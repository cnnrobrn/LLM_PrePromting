# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Prompt Link Generator is a single-page web application that converts prompts into shareable URLs for AI chat platforms (Claude, ChatGPT, Grok, Perplexity). The app is a static site deployed to Cloudflare Pages.

## Development

No build step required. The entire app is contained in `index.html` using CDN-loaded dependencies:
- React 18 via unpkg CDN
- Tailwind CSS via CDN with inline config
- Babel standalone for JSX transformation

**Local development:**
```bash
# Simply open in browser
open index.html

# Or use a local server
python -m http.server 8000
npx serve .
```

## Architecture

### Single-File Structure
Everything lives in `index.html`:
- Tailwind config (inline `<script>`)
- React components (in `<script type="text/babel">`)
- Styles (inline `<style>`)

### Key Components
- `App` - Main component with prompt state and link generation
- `ProviderCard` - Renders each AI platform with copy/open actions
- `PROVIDERS` array - Platform configuration (id, name, baseUrl, param, logo path)

### URL Generation
Links are created client-side using `encodeURIComponent()`:
```javascript
const generateUrl = (baseUrl, param, prompt) => {
  const encoded = encodeURIComponent(prompt.trim());
  return `${baseUrl}?${param}=${encoded}`;
};
```

## Deployment

Deploy to Cloudflare Pages:
```bash
wrangler pages deploy . --project-name=prompt-link-generator
```
No build command needed - set build output directory to `/` or `.`

## Future: Link Shortening Service

`spec2.md` contains specifications for extending this with a link shortening service at `llm-url.com`:
- Cloudflare Workers for redirect handling
- Cloudflare KV for URL mappings storage
- API endpoint: `POST /api/shorten`
- Short codes: 6-character alphanumeric (nanoid)

When implementing, the planned file structure is:
```
/
├── index.html              # Frontend (enhanced)
├── functions/api/shorten.js # Pages Function for API
└── workers/redirector/     # Redirect worker for llm-url.com
```

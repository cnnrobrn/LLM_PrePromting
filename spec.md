# Prompt Link Generator - Technical Specification

## Overview
A single-page web application that converts user-provided prompts into shareable URLs that pre-fill the prompt input field on various AI chat platforms.

## Deployment Target
- **Platform:** Cloudflare Pages
- **Type:** Static site (single `index.html` file OR Next.js/Vite build)
- **No backend required**

---

## Supported AI Platforms

| Platform | Base URL | Query Parameter | Logo Source |
|----------|----------|-----------------|-------------|
| Claude | `https://claude.ai/new` | `q` | [Anthropic Brand](https://upload.wikimedia.org/wikipedia/commons/0/04/Claude_AI_logo.svg) or inline SVG |
| ChatGPT | `https://chatgpt.com/` | `q` | [OpenAI Brand](https://upload.wikimedia.org/wikipedia/commons/0/04/ChatGPT_logo.svg) |
| Grok | `https://grok.com/chat` | `q` | X/xAI logo (black circle with white X) |
| Perplexity | `https://perplexity.ai/` | `q` | [Perplexity Brand](https://upload.wikimedia.org/wikipedia/commons/1/1d/Perplexity_AI_logo.svg) |

### URL Generation Logic
```javascript
const generateUrl = (baseUrl, param, prompt) => {
  const encoded = encodeURIComponent(prompt.trim());
  return `${baseUrl}?${param}=${encoded}`;
};
```

---

## Tech Stack

### Option A: Single HTML File (Simplest)
- React 18 via CDN (`unpkg.com/react@18`)
- Tailwind CSS via CDN (`cdn.tailwindcss.com`)
- Babel standalone for JSX transformation
- No build step required

### Option B: Vite + React (Recommended for iteration)
- Vite
- React 18
- Tailwind CSS
- shadcn/ui components
- Lucide React icons

---

## UI Components Required

### 1. Page Layout
- Max width: `max-w-2xl`
- Centered with `mx-auto`
- Padding: `px-4 py-16`
- Dark theme only

### 2. Header
- Title: "Prompt Link Generator"
- Subtitle: "Create shareable links that pre-fill prompts in AI assistants."
- Typography: `text-3xl font-semibold tracking-tight` for title
- Muted foreground color for subtitle

### 3. Prompt Input Section
- **Label:** "Prompt"
- **Textarea:** 
  - Min height: 160px
  - Placeholder: "Enter your prompt here..."
  - Resizable: vertical only
  - Border on focus with ring
- **Generate Button:**
  - Full width
  - Primary style (white bg, dark text in dark mode)
  - Disabled state when textarea is empty
  - Keyboard shortcut: `Cmd/Ctrl + Enter`

### 4. Results Section (conditionally rendered)
- Only visible after generating links
- List of provider cards

### 5. Provider Card (repeated for each platform)
```
┌─────────────────────────────────────────────────────────┐
│ [Logo]  Provider Name                      [Copy] [Open]│
│         https://platform.com/?q=encoded...              │
└─────────────────────────────────────────────────────────┘
```

- **Logo:** 32x32px, rounded-md, actual brand logo (SVG preferred)
- **Provider Name:** `text-sm font-medium`
- **URL Preview:** `text-xs text-muted-foreground truncate`
- **Copy Button:** Icon button, shows checkmark for 2s after copying
- **Open Button:** Icon button with external link icon, opens in new tab
- Hover state: subtle background change

---

## Design System (shadcn Dark Theme)

### Colors
```javascript
colors: {
  border: "hsl(240 3.7% 15.9%)",
  input: "hsl(240 3.7% 15.9%)",
  ring: "hsl(240 4.9% 83.9%)",
  background: "hsl(240 10% 3.9%)",
  foreground: "hsl(0 0% 98%)",
  primary: {
    DEFAULT: "hsl(0 0% 98%)",
    foreground: "hsl(240 5.9% 10%)",
  },
  secondary: {
    DEFAULT: "hsl(240 3.7% 15.9%)",
    foreground: "hsl(0 0% 98%)",
  },
  muted: {
    DEFAULT: "hsl(240 3.7% 15.9%)",
    foreground: "hsl(240 5% 64.9%)",
  },
  accent: {
    DEFAULT: "hsl(240 3.7% 15.9%)",
    foreground: "hsl(0 0% 98%)",
  },
  card: {
    DEFAULT: "hsl(240 10% 3.9%)",
    foreground: "hsl(0 0% 98%)",
  },
}
```

### Border Radius
```javascript
borderRadius: {
  lg: "0.5rem",
  md: "calc(0.5rem - 2px)",
  sm: "calc(0.5rem - 4px)",
}
```

---

## Logo Assets

### Claude (Anthropic)
SVG path for the starburst/pinwheel icon:
```svg
<svg viewBox="0 0 24 24" fill="#D97706">
  <!-- Use official Claude symbol from Wikimedia Commons or Bootstrap Icons -->
</svg>
```
Color: `#D97706` (warm orange)

### ChatGPT (OpenAI)
SVG of the OpenAI logo mark (hexagonal knot pattern)
Color: `#10A37F` (green)

### Grok (xAI)
Simple "X" logo or xAI wordmark
Color: `#FFFFFF` on dark background with subtle border

### Perplexity
Perplexity logomark
Color: `#20B2AA` (teal)

**Logo Sources:**
- Wikimedia Commons (public domain/freely licensed)
- Simple Icons (`https://simpleicons.org/`)
- Bootstrap Icons (`https://icons.getbootstrap.com/`)
- SVG Repo (`https://www.svgrepo.com/`)

---

## Functional Requirements

### F1: Prompt Input
- User can type or paste a prompt into the textarea
- No character limit enforced (URL length limits are platform-dependent)

### F2: Link Generation
- Clicking "Generate Links" creates URLs for all 4 platforms
- URLs are properly encoded using `encodeURIComponent()`
- Results section becomes visible

### F3: Copy to Clipboard
- Clicking copy button copies the full URL to clipboard
- Visual feedback: icon changes to checkmark for 2 seconds
- Uses `navigator.clipboard.writeText()` with fallback

### F4: Open Link
- Clicking open button opens URL in new tab
- Uses `target="_blank"` with `rel="noopener noreferrer"`

### F5: Keyboard Shortcut
- `Cmd+Enter` (Mac) or `Ctrl+Enter` (Windows/Linux) triggers generation

---

## Non-Functional Requirements

### NF1: Performance
- Page load < 1 second
- No external API calls
- Minimal JavaScript bundle

### NF2: Accessibility
- Proper label associations
- Keyboard navigable
- Focus states visible
- Sufficient color contrast

### NF3: Responsive Design
- Works on mobile (320px) to desktop (1440px+)
- Touch-friendly button sizes (min 44x44px tap targets)

### NF4: Browser Support
- Chrome, Firefox, Safari, Edge (latest 2 versions)
- No IE11 support required

---

## File Structure

### Option A: Single File
```
/
└── index.html      # Everything in one file
```

### Option B: Vite Project
```
/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── index.css
│   └── components/
│       ├── PromptInput.jsx
│       ├── GenerateButton.jsx
│       ├── ProviderCard.jsx
│       └── icons/
│           ├── Claude.jsx
│           ├── ChatGPT.jsx
│           ├── Grok.jsx
│           └── Perplexity.jsx
└── public/
    └── favicon.svg
```

---

## State Management

Simple `useState` hooks:
```javascript
const [prompt, setPrompt] = useState('');
const [links, setLinks] = useState({});  // { claude: '...', chatgpt: '...', ... }
const [copied, setCopied] = useState({}); // { claude: false, chatgpt: false, ... }
```

---

## Example Output URLs

Given prompt: `Hello, how are you?`

| Platform | Generated URL |
|----------|---------------|
| Claude | `https://claude.ai/new?q=Hello%2C%20how%20are%20you%3F` |
| ChatGPT | `https://chatgpt.com/?q=Hello%2C%20how%20are%20you%3F` |
| Grok | `https://grok.com/chat?q=Hello%2C%20how%20are%20you%3F` |
| Perplexity | `https://perplexity.ai/?q=Hello%2C%20how%20are%20you%3F` |

---

## What NOT to Include

- ❌ No warnings about unsupported platforms (Gemini, DeepSeek)
- ❌ No tips about needing to be logged in
- ❌ No footer or attribution
- ❌ No analytics or tracking
- ❌ No cookie banners
- ❌ No gradients or "AI-looking" design flourishes
- ❌ No animated backgrounds or particles

---

## Quality Checklist

- [ ] Clean, minimal UI following shadcn patterns
- [ ] Real brand logos (not letter placeholders)
- [ ] Light theme only
- [ ] Responsive on mobile
- [ ] Copy button shows feedback
- [ ] Keyboard shortcut works
- [ ] All links open in new tab
- [ ] No console errors
- [ ] Deploys to Cloudflare Pages successfully
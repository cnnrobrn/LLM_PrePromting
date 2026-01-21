# Prompt Link Generator

A single-page web application that converts prompts into shareable short URLs for AI chat platforms (Claude, ChatGPT, Grok, Perplexity).

## Features

- Generate short links via `llm-url.com` for easy sharing
- Supports Claude, ChatGPT, Grok, and Perplexity
- Click tracking for short links
- Direct links available as fallback

## Local Development

No build step required. Simply open the HTML file in your browser:

```bash
open index.html
```

Or use a local server:

```bash
# Python 3
python -m http.server 8000

# Node.js (npx)
npx serve .
```

Then visit `http://localhost:8000`

Note: Short link generation requires the deployed API. Locally, you'll see an error but direct links still work.

## Deployment

### Prerequisites

- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/) installed
- Cloudflare account
- Domain `llm-url.com` (or your chosen short domain) added to Cloudflare

### Step 1: Create KV Namespace

```bash
wrangler kv:namespace create LINKS_KV
```

Copy the `id` from the output. You'll need it for both configurations.

### Step 2: Configure KV Bindings

Update the KV namespace ID in both files:

**`wrangler.toml`** (root - for Pages Functions):
```toml
[[kv_namespaces]]
binding = "LINKS_KV"
id = "your-kv-namespace-id-here"
```

**`workers/redirector/wrangler.toml`**:
```toml
[[kv_namespaces]]
binding = "LINKS_KV"
id = "your-kv-namespace-id-here"
```

### Step 3: Deploy Pages (Frontend + API)

```bash
wrangler pages deploy . --project-name=prompt-link-generator
```

This deploys:
- `index.html` - the frontend
- `functions/api/shorten.js` - the `/api/shorten` endpoint

### Step 4: Deploy Redirect Worker

```bash
cd workers/redirector
npm install
wrangler deploy
```

### Step 5: Configure DNS for llm-url.com

In Cloudflare Dashboard:

1. Go to your `llm-url.com` domain
2. Add a DNS record:
   - Type: `A`
   - Name: `@`
   - Content: `192.0.2.1` (dummy IP - Workers handle traffic)
   - Proxy status: **Proxied** (orange cloud)

### Step 6: Add Worker Route

In Cloudflare Dashboard:

1. Go to **Workers & Pages** > **llm-url-redirector**
2. Go to **Settings** > **Triggers**
3. Add route: `llm-url.com/*` with zone `llm-url.com`

Or uncomment and update the routes in `workers/redirector/wrangler.toml`:

```toml
routes = [
  { pattern = "llm-url.com/*", zone_name = "llm-url.com" }
]
```

Then redeploy: `wrangler deploy`

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│              Cloudflare Pages                           │
│           (prompt-link-generator)                       │
│                                                         │
│  index.html ──► /api/shorten ──► Cloudflare KV         │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│              llm-url.com (Worker)                       │
│                                                         │
│  /aB3kX9 ──► KV lookup ──► 302 redirect to claude.ai   │
└─────────────────────────────────────────────────────────┘
```

## File Structure

```
/
├── index.html                  # Frontend
├── wrangler.toml               # Pages config
├── functions/
│   └── api/
│       └── shorten.js          # Short link API
└── workers/
    └── redirector/
        ├── src/index.js        # Redirect worker
        ├── wrangler.toml
        └── package.json
```

## Usage

1. Enter your prompt in the textarea
2. Click **Generate Links** (or press `Cmd/Ctrl + Enter`)
3. Short links are generated for each platform
4. Click the copy icon to copy a link, or the external link icon to open it directly

## Cost

Runs entirely on Cloudflare's free tier for moderate usage:
- 100K Workers requests/day
- 100K KV reads/day
- 1K KV writes/day
- 1 GB KV storage

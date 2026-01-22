# Prompt Link Generator

A single-page web application that converts prompts into shareable short URLs for AI chat platforms (Claude, ChatGPT, Grok, Perplexity).

## Features

- Generate short links for easy sharing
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

### Step 1: Create KV Namespace

```bash
wrangler kv namespace create LINKS_KV
```

Copy the `id` from the output.

### Step 2: Configure KV Binding

Update the KV namespace ID in `wrangler.toml`:

```toml
[[kv_namespaces]]
binding = "LINKS_KV"
id = "your-kv-namespace-id-here"
```

### Step 3: Create Pages Project

```bash
wrangler pages project create prompt-link-generator --production-branch=master
```

### Step 4: Deploy

```bash
wrangler pages deploy --commit-dirty=true
```

This deploys everything:
- `index.html` - the frontend
- `functions/api/shorten.js` - creates short links
- `functions/[[path]].js` - handles redirects

### Optional: Custom Domain

Add a custom domain in Cloudflare Dashboard:
1. Go to **Workers & Pages** > **prompt-link-generator**
2. Go to **Custom domains**
3. Add your domain

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│              Cloudflare Pages                           │
│           (prompt-link-generator)                       │
│                                                         │
│  /              ──► index.html (frontend)               │
│  /api/shorten   ──► Create short codes in KV            │
│  /{code}        ──► Lookup & redirect to AI platform    │
└─────────────────────────────────────────────────────────┘
```

## File Structure

```
/
├── index.html                  # Frontend
├── wrangler.toml               # Pages config
└── functions/
    ├── api/
    │   └── shorten.js          # Short link creation API
    └── [[path]].js             # Catch-all redirect handler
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

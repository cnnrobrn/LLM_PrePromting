# Prompt Link Generator

A single-page web application that converts prompts into shareable URLs for AI chat platforms (Claude, ChatGPT, Grok, Perplexity).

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

## Deploy to Cloudflare Pages

### Option 1: Git Integration (Recommended)

1. Push this repository to GitHub or GitLab
2. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com)
3. Go to **Workers & Pages** > **Create application** > **Pages**
4. Select **Connect to Git**
5. Choose your repository
6. Configure build settings:
   - **Build command:** (leave empty)
   - **Build output directory:** `/` or `.`
7. Click **Save and Deploy**

### Option 2: Direct Upload

1. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Go to **Workers & Pages** > **Create application** > **Pages**
3. Select **Upload assets**
4. Name your project
5. Drag and drop `index.html` or select it from your file system
6. Click **Deploy site**

### Option 3: Wrangler CLI

```bash
# Install Wrangler
npm install -g wrangler

# Login to Cloudflare
wrangler login

# Deploy
wrangler pages deploy . --project-name=prompt-link-generator
```

## Usage

1. Enter your prompt in the textarea
2. Click **Generate Links** (or press `Cmd/Ctrl + Enter`)
3. Click the copy icon to copy a link, or the external link icon to open it directly

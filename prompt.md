# Next Steps: Fix llm-url.com Domain

## Context

The Prompt Link Generator has been consolidated into a single Cloudflare Pages project at `prompt-link-generator.pages.dev`
. Everything works there:
- Frontend at `/`
- API at `/api/shorten`
- Redirects at `/{code}`

## Problem

The domain `llm-url.com` is showing "Not Found". This domain needs to be configured to point to the Pages project.

## Solution

Add `llm-url.com` as a custom domain to the Pages project:

1. Go to Cloudflare Dashboard
2. Navigate to **Workers & Pages** → **prompt-link-generator**
3. Go to **Custom domains** tab
4. Click **Set up a custom domain**
5. Enter `llm-url.com`
6. Follow the DNS configuration prompts

Alternatively via wrangler CLI (if supported):
```bash
wrangler pages project list
# Then check if there's a command to add custom domains
```

## Verification

After configuring, test:
```bash
curl https://llm-url.com/
curl -X POST https://llm-url.com/api/shorten -H "Content-Type: application/json" -d '{"prompt":"test"}'
```

Both should work and return the frontend / create short links.

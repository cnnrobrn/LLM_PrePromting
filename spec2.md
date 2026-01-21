# Link Shortening Service - Technical Specification

## Overview

Extend the Prompt Link Generator with a link shortening service hosted at `llm-url.com`. Users can generate short, memorable URLs that redirect to pre-filled AI chat prompts. Each platform gets its own unique short link.

## Example

**Input prompt:** "Explain quantum computing in simple terms"

**Generated short links:**
| Platform | Short URL |
|----------|-----------|
| Claude | `llm-url.com/aB3kX9` |
| ChatGPT | `llm-url.com/mP7nQ2` |
| Grok | `llm-url.com/zY4wR8` |
| Perplexity | `llm-url.com/jK6tL1` |

Each link is independent and self-contained.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Cloudflare Pages                         │
│                  (prompt-link-generator)                    │
│                                                             │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────────┐ │
│  │ index.html  │───▶│ API Call    │───▶│ Cloudflare      │ │
│  │ (Frontend)  │    │ /api/shorten│    │ Worker          │ │
│  └─────────────┘    └─────────────┘    └────────┬────────┘ │
│                                                  │          │
└──────────────────────────────────────────────────┼──────────┘
                                                   │
                                                   ▼
┌─────────────────────────────────────────────────────────────┐
│                     Cloudflare KV                           │
│                   (URL Mappings Store)                      │
│                                                             │
│  Key: "aB3kX9"                                              │
│  Value: {                                                   │
│    "platform": "claude",                                    │
│    "prompt": "Explain quantum computing...",                │
│    "created": "2024-01-15T10:30:00Z",                      │
│    "clicks": 0                                              │
│  }                                                          │
│                                                             │
│  Key: "mP7nQ2"                                              │
│  Value: {                                                   │
│    "platform": "chatgpt",                                   │
│    "prompt": "Explain quantum computing...",                │
│    "created": "2024-01-15T10:30:00Z",                      │
│    "clicks": 0                                              │
│  }                                                          │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                   llm-url.com (Worker)                      │
│                                                             │
│  /aB3kX9  ──▶  Look up KV  ──▶  Redirect to claude.ai      │
│  /mP7nQ2  ──▶  Look up KV  ──▶  Redirect to chatgpt.com    │
│  /zY4wR8  ──▶  Look up KV  ──▶  Redirect to grok.com       │
│  /jK6tL1  ──▶  Look up KV  ──▶  Redirect to perplexity.ai  │
└─────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| Frontend | Existing index.html (enhanced) |
| API | Cloudflare Workers |
| Database | Cloudflare KV |
| Domain | llm-url.com |
| Hosting | Cloudflare Pages + Workers |

---

## URL Structure

### Short Link Format

- **Pattern:** `llm-url.com/{code}`
- **Length:** 6 characters
- **Characters:** alphanumeric (a-z, A-Z, 0-9)
- **Generation:** nanoid or similar
- **Examples:** `aB3kX9`, `mP7nQ2`, `zY4wR8`

Each short code maps to exactly one platform + prompt combination.

---

## API Endpoints

### POST /api/shorten

Creates new short links for a prompt (one per platform).

**Request:**
```json
{
  "prompt": "Explain quantum computing in simple terms"
}
```

**Response:**
```json
{
  "prompt": "Explain quantum computing in simple terms",
  "links": {
    "claude": {
      "id": "aB3kX9",
      "url": "https://llm-url.com/aB3kX9"
    },
    "chatgpt": {
      "id": "mP7nQ2",
      "url": "https://llm-url.com/mP7nQ2"
    },
    "grok": {
      "id": "zY4wR8",
      "url": "https://llm-url.com/zY4wR8"
    },
    "perplexity": {
      "id": "jK6tL1",
      "url": "https://llm-url.com/jK6tL1"
    }
  },
  "created": "2024-01-15T10:30:00Z"
}
```

### GET /{code}

Looks up the short code and redirects to the target AI platform.

**Response:** `302 Redirect` to target URL

**Error:** `404 Not Found` if code doesn't exist

### GET /api/stats/{code} (Optional)

Returns click statistics for a short link.

**Response:**
```json
{
  "id": "aB3kX9",
  "platform": "claude",
  "created": "2024-01-15T10:30:00Z",
  "clicks": 42
}
```

---

## Data Model

### KV Store Structure

Each short code is a separate KV entry:

**Key:** Short code (e.g., `aB3kX9`)

**Value:**
```json
{
  "platform": "claude",
  "prompt": "The original prompt text",
  "created": "2024-01-15T10:30:00Z",
  "clicks": 0
}
```

**TTL:** Optional expiration (null = permanent)

### Platform Configuration

```javascript
const PLATFORMS = {
  claude: { baseUrl: 'https://claude.ai/new', param: 'q' },
  chatgpt: { baseUrl: 'https://chatgpt.com/', param: 'q' },
  grok: { baseUrl: 'https://grok.com/chat', param: 'q' },
  perplexity: { baseUrl: 'https://perplexity.ai/', param: 'q' },
};
```

---

## Cloudflare Worker Implementation

### Redirect Worker (llm-url.com)

```javascript
const PLATFORMS = {
  claude: { baseUrl: 'https://claude.ai/new', param: 'q' },
  chatgpt: { baseUrl: 'https://chatgpt.com/', param: 'q' },
  grok: { baseUrl: 'https://grok.com/chat', param: 'q' },
  perplexity: { baseUrl: 'https://perplexity.ai/', param: 'q' },
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Match /{code} (6 alphanumeric characters)
    const match = path.match(/^\/([a-zA-Z0-9]{6})$/);
    if (!match) {
      return new Response('Not Found', { status: 404 });
    }

    const code = match[1];
    const data = await env.LINKS_KV.get(code, 'json');

    if (!data) {
      return new Response('Link not found', { status: 404 });
    }

    const platform = PLATFORMS[data.platform];
    if (!platform) {
      return new Response('Invalid platform', { status: 500 });
    }

    const targetUrl = `${platform.baseUrl}?${platform.param}=${encodeURIComponent(data.prompt)}`;

    // Increment click count (fire and forget)
    env.ctx.waitUntil(incrementClicks(env, code, data));

    return Response.redirect(targetUrl, 302);
  }
};

async function incrementClicks(env, code, data) {
  data.clicks = (data.clicks || 0) + 1;
  await env.LINKS_KV.put(code, JSON.stringify(data));
}
```

### Shorten API Worker

```javascript
import { nanoid } from 'nanoid';

const PLATFORMS = ['claude', 'chatgpt', 'grok', 'perplexity'];

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const { prompt } = await request.json();

    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      return new Response(JSON.stringify({ error: 'Prompt is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (prompt.length > 10000) {
      return new Response(JSON.stringify({ error: 'Prompt too long (max 10,000 characters)' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const trimmedPrompt = prompt.trim();
    const created = new Date().toISOString();
    const baseUrl = 'https://llm-url.com';
    const links = {};

    // Generate a unique short code for each platform
    for (const platform of PLATFORMS) {
      const code = nanoid(6);
      const data = {
        platform,
        prompt: trimmedPrompt,
        created,
        clicks: 0
      };

      await env.LINKS_KV.put(code, JSON.stringify(data));

      links[platform] = {
        id: code,
        url: `${baseUrl}/${code}`
      };
    }

    return new Response(JSON.stringify({
      prompt: trimmedPrompt,
      links,
      created
    }), {
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  }
};
```

---

## Frontend Changes

### Updated UI Flow

1. User enters prompt
2. User clicks "Generate Links"
3. **New:** Toggle option: "Create short links"
4. If enabled, calls `/api/shorten` API
5. Results show short URLs instead of (or alongside) direct URLs

### New UI Components

#### Short Link Toggle
```
┌─────────────────────────────────────────────────────────────┐
│ [Toggle] Create short links via llm-url.com                 │
└─────────────────────────────────────────────────────────────┘
```

#### Provider Card (with short link)
```
┌─────────────────────────────────────────────────────────────┐
│ [Logo]  Claude                              [Copy] [Open]   │
│         llm-url.com/aB3kX9                                  │
└─────────────────────────────────────────────────────────────┘
```

#### Provider Card (expanded view showing both)
```
┌─────────────────────────────────────────────────────────────┐
│ [Logo]  Claude                              [Copy] [Open]   │
│         Short: llm-url.com/aB3kX9           [Copy]          │
│         Direct: claude.ai/new?q=...         [Copy]          │
└─────────────────────────────────────────────────────────────┘
```

---

## Cloudflare Setup

### 1. Create KV Namespace

```bash
wrangler kv:namespace create LINKS_KV
wrangler kv:namespace create LINKS_KV --preview
```

### 2. Configure wrangler.toml

```toml
name = "llm-url-redirector"
main = "src/worker.js"
compatibility_date = "2024-01-01"

routes = [
  { pattern = "llm-url.com/*", zone_name = "llm-url.com" }
]

[[kv_namespaces]]
binding = "LINKS_KV"
id = "your-kv-namespace-id"
preview_id = "your-preview-kv-namespace-id"
```

### 3. DNS Configuration

Add Cloudflare as DNS for llm-url.com:
- `A` record: `@` → `192.0.2.1` (proxied)
- Or `AAAA` record: `@` → `100::` (proxied)

The dummy IP is required; Workers handle all traffic when proxied.

### 4. Deploy

```bash
wrangler deploy
```

---

## Rate Limiting

| Endpoint | Limit |
|----------|-------|
| POST /api/shorten | 30 requests/minute per IP |
| GET /{code} | 300 requests/minute per IP |

Implement via Cloudflare Rate Limiting rules or in-Worker logic.

---

## Optional Enhancements

### Custom Short Codes
Allow users to request a custom code (if available):
```json
{
  "prompt": "...",
  "customCodes": {
    "claude": "quantum",
    "chatgpt": "quantum-gpt"
  }
}
```
Result: `llm-url.com/quantum` → Claude

### Expiring Links
Add optional TTL:
```json
{
  "prompt": "...",
  "expiresIn": "7d"
}
```
Set KV expiration: `await env.LINKS_KV.put(code, data, { expirationTtl: 604800 })`

### Bulk Stats Endpoint
Get stats for all links from a creation batch:
```
GET /api/stats?codes=aB3kX9,mP7nQ2,zY4wR8,jK6tL1
```

### QR Codes
Generate QR codes client-side using a library like `qrcode.js`.

---

## Security Considerations

1. **Prompt Validation:** Max 10,000 characters, sanitize input
2. **Rate Limiting:** Prevent spam link creation
3. **No PII Storage:** Only store prompt text, no user data
4. **HTTPS Only:** Enforce HTTPS on llm-url.com
5. **Code Collision:** nanoid with 6 chars = 56 billion combinations; check for existence before saving if concerned
6. **Content Filtering:** Optional moderation for abuse prevention

---

## Cost Estimate (Cloudflare)

| Resource | Free Tier | Expected Usage |
|----------|-----------|----------------|
| Workers requests | 100K/day | Well within |
| KV reads | 100K/day | Well within |
| KV writes | 1K/day | ~4 writes per prompt (one per platform) |
| KV storage | 1 GB | ~1KB per link |

**Estimated cost:** Free tier should suffice for moderate usage.

---

## File Structure

```
/
├── index.html              # Enhanced frontend
├── functions/
│   └── api/
│       └── shorten.js      # Pages Function for API
├── workers/
│   └── redirector/
│       ├── src/
│       │   └── index.js    # Main redirect worker
│       ├── wrangler.toml
│       └── package.json
├── spec.md
├── spec2.md
└── README.md
```

---

## Migration Path

### Phase 1: Basic Shortening
- Deploy redirect Worker to llm-url.com
- Add shorten API to existing Pages project
- Add toggle to frontend
- Each platform gets unique short code

### Phase 2: Analytics
- Add click tracking (already in data model)
- Build simple stats endpoint

### Phase 3: Enhancements
- Custom codes
- Expiring links
- QR code generation

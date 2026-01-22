// Cloudflare Pages Function for /api/shorten
// Generates short links for each AI platform

const PLATFORMS = ['claude', 'chatgpt', 'grok', 'perplexity'];
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const CODE_LENGTH = 6;

// Simple nanoid-like implementation for Cloudflare Workers
function generateCode(length = CODE_LENGTH) {
  const randomValues = new Uint8Array(length);
  crypto.getRandomValues(randomValues);
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ALPHABET[randomValues[i] % ALPHABET.length];
  }
  return code;
}

// Generate a unique code that doesn't exist in KV
async function generateUniqueCode(kv, maxAttempts = 10) {
  for (let i = 0; i < maxAttempts; i++) {
    const code = generateCode();
    const existing = await kv.get(code);
    if (!existing) {
      return code;
    }
  }
  throw new Error('Failed to generate unique code after maximum attempts');
}

export async function onRequestPost(context) {
  const { request, env } = context;

  // Check for KV binding
  if (!env.LINKS_KV) {
    return new Response(
      JSON.stringify({ error: 'Service not configured. LINKS_KV binding is missing.' }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(
      JSON.stringify({ error: 'Invalid JSON body' }),
      {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }

  const { prompt } = body;

  // Validate prompt
  if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
    return new Response(
      JSON.stringify({ error: 'Prompt is required' }),
      {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }

  if (prompt.length > 10000) {
    return new Response(
      JSON.stringify({ error: 'Prompt too long (max 10,000 characters)' }),
      {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }

  const trimmedPrompt = prompt.trim();
  const created = new Date().toISOString();
  // Use the request origin so short links work on any domain
  const origin = new URL(request.url).origin;
  const links = {};

  try {
    // Generate a unique short code for each platform
    for (const platform of PLATFORMS) {
      const code = await generateUniqueCode(env.LINKS_KV);
      const data = {
        platform,
        prompt: trimmedPrompt,
        created,
        clicks: 0,
      };

      await env.LINKS_KV.put(code, JSON.stringify(data));

      links[platform] = {
        id: code,
        url: `${origin}/${code}`,
      };
    }

    return new Response(
      JSON.stringify({
        prompt: trimmedPrompt,
        links,
        created,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Failed to create short links', details: error.message }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }
}

// Handle CORS preflight
export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    },
  });
}

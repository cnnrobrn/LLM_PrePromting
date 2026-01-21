// Cloudflare Worker for llm-url.com redirects
// Handles short link lookups and redirects to AI platforms

const PLATFORMS = {
  claude: { baseUrl: 'https://claude.ai/new', param: 'q' },
  chatgpt: { baseUrl: 'https://chatgpt.com/', param: 'q' },
  grok: { baseUrl: 'https://grok.com/chat', param: 'q' },
  perplexity: { baseUrl: 'https://perplexity.ai/', param: 'q' },
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Handle root path - redirect to main site or show info
    if (path === '/' || path === '') {
      return new Response(
        `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>llm-url.com - Short Links for AI Prompts</title>
  <style>
    body {
      font-family: system-ui, -apple-system, sans-serif;
      max-width: 600px;
      margin: 100px auto;
      padding: 20px;
      text-align: center;
      color: #333;
    }
    h1 { font-size: 2rem; margin-bottom: 1rem; }
    p { color: #666; line-height: 1.6; }
    a { color: #0066cc; }
  </style>
</head>
<body>
  <h1>llm-url.com</h1>
  <p>Short links for AI chat prompts.</p>
  <p>Create short links at <a href="https://prompt-link-generator.pages.dev">Prompt Link Generator</a></p>
</body>
</html>`,
        {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        }
      );
    }

    // Handle stats API endpoint
    if (path.startsWith('/api/stats/')) {
      const code = path.replace('/api/stats/', '');
      if (!code || !/^[a-zA-Z0-9]{6}$/.test(code)) {
        return new Response(JSON.stringify({ error: 'Invalid code format' }), {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }

      const data = await env.LINKS_KV.get(code, 'json');
      if (!data) {
        return new Response(JSON.stringify({ error: 'Link not found' }), {
          status: 404,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }

      return new Response(
        JSON.stringify({
          id: code,
          platform: data.platform,
          created: data.created,
          clicks: data.clicks || 0,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        }
      );
    }

    // Match /{code} (6 alphanumeric characters)
    const match = path.match(/^\/([a-zA-Z0-9]{6})$/);
    if (!match) {
      return new Response('Not Found', { status: 404 });
    }

    const code = match[1];
    const data = await env.LINKS_KV.get(code, 'json');

    if (!data) {
      return new Response(
        `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Link Not Found - llm-url.com</title>
  <style>
    body {
      font-family: system-ui, -apple-system, sans-serif;
      max-width: 600px;
      margin: 100px auto;
      padding: 20px;
      text-align: center;
      color: #333;
    }
    h1 { font-size: 2rem; margin-bottom: 1rem; color: #c00; }
    p { color: #666; line-height: 1.6; }
    a { color: #0066cc; }
  </style>
</head>
<body>
  <h1>Link Not Found</h1>
  <p>This short link does not exist or has expired.</p>
  <p>Create new short links at <a href="https://prompt-link-generator.pages.dev">Prompt Link Generator</a></p>
</body>
</html>`,
        {
          status: 404,
          headers: { 'Content-Type': 'text/html' },
        }
      );
    }

    const platform = PLATFORMS[data.platform];
    if (!platform) {
      return new Response('Invalid platform configuration', { status: 500 });
    }

    const targetUrl = `${platform.baseUrl}?${platform.param}=${encodeURIComponent(data.prompt)}`;

    // Increment click count (fire and forget)
    ctx.waitUntil(incrementClicks(env, code, data));

    return Response.redirect(targetUrl, 302);
  },
};

async function incrementClicks(env, code, data) {
  try {
    data.clicks = (data.clicks || 0) + 1;
    await env.LINKS_KV.put(code, JSON.stringify(data));
  } catch {
    // Silently fail - click tracking is not critical
  }
}

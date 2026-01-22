// Catch-all Pages Function for short link redirects
// Handles /{code} routes and redirects to AI platforms

const PLATFORMS = {
  claude: { baseUrl: 'https://claude.ai/new', param: 'q' },
  chatgpt: { baseUrl: 'https://chatgpt.com/', param: 'q' },
  grok: { baseUrl: 'https://grok.com/chat', param: 'q' },
  perplexity: { baseUrl: 'https://perplexity.ai/', param: 'q' },
};

export async function onRequest(context) {
  const { request, env, params } = context;
  const path = params.path?.join('/') || '';

  // Only handle 6-character alphanumeric codes
  // For all other paths, pass through to static assets
  if (!/^[a-zA-Z0-9]{6}$/.test(path)) {
    return context.next();
  }

  // Check for KV binding
  if (!env.LINKS_KV) {
    return new Response('Service not configured', { status: 500 });
  }

  const code = path;
  const data = await env.LINKS_KV.get(code, 'json');

  if (!data) {
    return new Response(
      `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Link Not Found</title>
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
  <p><a href="/">Create a new prompt link</a></p>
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
  context.waitUntil(incrementClicks(env, code, data));

  return Response.redirect(targetUrl, 302);
}

async function incrementClicks(env, code, data) {
  try {
    data.clicks = (data.clicks || 0) + 1;
    await env.LINKS_KV.put(code, JSON.stringify(data));
  } catch {
    // Silently fail - click tracking is not critical
  }
}

function backendBaseUrls() {
  const configured = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL;
  const urls = [];

  if (configured) urls.push(configured);
  urls.push('http://127.0.0.1:4000/api');
  urls.push('http://localhost:4000/api');
  urls.push('http://backend:4000/api');

  return [...new Set(urls.map((url) => url.replace(/\/$/, '')))].filter(Boolean);
}

function fallbackAuth(action, rawBody) {
  let body = {};

  try {
    body = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    body = {};
  }

  const email = String(body.email || '').trim().toLowerCase();
  const name = String(body.name || 'Criador POPIPLUG').trim();
  const password = String(body.password || '');

  if (action === 'me') {
    return Response.json({ ok: true, user: null });
  }

  if (!email.includes('@')) {
    return Response.json({ error: 'invalid_email', message: 'Digite um e-mail valido.' }, { status: 400 });
  }

  if (password.length < 6) {
    return Response.json({ error: 'weak_password', message: 'A senha precisa ter pelo menos 6 caracteres.' }, { status: 400 });
  }

  const user = {
    id: `local-${Buffer.from(email).toString('base64url').slice(0, 16)}`,
    email,
    name: name || email.split('@')[0],
    plan: 'free',
    credits: 30
  };

  return Response.json({
    token: `local-preview-${Date.now()}`,
    user,
    mode: 'local-preview',
    message: 'Autenticacao local ativa. Quando o backend estiver ligado, o cadastro sera salvo no banco.'
  }, { status: action === 'register' ? 201 : 200 });
}

async function forwardAuth(request, context, method) {
  const params = await context.params;
  const action = params?.action;
  const allowed = new Set(['login', 'register', 'me']);

  if (!allowed.has(action)) {
    return Response.json({ error: 'auth_route_not_found' }, { status: 404 });
  }

  const rawBody = method === 'GET' ? '' : await request.text();
  const headers = { 'Content-Type': 'application/json' };
  const token = request.headers.get('authorization');
  if (token) headers.Authorization = token;

  for (const baseUrl of backendBaseUrls()) {
    try {
      const response = await fetch(`${baseUrl}/auth/${action}`, {
        method,
        headers,
        body: method === 'GET' ? undefined : rawBody,
        cache: 'no-store'
      });

      const text = await response.text();
      return new Response(text, {
        status: response.status,
        headers: { 'Content-Type': response.headers.get('content-type') || 'application/json' }
      });
    } catch {
      // Try the next backend candidate. Local preview fallback is below.
    }
  }

  return fallbackAuth(action, rawBody);
}

export async function POST(request, context) {
  return forwardAuth(request, context, 'POST');
}

export async function GET(request, context) {
  return forwardAuth(request, context, 'GET');
}

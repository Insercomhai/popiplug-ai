function backendBaseUrl() {
  const configured = process.env.BACKEND_URL || process.env.API_INTERNAL_URL;

  if (configured && configured.startsWith('http')) {
    return configured.replace(/\/$/, '');
  }

  return 'http://popiplug-backend:4000/api';
}

export async function GET(request) {
  try {
    const authorization = request.headers.get('authorization');
    const cookie = request.headers.get('cookie');

    const response = await fetch(`${backendBaseUrl()}/models/predictions`, {
      headers: {
        ...(authorization ? { authorization } : {}),
        ...(cookie ? { cookie } : {})
      },
      cache: 'no-store'
    });

    const body = await response.text();

    return new Response(body, {
      status: response.status,
      headers: {
        'content-type': response.headers.get('content-type') || 'application/json'
      }
    });
  } catch (error) {
    return Response.json({
      status: 'ok',
      data: [],
      fallback: true,
      message: 'Predictions unavailable; using public fallback cards.'
    }, {
      status: 200
    });
  }
}

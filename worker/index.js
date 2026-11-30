const metrics = ['humedadSuelo1', 'humedadSuelo2', 'aguaRaw'];
const switches = ['bomba1', 'bomba2', 'ventilador', 'buzzer', 'hayAgua'];
const responseHeaders = { 'Cache-Control': 'no-store' };
const pagesOrigin = 'https://zarifabricio950-lab.github.io';

function failure(error, status) {
  return Response.json({ error }, { status, headers: responseHeaders });
}

async function readMonitor(request, env) {
  if (!env.ESP32_MONITOR_PASSWORD) return failure('not_linked', 503);
  if (request.headers.get('X-Monitor-Password') !== env.ESP32_MONITOR_PASSWORD) {
    return failure('invalid_password', 401);
  }
  if (request.method !== 'GET') {
    return new Response(null, { status: 405, headers: { ...responseHeaders, Allow: 'GET' } });
  }
  if (!env.ESP32_READ_URL) return failure('not_linked', 503);

  try {
    const upstream = new URL(env.ESP32_READ_URL);
    if (upstream.protocol !== 'https:' || upstream.username || upstream.password || upstream.origin === new URL(request.url).origin) {
      return failure('not_linked', 503);
    }
    const headers = new Headers({ Accept: 'application/json' });
    if (env.ESP32_READ_TOKEN) headers.set('Authorization', 'Bearer ' + env.ESP32_READ_TOKEN);
    const response = await fetch(upstream, { headers, redirect: 'error', signal: AbortSignal.timeout(4000) });
    if (!response.ok) return failure('device_unavailable', 502);
    const data = await response.json();
    if (!data || !metrics.every(key => Number.isFinite(data[key]))) return failure('invalid_reading', 502);
    const reading = Object.fromEntries(metrics.map(key => [key, data[key]]));
    for (const key of switches) {
      const value = data[key];
      if (typeof value === 'boolean' || value === 0 || value === 1) reading[key] = Boolean(value);
    }
    return Response.json(reading, { headers: responseHeaders });
  } catch {
    return failure('device_unavailable', 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/monitoreo') {
      const origin = request.headers.get('Origin');
      if (origin && origin !== pagesOrigin && origin !== url.origin) {
        return failure('origin_not_allowed', 403);
      }
      const response = request.method === 'OPTIONS'
        ? new Response(null, { status: 204, headers: responseHeaders })
        : await readMonitor(request, env);
      if (origin === pagesOrigin) {
        response.headers.set('Access-Control-Allow-Origin', pagesOrigin);
        response.headers.set('Access-Control-Allow-Methods', 'GET');
        response.headers.set('Access-Control-Allow-Headers', 'X-Monitor-Password');
      }
      response.headers.set('Vary', 'Origin');
      return response;
    }
    return env.ASSETS.fetch(request);
  }
};

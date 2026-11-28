const metrics = ['humedadSuelo1', 'humedadSuelo2', 'aguaRaw'];
const switches = ['bomba1', 'bomba2', 'ventilador', 'buzzer', 'hayAgua'];
const responseHeaders = { 'Cache-Control': 'no-store' };

function failure(error, status) {
  return Response.json({ error }, { status, headers: responseHeaders });
}

async function readMonitor(request, env) {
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
    if (url.pathname === '/api/monitoreo') return readMonitor(request, env);
    return env.ASSETS.fetch(request);
  }
};

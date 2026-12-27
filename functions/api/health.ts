import { jsonResponse } from '../_shared/firebaseAuth';

export async function onRequestGet(): Promise<Response> {
  return jsonResponse({
    ok: true,
    runtime: 'cloudflare-pages-functions',
    timestamp: new Date().toISOString(),
  });
}

import { jsonResponse, type Env } from '../../_shared/firebaseAuth';

export async function onRequestGet(context: { env: Env }): Promise<Response> {
  const url = context.env.LIVEKIT_URL?.trim();
  const apiKey = context.env.LIVEKIT_API_KEY?.trim();
  const apiSecret = context.env.LIVEKIT_API_SECRET?.trim();
  const configured = Boolean(url && apiKey && apiSecret);

  return jsonResponse({
    configured,
    serverUrl: configured ? url : null,
    missingKeys: configured
      ? []
      : [
          !url ? 'LIVEKIT_URL' : null,
          !apiKey ? 'LIVEKIT_API_KEY' : null,
          !apiSecret ? 'LIVEKIT_API_SECRET' : null,
        ].filter(Boolean),
  });
}

import { NextResponse } from 'next/server';
import QRCode from 'qrcode';

function resolveRequestOrigin(request) {
  const url = new URL(request.url);
  const queryOrigin = url.searchParams.get('origin');
  if (queryOrigin) return queryOrigin;

  const forwardedHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || url.protocol.replace(':', '');
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return url.origin;
}

export async function GET(request, context) {
  try {
    const { roomCode } = await context.params;
    const code = roomCode.toUpperCase();
    const origin = resolveRequestOrigin(request);
    const joinUrl = `${String(origin).replace(/\/$/, '')}/play/${code}`;
    const dataUrl = await QRCode.toDataURL(joinUrl, {
      width: 420,
      margin: 2,
      color: { dark: '#071912', light: '#F4EFE6' },
    });
    return NextResponse.json({ joinUrl, dataUrl });
  } catch (err) {
    console.error('[Rooms] QR error:', err);
    return NextResponse.json({ error: 'Failed to generate QR code.' }, { status: 500 });
  }
}

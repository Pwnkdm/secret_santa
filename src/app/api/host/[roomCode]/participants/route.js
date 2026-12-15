import { NextResponse } from 'next/server';
import { verifyHostRequest } from '@/lib/auth';

export async function POST(request, context) {
  const { roomCode } = await context.params;
  const auth = verifyHostRequest(request, roomCode);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  return NextResponse.json(
    { error: 'The participant roster is locked to the 14 official detectives.' },
    { status: 403 }
  );
}

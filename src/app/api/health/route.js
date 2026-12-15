import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';

export async function GET() {
  try {
    await connectDB();
    const dbConnected = mongoose.connection.readyState === 1;
    return NextResponse.json({
      ok: dbConnected,
      dbConnected,
      service: 'THE SECRET FILES 2026',
      timestamp: Date.now(),
    });
  } catch (err) {
    console.error('[Health] DB check failed:', err?.message || err);
    return NextResponse.json(
      {
        ok: false,
        dbConnected: false,
        error: 'Database connection unavailable',
        timestamp: Date.now(),
      },
      { status: 503 }
    );
  }
}

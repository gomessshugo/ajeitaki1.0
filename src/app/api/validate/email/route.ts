import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    const isValid = typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    return NextResponse.json({ ok: isValid });
  } catch (e) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}



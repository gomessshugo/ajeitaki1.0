import { NextResponse } from 'next/server';

function normalizeDigits(value: string): string {
  return (value || '').replace(/\D+/g, '');
}

export async function POST(req: Request) {
  try {
    const { phone } = await req.json();
    const digits = normalizeDigits(phone);
    // BR phone: 10 or 11 digits (with/without 9)
    const isValid = /^\d{10,11}$/.test(digits);
    return NextResponse.json({ ok: isValid, digits });
  } catch (e) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}



import { NextResponse } from 'next/server';

function onlyDigits(value: string): string {
  return (value || '').replace(/\D+/g, '');
}

function validateCPF(cpf: string): boolean {
  const s = onlyDigits(cpf);
  if (!/^\d{11}$/.test(s)) return false;
  if (/^(\d)\1{10}$/.test(s)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(s.charAt(i)) * (10 - i);
  let rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(s.charAt(9))) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(s.charAt(i)) * (11 - i);
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  return rev === parseInt(s.charAt(10));
}

function validateCNPJ(cnpj: string): boolean {
  const s = onlyDigits(cnpj);
  if (!/^\d{14}$/.test(s)) return false;
  if (/^(\d)\1{13}$/.test(s)) return false;
  const calc = (len: number) => {
    let size = len - 7;
    let sum = 0, pos = len - 7;
    for (let i = len; i >= 1; i--) {
      sum += parseInt(s.charAt(len - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    const result = sum % 11 < 2 ? 0 : 11 - (sum % 11);
    return result;
  };
  const d1 = calc(12);
  if (d1 !== parseInt(s.charAt(12))) return false;
  const d2 = calc(13);
  return d2 === parseInt(s.charAt(13));
}

export async function POST(req: Request) {
  try {
    const { value } = await req.json();
    const digits = onlyDigits(value);
    const ok = digits.length === 11 ? validateCPF(digits) : digits.length === 14 ? validateCNPJ(digits) : false;
    return NextResponse.json({ ok, type: digits.length === 11 ? 'cpf' : digits.length === 14 ? 'cnpj' : 'unknown' });
  } catch (e) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}



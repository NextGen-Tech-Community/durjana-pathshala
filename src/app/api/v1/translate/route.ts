import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawText = String(body.text || '').replace(/\s+/g, ' ').trim();
    if (!rawText) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }
    const text = rawText.slice(0, 2500);
    const from = ['auto', 'en', 'ar', 'bn'].includes(body.from) ? body.from : 'auto';
    const to = ['bn', 'en'].includes(body.to) ? body.to : 'bn';

    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(from)}&tl=${encodeURIComponent(to)}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
      },
    });
    if (!res.ok) {
      return NextResponse.json({ error: `Translation service returned ${res.status}` }, { status: 502 });
    }

    const data = await res.json();
    const segments = Array.isArray(data?.[0]) ? data[0] : [];
    const translation = segments
      .map((seg: unknown) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('')
      .trim();
    const detectedLang = typeof data?.[2] === 'string' ? data[2] : from;

    return NextResponse.json({
      original: text,
      translation: translation || text,
      detectedLang,
      targetLang: to,
    });
  } catch (err) {
    console.error('Translate API error:', err);
    return NextResponse.json({ error: 'Translation failed' }, { status: 500 });
  }
}

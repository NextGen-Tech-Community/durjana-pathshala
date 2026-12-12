import { NextResponse } from 'next/server';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export const runtime = 'nodejs';
export const maxDuration = 30;

export type TtsLang = 'bn' | 'en' | 'ar';

const VOICE_MAP: Record<string, { voice: string; lang: TtsLang }> = {
  // Bangla (Bangladesh & India)
  'bn-female': { voice: 'bn-BD-NabanitaNeural', lang: 'bn' },
  'bn-male': { voice: 'bn-BD-PradeepNeural', lang: 'bn' },
  'bn-in-female': { voice: 'bn-IN-TanishaaNeural', lang: 'bn' },
  'bn-in-male': { voice: 'bn-IN-BashkarNeural', lang: 'bn' },
  // English
  'en-female': { voice: 'en-US-AriaNeural', lang: 'en' },
  'en-male': { voice: 'en-US-GuyNeural', lang: 'en' },
  'en-gb-female': { voice: 'en-GB-SoniaNeural', lang: 'en' },
  // Arabic
  'ar-male': { voice: 'ar-SA-HamedNeural', lang: 'ar' },
  'ar-female': { voice: 'ar-SA-ZariyahNeural', lang: 'ar' },
};

function detectScriptLang(text: string): TtsLang {
  const bnMatches = text.match(/[\u0980-\u09FF]/g)?.length ?? 0;
  const arMatches = text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g)?.length ?? 0;
  const enMatches = text.match(/[A-Za-z]/g)?.length ?? 0;
  if (arMatches > bnMatches && arMatches > enMatches) return 'ar';
  if (bnMatches >= enMatches && bnMatches > 0) return 'bn';
  return 'en';
}

function resolveVoice(lang: TtsLang, voicePref?: string): string {
  if (voicePref && VOICE_MAP[voicePref] && VOICE_MAP[voicePref].lang === lang) {
    return VOICE_MAP[voicePref].voice;
  }
  const isMale = voicePref?.includes('male') && !voicePref?.includes('female');
  if (lang === 'bn') return isMale ? 'bn-BD-PradeepNeural' : 'bn-BD-NabanitaNeural';
  if (lang === 'ar') return isMale ? 'ar-SA-HamedNeural' : 'ar-SA-ZariyahNeural';
  return isMale ? 'en-US-GuyNeural' : 'en-US-AriaNeural';
}

async function synthesizeEdgeNeural(text: string, voice: string, rate: number): Promise<Buffer> {
  const tts = new MsEdgeTTS();
  const ratePct = Math.round((Math.min(2, Math.max(0.5, rate)) - 1) * 100);
  const rateStr = `${ratePct >= 0 ? '+' : ''}${ratePct}%`;

  const work = (async () => {
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text, { rate: rateStr });
    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    return Buffer.concat(chunks);
  })();

  const timeout = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Edge TTS timeout')), 9000)
  );

  try {
    return await Promise.race([work, timeout]);
  } finally {
    try {
      tts.close();
    } catch {
      // ignore close errors
    }
  }
}

function splitForGoogleTts(text: string, maxLen = 175): string[] {
  const parts: string[] = [];
  let remaining = text.trim();
  while (remaining.length > maxLen) {
    let cut = remaining.lastIndexOf(' ', maxLen);
    if (cut < 40) cut = maxLen;
    parts.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }
  if (remaining) parts.push(remaining);
  return parts;
}

async function synthesizeGoogleFallback(text: string, lang: TtsLang): Promise<Buffer> {
  const segments = splitForGoogleTts(text, 175);
  const buffers: Buffer[] = [];
  for (const seg of segments) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(seg)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      },
    });
    if (!res.ok) throw new Error(`Google TTS HTTP ${res.status}`);
    buffers.push(Buffer.from(await res.arrayBuffer()));
  }
  return Buffer.concat(buffers);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const rawText = String(body.text || '').replace(/\s+/g, ' ').trim();
    if (!rawText) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 });
    }
    const text = rawText.slice(0, 1200);
    const reqLang = String(body.lang || 'auto');
    const lang: TtsLang =
      reqLang === 'bn' || reqLang === 'en' || reqLang === 'ar'
        ? reqLang
        : detectScriptLang(text);
    const rate = Number(body.rate || 1) || 1;
    const voicePref = typeof body.voice === 'string' ? body.voice : undefined;
    const voice = resolveVoice(lang, voicePref);

    let audioBuf: Buffer;
    let engine = 'edge-neural';
    try {
      audioBuf = await synthesizeEdgeNeural(text, voice, rate);
      if (audioBuf.length < 100) throw new Error('Empty Edge TTS buffer');
    } catch (edgeErr) {
      console.warn('Edge Neural TTS fallback to Google TTS:', edgeErr instanceof Error ? edgeErr.message : edgeErr);
      audioBuf = await synthesizeGoogleFallback(text, lang);
      engine = 'google-tts';
    }

    return new NextResponse(new Uint8Array(audioBuf), {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(audioBuf.length),
        'Cache-Control': 'public, max-age=86400',
        'X-TTS-Engine': engine,
        'X-TTS-Lang': lang,
        'X-TTS-Voice': voice,
      },
    });
  } catch (err) {
    console.error('TTS API error:', err);
    return NextResponse.json({ error: 'TTS synthesis failed' }, { status: 500 });
  }
}

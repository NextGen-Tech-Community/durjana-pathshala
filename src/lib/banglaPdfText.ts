/**
 * 4-Layer Bangla / English / Arabic PDF Text Accuracy Engine
 * 1. Coordinate-aware reconstruction (prevents "বাং লা দে শ" syllable splitting)
 * 2. Bijoy / SutonnyMJ legacy ANSI -> Unicode auto-detection & conversion
 * 3. Bangla Unicode visual-order vowel & conjunct normalization
 * 4. On-demand client-side OCR (tesseract.js) for scanned image-only PDFs
 */

export interface PdfTextItemLike {
  str?: string;
  width?: number;
  height?: number;
  transform?: number[];
  hasEOL?: boolean;
  fontName?: string;
}

const BIJOY_CHAR_MAP: Record<string, string> = {
  // Vowels & Independent
  'Av': 'আ',
  'A': 'অ',
  'B': 'ই',
  'C': 'ঈ',
  'D': 'উ',
  'E': 'ঊ',
  'F': 'ঋ',
  'G': 'এ',
  'H': 'ঐ',
  'I': 'ও',
  'J': 'ঔ',
  // Consonants
  'K': 'ক',
  'L': 'খ',
  'M': 'গ',
  'N': 'ঘ',
  'O': 'ঙ',
  'P': 'চ',
  'Q': 'ছ',
  'R': 'জ',
  'S': 'ঝ',
  'T': 'ঞ',
  'U': 'ট',
  'V': 'ঠ',
  'W': 'ড',
  'X': 'ঢ',
  'Y': 'ণ',
  'Z': 'ত',
  '_': 'থ',
  '`': 'দ',
  'a': 'ধ',
  'b': 'ন',
  'c': 'প',
  'd': 'ফ',
  'e': 'ব',
  'f': 'ভ',
  'g': 'ম',
  'h': 'য',
  'i': 'র',
  'j': 'ল',
  'k': 'শ',
  'l': 'ষ',
  'm': 'স',
  'n': 'হ',
  'o': 'ড়',
  'p': 'ঢ়',
  'q': 'য়',
  'r': 'ৎ',
  's': 'ং',
  't': 'ঃ',
  'u': 'ঁ',
  // Vowel signs & modifiers
  'v': 'া',
  'w': 'ি',
  'x': 'ী',
  'y': 'ু',
  'z': 'ু',
  '~': 'ূ',
  '‚': 'ূ',
  '„': 'ৃ',
  '…': 'ৃ',
  '†': 'ে',
  '‡': 'ে',
  'ˆ': 'ৈ',
  '‰': 'ৈ',
  'Š': 'ৗ',
  '&': '্',
  '¨': '্য',
  'ª': '্র',
  '«': '্র',
  '©': 'র্',
  // Digits
  '0': '০',
  '1': '১',
  '2': '২',
  '3': '৩',
  '4': '৪',
  '5': '৫',
  '6': '৬',
  '7': '৭',
  '8': '৮',
  '9': '৯',
  // Punctuation
  '|': '।',
  '—': '—',
  '–': '–',
  // Common Bijoy conjunct glyphs
  'ÿ': 'ক্ষ',
  'Á': 'জ্ঞ',
  'Ä': 'ঞ্জ',
  'Å': 'ঞ্চ',
  'Æ': 'ঙ্গ',
  'Ç': 'ঙ্ক',
  'Ð': 'দ্ধ',
  'Ñ': 'ন্দ',
  'Ò': 'ন্থ',
  'Ó': 'ন্ত',
  'Ô': 'ন্ধ',
  'Õ': 'ম্প',
  'Ö': 'ম্ভ',
  '×': 'ম্ম',
  'Ø': 'দ্ব',
  'Ù': 'দ্ম',
  'Ú': 'ত্ম',
  'Û': 'স্ত',
  'Ü': 'স্থ',
  'Ý': 'ন্দ্ব',
  'Þ': 'প্ত',
  'ß': 'ব্দ',
  'à': 'ব্ধ',
  'á': 'ক্ত',
  'â': 'ক্র',
  'ã': 'ক্ল',
  'ä': 'ক্ট',
  'å': 'ক্স',
  'æ': 'গ্ধ',
  'ç': 'গ্ন',
  'è': 'গ্ম',
  'é': 'গ্ল',
  'ê': 'ঘ্ন',
  'ë': 'চ্চ',
  'ì': 'চ্ছ',
  'í': 'জ্জ',
  'î': 'জ্ঝ',
  'ï': 'জ্ব',
  'ð': 'ঞ্চ',
  'ñ': 'ঞ্ছ',
  'ò': 'ঞ্জ',
  'ó': 'ট্ট',
  'ô': 'ড্ড',
  'õ': 'ণ্ট',
  'ö': 'ণ্ঠ',
  '÷': 'ণ্ড',
  'ø': 'ত্ত',
  'ù': 'ত্থ',
  'ú': 'ত্ন',
  'û': 'ত্ব',
  'ü': 'দ্ম',
  'ý': 'হ্ম',
  'þ': 'হৃ',
  'µ': 'ক্র',
  '¶': 'ক্ষ',
  '·': 'ক্ত',
  '¸': 'গ্ধ',
  '¹': 'ঙ্গ',
  'º': 'ঙ্ক',
  '»': 'ন্ত',
  '¼': 'ঙ্ক',
  '½': 'ঙ্গ',
  '¾': 'জ্জ',
  '¿': 'ত্র',
  'À': 'ত্ত',
  'Â': 'ন্ধ',
  'Ã': 'ন্দ',
  'É': 'প্ত',
  'Ê': 'ব্দ',
  'Ë': 'ভ্র',
  'Ì': 'ম্ন',
  'Í': 'ম্প',
  'Î': 'ত্র',
  'Ï': 'স্ত',
  '¤': 'ম',
  '¥': '্য',
  '¦': '্ব',
  '§': 'স্',
};

export function isLikelyBijoyText(text: string, fontNames: string[] = []): boolean {
  const joinedFonts = fontNames.join(' ').toLowerCase();
  if (/sutonny|bijoy|bongshi|tonny|kongsho|rupali_ansi|kalpurush_ansi/.test(joinedFonts)) {
    return true;
  }
  // If already has significant Unicode Bangla or Arabic, it's NOT Bijoy
  const bnUnicode = text.match(/[\u0980-\u09FF]/g)?.length ?? 0;
  const arUnicode = text.match(/[\u0600-\u06FF]/g)?.length ?? 0;
  if (bnUnicode > 10 || arUnicode > 10) return false;

  // Check for signature Bijoy ANSI glyphs & patterns
  const bijoyMarkers = text.match(/[†‡ˆ‰Š¨©ª«¬®¯°±²³´µ¶·¸¹º»¼½¾¿ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿ]/g)?.length ?? 0;
  const bijoyWords = text.match(/\b(Avgvi|evsjv|K‡i|Av‡Q|n‡q|†_‡K|Ges|Zvi|GB|†mB|wKš‘|Z‡e|GKB)\b/g)?.length ?? 0;
  return bijoyMarkers >= 4 || bijoyWords >= 2;
}

export function convertBijoyToUnicode(input: string): string {
  let out = input;

  // Handle two-char vowel 'Av' -> 'আ' first
  out = out.replace(/Av/g, 'আ');

  // Map character by character
  let mapped = '';
  for (let i = 0; i < out.length; i++) {
    const ch = out[i];
    mapped += BIJOY_CHAR_MAP[ch] ?? ch;
  }

  // Reorder Reph (র্) which appears AFTER consonant in Bijoy visual order
  mapped = mapped.replace(/([\u0995-\u09B9\u09DC-\u09DF](?:\u09CD[\u0995-\u09B9\u09DC-\u09DF])*)(র্)/g, 'র্$1');

  return normalizeBanglaUnicode(mapped);
}

/**
 * Normalizes broken visual-order Bangla Unicode extracted from PDFs:
 * - Reorders pre-base vowel signs (ি, ে, ৈ) that appear BEFORE a consonant/conjunct
 * - Merges ে + া -> ো and ে + ৗ -> ৌ
 * - Removes bogus spaces inside Bangla words before vowel signs or around hasanta (্)
 */
export function normalizeBanglaUnicode(text: string): string {
  let out = text.normalize('NFC');

  // Remove zero-width noise that confuses TTS (stray BOM / soft-hyphen)
  out = out.replace(/[\u00AD\uFEFF]/g, '');

  // 1. Fix bogus spaces right after hasanta (্) first so conjuncts stay intact
  out = out.replace(/(\u09CD)\s+([\u0995-\u09B9\u09DC-\u09DF])/g, '$1$2');

  // 2. Fix visual-order pre-base vowel signs (ি, ে, ৈ) placed BEFORE consonant cluster
  // e.g. "েদশ" -> "দেশ", "িকতাব" -> "কিতাব", "েসানার" -> "সোনার"
  const consonantCluster = '([\u0995-\u09B9\u09DC-\u09DF](?:\u09CD[\u0995-\u09B9\u09DC-\u09DF])*)';
  const preVowelBeforeConsonant = new RegExp(`(^|[\\s(\\["'—–-])([\u09BF\u09C7\u09C8])${consonantCluster}`, 'g');
  out = out.replace(preVowelBeforeConsonant, '$1$3$2');

  // Also fix mid-word visual-order ে / ৈ / ি preceded by a vowel sign or independent vowel
  const midWordPreVowel = new RegExp(`([\u09BE-\u09CC\u0985-\u0994\u0981-\u0983])([\u09BF\u09C7\u09C8])${consonantCluster}`, 'g');
  out = out.replace(midWordPreVowel, '$1$3$2');

  // 3. Combine ে + া -> ো and ে + ৗ -> ৌ
  out = out.replace(/\u09C7\u09BE/g, '\u09CB');
  out = out.replace(/\u09C7\u09D7/g, '\u09CC');

  // 4. Now strip bogus spaces before post-base Bangla vowel signs, signs, and hasanta
  out = out.replace(/\s+([\u09BE\u09C0-\u09C4\u09CB\u09CC\u09CD\u09D7\u0981-\u0983])/g, '$1');

  // Fix double spaces & normalize danda spacing
  out = out.replace(/\s+([।,;:!?])/g, '$1');
  out = out.replace(/[ \t]{2,}/g, ' ');

  return out.trim();
}

/**
 * Coordinate-aware PDF text reconstruction.
 * Prevents pdf.js from inserting spaces between individual Bangla syllables.
 */
export function reconstructPdfTextFromItems(items: PdfTextItemLike[]): {
  text: string;
  wasBijoy: boolean;
} {
  if (!items || items.length === 0) return { text: '', wasBijoy: false };

  const fontNames: string[] = [];
  const lines: string[] = [];
  let currentLine = '';
  let prevXEnd: number | null = null;
  let prevY: number | null = null;
  let prevFontSize = 12;

  for (const item of items) {
    const str = item.str ?? '';
    if (item.fontName) fontNames.push(item.fontName);

    if (!str) {
      if (item.hasEOL && currentLine.trim()) {
        lines.push(currentLine.trim());
        currentLine = '';
        prevXEnd = null;
        prevY = null;
      }
      continue;
    }

    const tr = item.transform || [12, 0, 0, 12, 0, 0];
    const fontSize = Math.max(6, Math.hypot(tr[0], tr[1]) || item.height || 12);
    const x = tr[4] ?? 0;
    const y = tr[5] ?? 0;
    const width = item.width ?? str.length * fontSize * 0.45;

    if (prevY !== null && Math.abs(y - prevY) > Math.max(fontSize, prevFontSize) * 0.65) {
      // New visual line
      if (currentLine.trim()) {
        lines.push(currentLine.trim());
      }
      currentLine = str;
    } else if (prevXEnd !== null) {
      const gap = x - prevXEnd;
      const needsSpace =
        gap > Math.max(fontSize, prevFontSize) * 0.22 &&
        !currentLine.endsWith(' ') &&
        !str.startsWith(' ');
      currentLine += (needsSpace ? ' ' : '') + str;
    } else {
      currentLine += str;
    }

    prevXEnd = x + width;
    prevY = y;
    prevFontSize = fontSize;

    if (item.hasEOL) {
      if (currentLine.trim()) lines.push(currentLine.trim());
      currentLine = '';
      prevXEnd = null;
      prevY = null;
    }
  }

  if (currentLine.trim()) {
    lines.push(currentLine.trim());
  }

  const rawJoined = lines.join('\n').trim();
  const wasBijoy = isLikelyBijoyText(rawJoined, fontNames);
  const cleaned = wasBijoy
    ? convertBijoyToUnicode(rawJoined)
    : normalizeBanglaUnicode(rawJoined);

  return { text: cleaned, wasBijoy };
}

/**
 * Layer 4: On-demand client-side OCR for scanned / image-only PDF pages
 */
export async function ocrCanvasToText(
  canvas: HTMLCanvasElement,
  bookLanguage: string = 'bn',
  onProgress?: (pct: number) => void
): Promise<string> {
  const Tesseract = await import('tesseract.js');
  const langCode = bookLanguage === 'ar' ? 'ara+eng' : bookLanguage === 'en' ? 'eng' : 'ben+eng';
  const result = await Tesseract.recognize(canvas, langCode, {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number' && onProgress) {
        onProgress(Math.round(m.progress * 100));
      }
    },
  });
  return normalizeBanglaUnicode(result.data.text || '');
}

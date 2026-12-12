import fs from 'fs';
import { PrismaClient, ContentAccessType, PublishStatus } from '@prisma/client';

const prisma = new PrismaClient();
const SCRATCH = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/88ecd964-5f66-4723-8d63-d20ba5462bf6/scratch';

interface RawBook {
  book_id?: string;
  title?: string;
  original_title?: string;
  author?: string;
  publisher?: string;
  language?: string;
  category?: string;
  subcategory?: string;
  series?: string;
  format?: string;
  file_size?: number;
  drive_file_id?: string;
  drive_path?: string;
  source_url?: string;
  cover_url?: string;
}

interface RawAuthorDetail {
  name?: string;
  shortDesc?: string;
  bio?: string;
  photoUrl?: string;
}

const CATEGORY_MAP: Record<string, { name: string; nameBn: string; slug: string; icon: string; order: number }> = {
  'Bangla Books': { name: 'Bangla Books', nameBn: 'বাংলা বই', slug: 'bangla-books', icon: 'BookOpen', order: 1 },
  'Religion Books': { name: 'Religion & Islamic Books', nameBn: 'ধর্মীয় ও ইসলামিক বই', slug: 'religion-books', icon: 'MoonStar', order: 2 },
  'Education & Textbooks': { name: 'Education & Textbooks', nameBn: 'শিক্ষা ও পাঠ্যবই', slug: 'education-textbooks', icon: 'GraduationCap', order: 3 },
  'English Books': { name: 'English Books', nameBn: 'ইংরেজি বই', slug: 'english-books', icon: 'Globe', order: 4 },
  'Authors & Scholars': { name: 'Authors & Scholars', nameBn: 'বিখ্যাত লেখক ও মনীষী', slug: 'authors-scholars', icon: 'Feather', order: 5 },
  'Series & Collections': { name: 'Series & Collections', nameBn: 'সিরিজ ও সমগ্র', slug: 'series-collections', icon: 'Layers', order: 6 },
  'Reference & Research': { name: 'Reference & Research', nameBn: 'রেফারেন্স ও গবেষণা', slug: 'reference-research', icon: 'Search', order: 7 },
  'Review & Unclassified': { name: 'General Collection', nameBn: 'বিবিধ সংগ্রহ', slug: 'general-collection', icon: 'Library', order: 8 },
};

function cleanStr(s?: string | null): string {
  return (s || '').replace(/\u0000/g, '').trim();
}

function makeAsciiSlug(input: string, fallback: string): string {
  const cleaned = cleanStr(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return cleaned || fallback;
}

function extractDriveId(url?: string): string | null {
  if (!url) return null;
  const m = url.match(/\/d\/([a-zA-Z0-9_-]{10,})/) || url.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  return m ? m[1] : null;
}

function normalizeLang(raw?: string): string {
  const s = (raw || '').toLowerCase();
  if (s.includes('arabic') && s.includes('bangla')) return 'mixed';
  if (s.includes('arabic')) return 'ar';
  if (s.includes('bangla') && s.includes('english')) return 'mixed';
  if (s.includes('bangla')) return 'bn';
  if (s.includes('english')) return 'en';
  return 'bn';
}

function fallbackCover(catKey: string): string {
  if (catKey === 'Religion Books') return '/covers/cover-islamic-heritage.jpg';
  if (catKey === 'Education & Textbooks' || catKey === 'English Books') return '/covers/cover-career-study.svg';
  return '/covers/cover-poetry-bengal.svg';
}

const FEATURED_AUTHORS = new Set([
  'হুমায়ূন আহমেদ',
  'আহমদ ছফা',
  'রবীন্দ্রনাথ ঠাকুর',
  'কাজী নজরুল ইসলাম',
  'শরৎচন্দ্র চট্টোপাধ্যায়',
  'বিভূতিভূষণ বন্দ্যোপাধ্যায়',
  'মানিক বন্দ্যোপাধ্যায়',
  'সুকুমার রায়',
  'সত্যজিৎ রায়',
  'বুদ্ধদেব গুহ',
]);

async function main() {
  console.log('Reading master_catalog.json & author_details.json...');
  const rawBooks: RawBook[] = JSON.parse(fs.readFileSync(`${SCRATCH}/master_catalog.json`, 'utf8'));
  const rawAuthorJson = JSON.parse(fs.readFileSync(`${SCRATCH}/author_details.json`, 'utf8'));
  const authorDetailsList: RawAuthorDetail[] = Array.isArray(rawAuthorJson.authors) ? rawAuthorJson.authors : [];
  const authorBioMap = new Map<string, RawAuthorDetail>();
  for (const a of authorDetailsList) {
    if (a.name) authorBioMap.set(a.name.trim().toLowerCase(), a);
  }

  // Filter to valid PDFs with a Drive File ID
  const pdfBooks = rawBooks.filter((b) => (b.format || '').toUpperCase() === 'PDF' && b.drive_file_id);
  console.log(`Valid PDF books in Drive catalog: ${pdfBooks.length}`);

  // 1. Upsert all 8 Drive Categories
  const categoryIdMap = new Map<string, string>();
  for (const [key, cfg] of Object.entries(CATEGORY_MAP)) {
    const cat = await prisma.category.upsert({
      where: { slug: cfg.slug },
      update: { name: cfg.name, nameBn: cfg.nameBn, displayOrder: cfg.order },
      create: {
        name: cfg.name,
        nameBn: cfg.nameBn,
        slug: cfg.slug,
        icon: cfg.icon,
        displayOrder: cfg.order,
      },
    });
    categoryIdMap.set(key, cat.id);
  }
  const defaultCatId = categoryIdMap.get('Review & Unclassified')!;
  console.log('Upserted 8 Drive categories.');

  // 2. Collect unique authors & bulk-insert missing ones
  const uniqueAuthorNames = new Map<string, string>(); // lowercase -> display name
  uniqueAuthorNames.set('collected archive', 'Collected Archive');
  for (const b of pdfBooks) {
    const rawName = cleanStr(b.author);
    const display = !rawName || rawName.toLowerCase() === 'unknown' ? 'Collected Archive' : rawName.slice(0, 140);
    const key = display.toLowerCase();
    if (!uniqueAuthorNames.has(key)) uniqueAuthorNames.set(key, display);
  }

  const existingAuthors = await prisma.author.findMany({ select: { id: true, name: true, slug: true } });
  const authorIdMap = new Map<string, string>();
  const usedAuthorSlugs = new Set<string>();
  for (const a of existingAuthors) {
    authorIdMap.set(a.name.trim().toLowerCase(), a.id);
    usedAuthorSlugs.add(a.slug);
  }

  const authorsToCreate: {
    name: string;
    nameBn: string;
    slug: string;
    biography: string | null;
    biographyBn: string | null;
    avatar: string | null;
  }[] = [];

  let authorCounter = 1;
  for (const [key, display] of uniqueAuthorNames.entries()) {
    if (authorIdMap.has(key)) continue;
    const detail = authorBioMap.get(key);
    let slug = makeAsciiSlug(display, `author-${authorCounter}`);
    while (usedAuthorSlugs.has(slug)) {
      slug = `${makeAsciiSlug(display, 'author')}-${authorCounter++}`;
    }
    usedAuthorSlugs.add(slug);
    authorsToCreate.push({
      name: cleanStr(display),
      nameBn: display === 'Collected Archive' ? 'সংগ্রহীত আর্কাইভ' : cleanStr(display),
      slug,
      biography: cleanStr(detail?.bio)?.slice(0, 1500) || cleanStr(detail?.shortDesc) || null,
      biographyBn: cleanStr(detail?.shortDesc) || null,
      avatar: cleanStr(detail?.photoUrl) || null,
    });
  }

  console.log(`Creating ${authorsToCreate.length} authors in batches...`);
  for (let i = 0; i < authorsToCreate.length; i += 500) {
    await prisma.author.createMany({
      data: authorsToCreate.slice(i, i + 500),
      skipDuplicates: true,
    });
  }

  const allAuthors = await prisma.author.findMany({ select: { id: true, name: true } });
  for (const a of allAuthors) {
    authorIdMap.set(a.name.trim().toLowerCase(), a.id);
  }
  const fallbackAuthorId = authorIdMap.get('collected archive') || allAuthors[0].id;
  console.log(`Total authors mapped: ${authorIdMap.size}`);

  // 3. Prepare Book rows (system-uploaded: createdById = null, copyrightOwnerId = null)
  const existingSlugs = new Set(
    (await prisma.book.findMany({ select: { slug: true } })).map((b) => b.slug)
  );

  const featuredPickedAuthors = new Set<string>();
  const booksToInsert = [];

  for (let i = 0; i < pdfBooks.length; i++) {
    const b = pdfBooks[i];
    const bookCode = cleanStr(b.book_id || `GD${i + 1}`).toLowerCase();
    const rawTitle = cleanStr(b.title || b.original_title || `Book ${bookCode}`).slice(0, 240);
    const slugBase = makeAsciiSlug(rawTitle, 'book');
    const slug = `${slugBase}-${bookCode}`.slice(0, 240);
    if (existingSlugs.has(slug)) continue;
    existingSlugs.add(slug);

    const catKey = b.category && CATEGORY_MAP[b.category] ? b.category : 'Review & Unclassified';
    const categoryId = categoryIdMap.get(catKey) || defaultCatId;

    const rawAuthor = cleanStr(b.author);
    const authorDisplay = !rawAuthor || rawAuthor.toLowerCase() === 'unknown' ? 'Collected Archive' : rawAuthor.slice(0, 140);
    const authorId = authorIdMap.get(authorDisplay.toLowerCase()) || fallbackAuthorId;

    const coverId = extractDriveId(cleanStr(b.cover_url));
    const coverImage = coverId
      ? `https://lh3.googleusercontent.com/d/${coverId}=w500`
      : fallbackCover(catKey);

    const pdfUrl = `https://drive.usercontent.google.com/download?id=${cleanStr(b.drive_file_id)}&export=download&confirm=t`;
    const subcat = cleanStr(b.subcategory);
    const series = cleanStr(b.series);
    const langCode = normalizeLang(cleanStr(b.language));

    // Estimate page count loosely from file size (actual page count loads automatically in PDF.js reader)
    const approxPages = Math.max(12, Math.min(800, Math.round((b.file_size || 1500000) / 140000)));

    // Feature 1 iconic book per famous Bangla author (up to 10)
    const shouldFeature =
      Boolean(coverId) &&
      FEATURED_AUTHORS.has(authorDisplay) &&
      !featuredPickedAuthors.has(authorDisplay) &&
      featuredPickedAuthors.size < 10;
    if (shouldFeature) featuredPickedAuthors.add(authorDisplay);

    const sourceLabel = subcat
      ? `Durjana Public Archive · ${catKey} (${subcat})`.slice(0, 195)
      : `Durjana Public Archive · ${catKey}`.slice(0, 195);

    const descEn = [
      `${rawTitle} by ${authorDisplay}.`,
      subcat ? `Category: ${catKey} — ${subcat}.` : `Category: ${catKey}.`,
      series ? `Series: ${series}.` : '',
      'Curated for personal study, education, and research on Durjana Pathshala E-Ink Reader.',
    ]
      .filter(Boolean)
      .join(' ');

    const descBn = [
      `${rawTitle} — লেখক: ${authorDisplay === 'Collected Archive' ? 'সংগ্রহীত আর্কাইভ' : authorDisplay}।`,
      subcat ? `বিষয়: ${subcat}।` : `ক্যাটাগরি: ${CATEGORY_MAP[catKey]?.nameBn || catKey}।`,
      'ব্যক্তিগত অধ্যয়ন, শিক্ষা ও গবেষণার জন্য দূর্জনা পাঠশালা E-Ink রিডারে পড়া ও নিউরাল অডিওতে শোনার জন্য সংরক্ষিত।',
    ].join(' ');

    booksToInsert.push({
      title: rawTitle,
      titleBn: rawTitle,
      slug,
      description: descEn,
      descriptionBn: descBn,
      coverImage,
      pdfUrl,
      language: langCode,
      bookType: ContentAccessType.FREE,
      price: 0,
      pageCount: approxPages,
      isFeatured: shouldFeature,
      isPopular: shouldFeature,
      isDownloadable: true,
      isReadableOnline: true,
      copyrightStatus: 'Public / Educational (Free Online Collection)',
      sourceName: sourceLabel,
      sourceUrl: b.source_url || 'https://drive.google.com/drive/folders/1fMsplDtUnpUhnNBJGKvYQ1sdZx0QVJWq',
      status: PublishStatus.PUBLISHED,
      categoryId,
      authorId,
      createdById: null, // System-uploaded (no personal uploader wallet)
      copyrightOwnerId: null,
    });
  }

  console.log(`Inserting ${booksToInsert.length} PDF books in batches of 500...`);
  let insertedTotal = 0;
  for (let i = 0; i < booksToInsert.length; i += 500) {
    const batch = booksToInsert.slice(i, i + 500);
    const res = await prisma.book.createMany({
      data: batch,
      skipDuplicates: true,
    });
    insertedTotal += res.count;
    if ((i / 500) % 5 === 0 || i + 500 >= booksToInsert.length) {
      console.log(`Progress: ${Math.min(i + 500, booksToInsert.length)} / ${booksToInsert.length} (inserted: ${insertedTotal})`);
    }
  }

  const totalBooksInDb = await prisma.book.count();
  console.log(`DONE! Total books now in Neon PostgreSQL: ${totalBooksInDb}`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error('Import error:', err);
  process.exit(1);
});

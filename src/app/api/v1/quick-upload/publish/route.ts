import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { slugify, logActivity } from '@/lib/utils';
import { sanitizeSafeUrl } from '@/lib/security';
import { ContentAccessType, PublishStatus } from '@prisma/client';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const pdfFileId = String(body.pdfFileId || '').trim();
    if (!pdfFileId) {
      return NextResponse.json({ error: 'Uploaded PDF file is required' }, { status: 400 });
    }

    const stored = await prisma.storedFile.findUnique({ where: { id: pdfFileId } });
    if (!stored || !stored.isComplete) {
      return NextResponse.json({ error: 'PDF upload is incomplete or missing' }, { status: 400 });
    }
    if (stored.uploadedById !== user.id && !user.isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const fallbackName = stored.filename.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || 'Untitled Book';
    const rawTitle = String(body.title || fallbackName).trim();
    const title = rawTitle.slice(0, 220);
    const titleBn = String(body.titleBn || title).trim().slice(0, 220);
    const language = ['bn', 'en', 'ar', 'mixed'].includes(body.language) ? body.language : 'bn';
    const pageCount = Math.max(1, Number(body.pageCount || 1));

    // Only admins can mark as PREMIUM; regular readers upload FREE so they can read/listen immediately
    const bookType: ContentAccessType =
      user.isAdmin && body.bookType === 'PREMIUM' ? ContentAccessType.PREMIUM : ContentAccessType.FREE;

    // Pick a category automatically if not provided
    let categoryId = typeof body.categoryId === 'string' && body.categoryId ? body.categoryId : '';
    if (!categoryId) {
      const cat =
        (language === 'ar'
          ? await prisma.category.findFirst({ where: { slug: { contains: 'islamic' } } })
          : null) || (await prisma.category.findFirst({ orderBy: { displayOrder: 'asc' } }));
      if (!cat) {
        const createdCat = await prisma.category.create({
          data: { name: 'General Library', nameBn: 'সাধারণ লাইব্রেরি', slug: 'general-library', icon: 'BookOpen' },
        });
        categoryId = createdCat.id;
      } else {
        categoryId = cat.id;
      }
    }

    // Pick or create an author automatically
    const authorName = String(body.authorName || user.name || 'Durjana Reader').trim().slice(0, 120);
    let author = await prisma.author.findFirst({
      where: { name: { equals: authorName, mode: 'insensitive' } },
    });
    if (!author) {
      const aSlug = `${slugify(authorName) || 'author'}-${Date.now().toString(36).slice(-4)}`;
      author = await prisma.author.create({
        data: { name: authorName, nameBn: authorName, slug: aSlug },
      });
    }

    const baseSlug = slugify(title) || 'pdf-book';
    const slug = `${baseSlug}-${Date.now().toString(36).slice(-5)}`;

    const coverImage =
      language === 'ar'
        ? '/covers/cover-islamic-heritage.jpg'
        : language === 'en'
          ? '/covers/cover-career-study.svg'
          : '/covers/cover-poetry-bengal.svg';

    const sourceName = String(body.sourceName || '').trim().slice(0, 200) || null;
    const sourceUrl = sanitizeSafeUrl(body.sourceUrl);

    const book = await prisma.book.create({
      data: {
        title,
        titleBn,
        slug,
        description: `Uploaded PDF book (${pageCount} pages) ready for E-Ink Reading and Neural Audio Listening.`,
        descriptionBn: `আপলোড করা PDF বই (${pageCount} পৃষ্ঠা) — ই-ইঙ্ক ডিসপ্লেতে পড়া এবং নিউরাল অডিওতে শোনার জন্য প্রস্তুত।`,
        coverImage,
        pdfFileId,
        language,
        bookType,
        price: bookType === ContentAccessType.PREMIUM ? 20 : 0,
        pageCount,
        isDownloadable: true,
        isReadableOnline: true,
        copyrightStatus: sourceName ? `Collected (Free Online): ${sourceName}` : 'Original / Author Uploaded',
        sourceName,
        sourceUrl,
        status: PublishStatus.PUBLISHED,
        categoryId,
        authorId: author.id,
        createdById: user.id,
      },
    });

    await logActivity({
      userId: user.id,
      action: 'QUICK_UPLOAD_BOOK',
      entityType: 'Book',
      entityId: book.id,
      details: `${book.title} (${pageCount} pages, ${language})`,
    });

    return NextResponse.json({
      book: {
        id: book.id,
        slug: book.slug,
        title: book.title,
        titleBn: book.titleBn,
        pageCount: book.pageCount,
      },
    });
  } catch (err) {
    console.error('Quick upload publish error:', err);
    return NextResponse.json({ error: 'Failed to create book from PDF' }, { status: 500 });
  }
}

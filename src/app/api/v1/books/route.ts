import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { slugify, logActivity } from '@/lib/utils';
import { ContentAccessType, Prisma, PublishStatus } from '@prisma/client';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const q = url.searchParams.get('q')?.trim() || '';
    const category = url.searchParams.get('category')?.trim() || '';
    const subcategory = url.searchParams.get('subcategory')?.trim() || '';
    const author = url.searchParams.get('author')?.trim() || '';
    const language = url.searchParams.get('language')?.trim() || '';
    const type = url.searchParams.get('type') || ''; // FREE | PREMIUM
    const sort = url.searchParams.get('sort') || 'latest';
    const featured = url.searchParams.get('featured') === '1';
    const includeAll = url.searchParams.get('all') === '1';
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const limit = Math.min(48, Math.max(1, Number(url.searchParams.get('limit') || 24)));

    const where: Prisma.BookWhereInput = {};

    if (!includeAll) {
      where.status = PublishStatus.PUBLISHED;
    } else {
      const user = await getCurrentUser();
      if (!user?.isAdmin) {
        where.status = PublishStatus.PUBLISHED;
      }
    }

    if (type === 'FREE' || type === 'PREMIUM') {
      where.bookType = type as ContentAccessType;
    }
    if (featured) {
      where.isFeatured = true;
    }
    const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

    if (category) {
      where.category = isUuid(category) ? { id: category } : { slug: category };
    }
    if (subcategory) {
      where.subcategory = subcategory;
    }
    if (author) {
      where.author = isUuid(author) ? { id: author } : { slug: author };
    }
    if (language && ['bn', 'en', 'ar', 'mixed'].includes(language)) {
      where.language = language;
    }
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { titleBn: { contains: q, mode: 'insensitive' } },
        { subcategory: { contains: q, mode: 'insensitive' } },
        { author: { name: { contains: q, mode: 'insensitive' } } },
        { author: { nameBn: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const orderBy: Prisma.BookOrderByWithRelationInput =
      sort === 'popular'
        ? { viewsCount: 'desc' }
        : sort === 'downloads'
          ? { downloadsCount: 'desc' }
          : sort === 'title'
            ? { title: 'asc' }
            : { createdAt: 'desc' };

    const [books, total] = await Promise.all([
      prisma.book.findMany({
        where,
        select: {
          id: true,
          title: true,
          titleBn: true,
          slug: true,
          coverImage: true,
          bookType: true,
          price: true,
          pageCount: true,
          language: true,
          subcategory: true,
          viewsCount: true,
          downloadsCount: true,
          status: true,
          isFeatured: true,
          category: { select: { id: true, name: true, nameBn: true, slug: true } },
          author: { select: { id: true, name: true, nameBn: true, slug: true } },
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.book.count({ where }),
    ]);

    return NextResponse.json(
      {
        books: books.map((b) => ({ ...b, price: Number(b.price) })),
        pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      },
      {
        headers: !includeAll
          ? { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' }
          : { 'Cache-Control': 'private, no-store' },
      }
    );
  } catch (err) {
    console.error('Books GET error:', err);
    return NextResponse.json({ error: 'Failed to load books' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const titleBn = String(body.titleBn || title).trim();
    if (!title) {
      return NextResponse.json({ error: 'Book title is required' }, { status: 400 });
    }

    let authorId = body.authorId as string | undefined;
    if (!authorId && body.newAuthorName) {
      const aName = String(body.newAuthorName).trim();
      const aSlug = `${slugify(aName)}-${Date.now().toString(36).slice(-4)}`;
      const createdAuthor = await prisma.author.create({
        data: { name: aName, nameBn: String(body.newAuthorNameBn || aName).trim(), slug: aSlug },
      });
      authorId = createdAuthor.id;
    }

    if (!authorId || !body.categoryId) {
      return NextResponse.json({ error: 'Category and Author are required' }, { status: 400 });
    }

    const baseSlug = slugify(body.slug || title);
    const existingSlug = await prisma.book.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

    const book = await prisma.book.create({
      data: {
        title,
        titleBn,
        slug,
        isbn: body.isbn ? String(body.isbn).trim() : null,
        description: String(body.description || titleBn).trim(),
        descriptionBn: String(body.descriptionBn || body.description || titleBn).trim(),
        coverImage: String(body.coverImage || '/covers/cover-novel-river.jpg').trim(),
        pdfFileId: body.pdfFileId || null,
        pdfUrl: body.pdfUrl ? String(body.pdfUrl).trim() : null,
        language: String(body.language || 'bn'),
        bookType: body.bookType === 'FREE' ? ContentAccessType.FREE : ContentAccessType.PREMIUM,
        price: Number(body.price || 0),
        pageCount: Math.max(1, Number(body.pageCount || 1)),
        publicationDate: body.publicationDate ? new Date(body.publicationDate) : null,
        isFeatured: Boolean(body.isFeatured),
        isPopular: Boolean(body.isPopular),
        isDownloadable: body.isDownloadable !== false,
        isReadableOnline: body.isReadableOnline !== false,
        copyrightStatus: String(body.copyrightStatus || 'Licensed'),
        status: (['DRAFT', 'PENDING', 'PUBLISHED', 'ARCHIVED'].includes(body.status)
          ? body.status
          : 'PUBLISHED') as PublishStatus,
        categoryId: body.categoryId,
        authorId,
        publisherId: body.publisherId || null,
        createdById: user.id,
      },
      include: { category: true, author: true },
    });

    await logActivity({
      userId: user.id,
      action: 'BOOK_CREATED',
      entityType: 'BOOK',
      entityId: book.id,
      details: `${book.title} (${book.bookType})`,
    });

    return NextResponse.json({ book: { ...book, price: Number(book.price) } }, { status: 201 });
  } catch (err) {
    console.error('Book POST error:', err);
    return NextResponse.json({ error: 'Failed to create book' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { slugify } from '@/lib/utils';

export async function GET() {
  try {
    const authors = await prisma.author.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { books: true, audiobooks: true } } },
    });
    return NextResponse.json({ authors });
  } catch (err) {
    console.error('Authors GET error:', err);
    return NextResponse.json({ error: 'Failed to fetch authors' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const nameBn = String(body.nameBn || name).trim();
    if (!name) return NextResponse.json({ error: 'Author name required' }, { status: 400 });

    const baseSlug = slugify(name);
    const exists = await prisma.author.findUnique({ where: { slug: baseSlug } });
    const slug = exists ? `${baseSlug}-${Date.now().toString(36).slice(-3)}` : baseSlug;

    const author = await prisma.author.create({
      data: {
        name,
        nameBn,
        slug,
        biography: body.biography ? String(body.biography) : null,
        biographyBn: body.biographyBn ? String(body.biographyBn) : null,
      },
    });
    return NextResponse.json({ author }, { status: 201 });
  } catch (err) {
    console.error('Author POST error:', err);
    return NextResponse.json({ error: 'Failed to create author' }, { status: 500 });
  }
}

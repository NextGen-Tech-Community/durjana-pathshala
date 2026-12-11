import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { slugify, logActivity } from '@/lib/utils';

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { books: true, audiobooks: true, podcasts: true } },
      },
    });
    return NextResponse.json({ categories });
  } catch (err) {
    console.error('Categories GET error:', err);
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 });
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
    if (!name) return NextResponse.json({ error: 'Category name required' }, { status: 400 });

    const baseSlug = slugify(body.slug || name);
    const exists = await prisma.category.findUnique({ where: { slug: baseSlug } });
    const slug = exists ? `${baseSlug}-${Date.now().toString(36).slice(-3)}` : baseSlug;

    const category = await prisma.category.create({
      data: {
        name,
        nameBn,
        slug,
        description: body.description ? String(body.description) : null,
        descriptionBn: body.descriptionBn ? String(body.descriptionBn) : null,
        icon: body.icon ? String(body.icon) : 'BookOpen',
        displayOrder: Number(body.displayOrder || 0),
      },
    });

    await logActivity({ userId: user.id, action: 'CATEGORY_CREATED', entityType: 'CATEGORY', entityId: category.id, details: name });
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    console.error('Category POST error:', err);
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const { id } = await req.json();
    await prisma.category.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Cannot delete category with existing books' }, { status: 400 });
  }
}

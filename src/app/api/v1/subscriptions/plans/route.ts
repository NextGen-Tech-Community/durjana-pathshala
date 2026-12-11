import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { slugify } from '@/lib/utils';

export async function GET() {
  try {
    const plans = await prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    return NextResponse.json({
      plans: plans.map((p) => ({
        ...p,
        price: Number(p.price),
        features: (() => {
          try {
            return JSON.parse(p.featuresJson);
          } catch {
            return [];
          }
        })(),
      })),
    });
  } catch (err) {
    console.error('Plans GET error:', err);
    return NextResponse.json({ error: 'Failed to fetch plans' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = body.id ? String(body.id) : null;

    if (id) {
      const updated = await prisma.subscriptionPlan.update({
        where: { id },
        data: {
          name: String(body.name),
          nameBn: String(body.nameBn || body.name),
          description: String(body.description || ''),
          descriptionBn: String(body.descriptionBn || body.description || ''),
          price: Number(body.price),
          durationDays: Math.max(1, Number(body.durationDays || 30)),
          isPopular: Boolean(body.isPopular),
          isActive: body.isActive !== false,
        },
      });
      return NextResponse.json({ plan: { ...updated, price: Number(updated.price) } });
    }

    const name = String(body.name || 'Custom Plan').trim();
    const slug = `${slugify(name)}-${Date.now().toString(36).slice(-3)}`;
    const created = await prisma.subscriptionPlan.create({
      data: {
        name,
        nameBn: String(body.nameBn || name).trim(),
        slug,
        description: String(body.description || ''),
        descriptionBn: String(body.descriptionBn || body.description || ''),
        price: Number(body.price || 20),
        durationDays: Math.max(1, Number(body.durationDays || 30)),
        featuresJson: JSON.stringify(body.features || []),
        isPopular: Boolean(body.isPopular),
        sortOrder: Number(body.sortOrder || 10),
      },
    });
    return NextResponse.json({ plan: { ...created, price: Number(created.price) } }, { status: 201 });
  } catch (err) {
    console.error('Plan save error:', err);
    return NextResponse.json({ error: 'Failed to save plan' }, { status: 500 });
  }
}

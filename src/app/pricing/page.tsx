import React from 'react';
import { prisma } from '@/lib/prisma';
import { getSiteSettings } from '@/lib/utils';
import { PricingClient } from '@/components/PricingClient';

export const dynamic = 'force-dynamic';

export default async function PricingPage() {
  const [plans, settings] = await Promise.all([
    prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    }),
    getSiteSettings(),
  ]);

  return (
    <PricingClient
      plans={plans.map((p) => ({
        ...p,
        price: Number(p.price),
        features: (() => {
          try {
            return JSON.parse(p.featuresJson);
          } catch {
            return [];
          }
        })(),
      }))}
      settings={settings}
    />
  );
}

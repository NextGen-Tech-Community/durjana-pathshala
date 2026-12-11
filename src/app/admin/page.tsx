import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { AdminPanelClient } from '@/components/AdminPanelClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login?next=/admin');
  }
  if (!user.isAdmin) {
    redirect('/dashboard');
  }

  return <AdminPanelClient />;
}

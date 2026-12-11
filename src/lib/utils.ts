import { prisma } from './prisma';

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `item-${Date.now()}`;
}

export function formatBDT(amount: number | string | { toString(): string }, lang: 'bn' | 'en' = 'bn'): string {
  const num = Number(amount);
  if (lang === 'bn') {
    const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    const formatted = Math.round(num).toLocaleString('en-US');
    const converted = formatted.replace(/\d/g, (d) => bnDigits[Number(d)]);
    return `৳${converted}`;
  }
  return `৳${Math.round(num).toLocaleString('en-US')}`;
}

export function toBnNumber(value: number | string, lang: 'bn' | 'en' = 'bn'): string {
  const str = String(value);
  if (lang !== 'bn') return str;
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return str.replace(/\d/g, (d) => bnDigits[Number(d)]);
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function generateOrderNumber(prefix = 'DP'): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export const DEFAULT_SITE_SETTINGS: Record<string, string> = {
  site_name: 'Durjana Pathshala',
  site_name_bn: 'দূর্জনা পাঠশালা',
  tagline: 'Bangla & English Digital Library, Audiobooks & Podcasts',
  tagline_bn: 'বাংলা ও ইংরেজি ডিজিটাল লাইব্রেরি, অডিওবুক এবং পডকাস্ট',
  announcement_bn: 'মাসিক মাত্র ৳২০ সাবস্ক্রিপশনে সব প্রিমিয়াম PDF বই, অডিওবুক ও পডকাস্ট আনলক করুন!',
  announcement_en: 'Unlock all Premium PDF Books, Audiobooks & Podcasts for just ৳20/month!',
  bkash_number: '01700-000000',
  bkash_type: 'Personal (Send Money)',
  nagad_number: '01800-000000',
  nagad_type: 'Personal (Send Money)',
  rocket_number: '01900-000000',
  support_email: 'support@durjanapathshala.com',
  support_phone: '+880 1700-000000',
  allow_guest_free_read: 'true',
  enable_demo_instant_pay: 'true',
  sslcommerz_mode: 'sandbox',
};

export async function getSiteSettings(): Promise<Record<string, string>> {
  try {
    const rows = await prisma.siteSetting.findMany();
    const merged = { ...DEFAULT_SITE_SETTINGS };
    for (const row of rows) {
      merged[row.key] = row.value;
    }
    return merged;
  } catch {
    return { ...DEFAULT_SITE_SETTINGS };
  }
}

export async function logActivity(params: {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: string | null;
}) {
  try {
    await prisma.activityLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        details: params.details ?? null,
      },
    });
  } catch {
    // Non-blocking audit log
  }
}

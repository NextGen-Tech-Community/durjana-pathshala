import { PrismaClient, ContentAccessType, PublishStatus, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const prisma = new PrismaClient();

async function createSamplePdf(title: string, subtitle: string, author: string, chapters: { heading: string; paragraphs: string[] }[]): Promise<{ buffer: Buffer; pageCount: number }> {
  const pdfDoc = await PDFDocument.create();
  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const serif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const sans = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Cover page
  const cover = pdfDoc.addPage([595, 842]);
  cover.drawRectangle({ x: 0, y: 0, width: 595, height: 842, color: rgb(0.98, 0.968, 0.949) });
  cover.drawRectangle({ x: 36, y: 36, width: 523, height: 770, borderColor: rgb(0.62, 0.227, 0.141), borderWidth: 2 });
  cover.drawRectangle({ x: 46, y: 46, width: 503, height: 750, borderColor: rgb(0.106, 0.302, 0.243), borderWidth: 0.75 });

  cover.drawText('DURJANA PATHSHALA DIGITAL LIBRARY', {
    x: 135,
    y: 740,
    size: 11,
    font: sans,
    color: rgb(0.106, 0.302, 0.243),
  });

  // Wrap title nicely
  const titleWords = title.split(' ');
  let titleLine = '';
  let ty = 610;
  for (const word of titleWords) {
    const test = titleLine ? `${titleLine} ${word}` : word;
    if (serifBold.widthOfTextAtSize(test, 28) > 440) {
      cover.drawText(titleLine, { x: 75, y: ty, size: 28, font: serifBold, color: rgb(0.13, 0.11, 0.1) });
      titleLine = word;
      ty -= 38;
    } else {
      titleLine = test;
    }
  }
  if (titleLine) {
    cover.drawText(titleLine, { x: 75, y: ty, size: 28, font: serifBold, color: rgb(0.13, 0.11, 0.1) });
  }

  cover.drawText(subtitle, {
    x: 75,
    y: ty - 36,
    size: 14,
    font: serif,
    color: rgb(0.38, 0.34, 0.3),
  });

  cover.drawLine({
    start: { x: 75, y: ty - 62 },
    end: { x: 260, y: ty - 62 },
    thickness: 1.5,
    color: rgb(0.62, 0.227, 0.141),
  });

  cover.drawText(`By ${author}`, {
    x: 75,
    y: ty - 95,
    size: 15,
    font: serifBold,
    color: rgb(0.62, 0.227, 0.141),
  });

  cover.drawText('Licensed Digital Reader Edition  •  Read Online & Offline', {
    x: 75,
    y: 95,
    size: 10,
    font: sans,
    color: rgb(0.45, 0.42, 0.38),
  });

  // Chapter pages
  let pageNumber = 2;
  for (const ch of chapters) {
    const page = pdfDoc.addPage([595, 842]);
    page.drawRectangle({ x: 0, y: 0, width: 595, height: 842, color: rgb(0.992, 0.985, 0.972) });

    page.drawText(`${title}  —  Durjana Pathshala`, {
      x: 64,
      y: 795,
      size: 9,
      font: sans,
      color: rgb(0.5, 0.47, 0.43),
    });

    page.drawText(ch.heading, {
      x: 64,
      y: 745,
      size: 19,
      font: serifBold,
      color: rgb(0.106, 0.302, 0.243),
    });

    page.drawLine({
      start: { x: 64, y: 732 },
      end: { x: 530, y: 732 },
      thickness: 0.75,
      color: rgb(0.82, 0.78, 0.72),
    });

    let y = 702;
    for (const para of ch.paragraphs) {
      const words = para.split(' ');
      let line = '';
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (serif.widthOfTextAtSize(test, 12.5) > 466) {
          page.drawText(line, { x: 64, y, size: 12.5, font: serif, color: rgb(0.15, 0.13, 0.12) });
          y -= 20;
          line = w;
        } else {
          line = test;
        }
      }
      if (line) {
        page.drawText(line, { x: 64, y, size: 12.5, font: serif, color: rgb(0.15, 0.13, 0.12) });
        y -= 20;
      }
      y -= 12;
    }

    page.drawText(`Page ${pageNumber}`, {
      x: 278,
      y: 42,
      size: 10,
      font: sans,
      color: rgb(0.45, 0.42, 0.38),
    });
    pageNumber++;
  }

  const bytes = await pdfDoc.save();
  return { buffer: Buffer.from(bytes), pageCount: pdfDoc.getPageCount() };
}

async function storePdfInDb(filename: string, buffer: Buffer, uploadedById: string) {
  const existing = await prisma.storedFile.findFirst({
    where: { filename, category: 'PDF', isComplete: true },
  });
  if (existing) {
    if (existing.size === buffer.length) return existing.id;
    await prisma.storedFileChunk.deleteMany({ where: { fileId: existing.id } });
    await prisma.storedFile.update({
      where: { id: existing.id },
      data: {
        size: buffer.length,
        chunks: {
          create: {
            chunkIndex: 0,
            data: new Uint8Array(buffer),
          },
        },
      },
    });
    return existing.id;
  }

  const file = await prisma.storedFile.create({
    data: {
      filename,
      mimeType: 'application/pdf',
      size: buffer.length,
      totalChunks: 1,
      category: 'PDF',
      isComplete: true,
      uploadedById,
      chunks: {
        create: {
          chunkIndex: 0,
          data: new Uint8Array(buffer),
        },
      },
    },
  });
  return file.id;
}

async function main() {
  console.log('Seeding Durjana Pathshala database...');

  // 1. Users (Super Admin + Demo Subscribed Reader + Demo Free Reader)
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const readerHash = await bcrypt.hash('Reader@123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@durjanapathshala.com' },
    update: {},
    create: {
      name: 'Khaled Admin',
      email: 'admin@durjanapathshala.com',
      phone: '01700000001',
      passwordHash: adminHash,
      role: UserRole.SUPER_ADMIN,
      preferredLanguage: 'bn',
      emailVerifiedAt: new Date(),
    },
  });

  const subscriber = await prisma.user.upsert({
    where: { email: 'reader@durjanapathshala.com' },
    update: {},
    create: {
      name: 'Tanvir Ahmed',
      email: 'reader@durjanapathshala.com',
      phone: '01711223344',
      passwordHash: readerHash,
      role: UserRole.USER,
      preferredLanguage: 'bn',
      emailVerifiedAt: new Date(),
    },
  });

  const freeUser = await prisma.user.upsert({
    where: { email: 'free@durjanapathshala.com' },
    update: {},
    create: {
      name: 'Nusrat Jahan',
      email: 'free@durjanapathshala.com',
      phone: '01811223344',
      passwordHash: readerHash,
      role: UserRole.USER,
      preferredLanguage: 'bn',
      emailVerifiedAt: new Date(),
    },
  });

  // 2. Site Settings
  const defaultSettings: Record<string, string> = {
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

  for (const [key, value] of Object.entries(defaultSettings)) {
    await prisma.siteSetting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }

  // 3. Subscription Plans (Core ৳20/month model!)
  const monthlyPlan = await prisma.subscriptionPlan.upsert({
    where: { slug: 'monthly-reader-pass' },
    update: {},
    create: {
      name: 'Monthly Reader Pass',
      nameBn: 'মাসিক পাঠক পাস',
      slug: 'monthly-reader-pass',
      description: 'Unlimited access to all Premium PDF books, Audiobooks, and Podcasts for 30 days.',
      descriptionBn: '৩০ দিনের জন্য সকল প্রিমিয়াম PDF বই, অডিওবুক এবং পডকাস্টের সীমাহীন অ্যাক্সেস।',
      price: 20,
      currency: 'BDT',
      durationDays: 30,
      featuresJson: JSON.stringify([
        { bn: 'সকল প্রিমিয়াম PDF বই অনলাইনে পড়া ও ডাউনলোড', en: 'Read & download all Premium PDF books' },
        { bn: 'সকল অডিওবুক অধ্যায় ও স্লিপ টাইমার সুবিধা', en: 'Full Audiobooks with sleep timer & speed control' },
        { bn: 'এক্সক্লুসিভ পডকাস্ট সিরিজ ও অটো-নেক্সট প্লেব্যাক', en: 'Exclusive Podcast series & auto-next playback' },
        { bn: 'ক্লাউড বুকমার্ক, পেজ নোটস ও রিডিং প্রগ্রেস সিঙ্ক', en: 'Cloud bookmarks, page notes & reading progress sync' },
      ]),
      isPopular: true,
      isActive: true,
      sortOrder: 1,
    },
  });

  await prisma.subscriptionPlan.upsert({
    where: { slug: 'quarterly-reader-pass' },
    update: {},
    create: {
      name: 'Quarterly Scholar Pass',
      nameBn: 'ত্রৈমাসিক স্কলার পাস',
      slug: 'quarterly-reader-pass',
      description: '3 months of full access to the entire library at a discounted rate.',
      descriptionBn: '৯০ দিনের জন্য সম্পূর্ণ লাইব্রেরির অ্যাক্সেস সাশ্রয়ী মূল্যে।',
      price: 55,
      currency: 'BDT',
      durationDays: 90,
      featuresJson: JSON.stringify([
        { bn: 'মাসিক পাসের সব সুবিধা ৯০ দিনের জন্য', en: 'Everything in Monthly Pass for 90 days' },
        { bn: 'প্রায় ১০% সাশ্রয় (প্রতি মাসে ৳১৮.৩৩)', en: 'Save ~10% compared to monthly billing' },
        { bn: 'বই অনুরোধে অগ্রাধিকার (Priority Request)', en: 'Priority book upload requests' },
      ]),
      isPopular: false,
      isActive: true,
      sortOrder: 2,
    },
  });

  await prisma.subscriptionPlan.upsert({
    where: { slug: 'annual-library-pass' },
    update: {},
    create: {
      name: 'Annual Library Pass',
      nameBn: 'বার্ষিক লাইব্রেরি পাস',
      slug: 'annual-library-pass',
      description: 'Full year unlimited access for dedicated readers and students.',
      descriptionBn: 'নিয়মিত পাঠক ও শিক্ষার্থীদের জন্য পুরো এক বছরের আনলিমিটেড অ্যাক্সেস।',
      price: 199,
      currency: 'BDT',
      durationDays: 365,
      featuresJson: JSON.stringify([
        { bn: '৩৬৫ দিনের সম্পূর্ণ প্রিমিয়াম অ্যাক্সেস', en: '365 days unlimited library access' },
        { bn: '২ মাসের সমপরিমাণ ফ্রি সাশ্রয়', en: '2 months free compared to monthly plan' },
        { bn: 'অগ্রাধিকার সাপোর্ট ও নতুন বইয়ের আর্লি অ্যাক্সেস', en: 'Priority support & early book access' },
      ]),
      isPopular: false,
      isActive: true,
      sortOrder: 3,
    },
  });

  // Give demo subscriber an active 30-day pass
  const existingSub = await prisma.subscription.findFirst({ where: { userId: subscriber.id, status: 'ACTIVE' } });
  if (!existingSub) {
    const start = new Date();
    const end = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const sub = await prisma.subscription.create({
      data: {
        userId: subscriber.id,
        planId: monthlyPlan.id,
        startDate: start,
        endDate: end,
        status: 'ACTIVE',
      },
    });
    await prisma.payment.create({
      data: {
        orderNumber: 'DP-261201-DEMO1',
        userId: subscriber.id,
        subscriptionId: sub.id,
        amount: 20,
        currency: 'BDT',
        method: 'BKASH_MANUAL',
        senderNumber: '01711223344',
        transactionId: 'BKH9284710X',
        status: 'APPROVED',
        verifiedById: admin.id,
        verifiedAt: new Date(),
      },
    });
  }

  // Add a pending manual payment from freeUser so Admin Payment Verification queue has a live item!
  const existingPending = await prisma.payment.findFirst({ where: { orderNumber: 'DP-261211-PEND1' } });
  if (!existingPending) {
    const start = new Date();
    const end = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const pendingSub = await prisma.subscription.create({
      data: {
        userId: freeUser.id,
        planId: monthlyPlan.id,
        startDate: start,
        endDate: end,
        status: 'PENDING',
      },
    });
    await prisma.payment.create({
      data: {
        orderNumber: 'DP-261211-PEND1',
        userId: freeUser.id,
        subscriptionId: pendingSub.id,
        amount: 20,
        currency: 'BDT',
        method: 'BKASH_MANUAL',
        senderNumber: '01811223344',
        transactionId: 'BKH7742091M',
        status: 'PENDING',
      },
    });
  }

  // 4. Categories
  const categoryData = [
    { slug: 'bangla-novels', name: 'Bangla Novels', nameBn: 'বাংলা উপন্যাস', icon: 'BookOpen', displayOrder: 1, description: 'Classic and contemporary Bengali novels.', descriptionBn: 'ধ্রুপদী ও সমসাময়িক বাংলা উপন্যাসের সংগ্রহ।' },
    { slug: 'islamic-books', name: 'Islamic Studies', nameBn: 'ইসলামিক বই', icon: 'MoonStar', displayOrder: 2, description: 'Seerah, Fiqh, Hadith, and Islamic history.', descriptionBn: 'সীরাত, ফিকহ, হাদিস ও ইসলামী ইতিহাসের প্রামাণ্য গ্রন্থ।' },
    { slug: 'bcs-job-prep', name: 'BCS & Job Prep', nameBn: 'বিসিএস ও চাকরি প্রস্তুতি', icon: 'GraduationCap', displayOrder: 3, description: 'BCS, Bank Job, and competitive exam guides.', descriptionBn: 'বিসিএস, ব্যাংক জব ও প্রতিযোগিতামূলক পরীক্ষার গাইড।' },
    { slug: 'poetry-anthology', name: 'Poetry & Essays', nameBn: 'কবিতা ও প্রবন্ধ', icon: 'Feather', displayOrder: 4, description: 'Timeless poems and thoughtful essays.', descriptionBn: 'কালজয়ী কবিতা ও মননশীল প্রবন্ধ সংকলন।' },
    { slug: 'history-culture', name: 'History & Bengal', nameBn: 'ইতিহাস ও ঐতিহ্য', icon: 'Landmark', displayOrder: 5, description: 'History of Bengal, Liberation War, and heritage.', descriptionBn: 'বাংলার ইতিহাস, মুক্তিযুদ্ধ ও সংস্কৃতি।' },
    { slug: 'self-development', name: 'Self Development', nameBn: 'আত্মউন্নয়ন', icon: 'Compass', displayOrder: 6, description: 'Productivity, habits, and personal growth.', descriptionBn: 'দক্ষতা উন্নয়ন, সুঅভ্যাস ও জীবন গড়ার বই।' },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoryData) {
    const rec = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
    categories[cat.slug] = rec.id;
  }

  // 5. Authors
  const authorData = [
    { slug: 'ariful-islam', name: 'Ariful Islam', nameBn: 'আরিফুল ইসলাম', biography: 'Contemporary Bengali novelist and essayist chronicling riverine life.', biographyBn: 'সমসাময়িক বাংলা ঔপন্যাসিক ও প্রাবন্ধিক, নদীমাতৃক বাংলার জীবনচিত্রকার।' },
    { slug: 'dr-mahmudul-hasan', name: 'Dr. Mahmudul Hasan', nameBn: 'ড. মাহমুদুল হাসান', biography: 'Scholar of Islamic history and classical literature in Dhaka.', biographyBn: 'ইসলামী ইতিহাস ও ধ্রুপদী সাহিত্যের গবেষক ও লেখক।' },
    { slug: 'farhana-kabir', name: 'Farhana Kabir', nameBn: 'ফারহানা কবির', biography: 'Academic mentor and author of BCS & Bank preparation handbooks.', biographyBn: 'বিসিএস ও ব্যাংক জব প্রস্তুতিমূলক গ্রন্থের জনপ্রিয় লেখিকা ও প্রশিক্ষক।' },
    { slug: 'shamsur-rahman-chowdhury', name: 'Shamsur R. Chowdhury', nameBn: 'শামসুর র. চৌধুরী', biography: 'Poet, historian, and cultural archivist of Bengal.', biographyBn: 'কবি, ইতিহাসবিদ এবং বাংলার লোকসংস্কৃতি সংগ্রাহক।' },
  ];

  const authors: Record<string, string> = {};
  for (const auth of authorData) {
    const rec = await prisma.author.upsert({
      where: { slug: auth.slug },
      update: {},
      create: auth,
    });
    authors[auth.slug] = rec.id;
  }

  // 6. Publisher
  const publisher = await prisma.publisher.upsert({
    where: { slug: 'durjana-prokashoni' },
    update: {},
    create: {
      name: 'Durjana Prokashoni',
      nameBn: 'দূর্জনা প্রকাশনী',
      slug: 'durjana-prokashoni',
      website: 'https://durjanapathshala.com',
    },
  });

  // 7. Generate Real Multi-Page PDFs and Seed 6 Books (3 Free + 3 Premium)
  const bookSpecs = [
    {
      slug: 'padmar-tiren-sandhya',
      title: 'Twilight on the Padma',
      titleBn: 'পদ্মার তীরে সন্ধ্যা',
      categorySlug: 'bangla-novels',
      authorSlug: 'ariful-islam',
      coverImage: '/covers/cover-novel-river.jpg',
      bookType: ContentAccessType.FREE,
      price: 0,
      isFeatured: true,
      isPopular: true,
      description: 'An evocative riverine Bengali novel about memory, monsoons, and a boatman carrying letters across the Padma.',
      descriptionBn: 'পদ্মার বুকে ভাসমান এক মাঝি ও তার সংগ্রহে থাকা পুরনো চিঠিগুলোর গল্প নিয়ে রচিত হৃদয়স্পর্শী উপন্যাস।',
      chapters: [
        {
          heading: 'Chapter 1: The Ferry at Goalundo',
          paragraphs: [
            'The evening mist rose slowly from the broad shoulders of the Padma as the wooden country boat eased away from the earthen ghat. Lanterns flickered like amber fireflies along the distant char, guiding travelers home before the monsoon squall.',
            'Hafiz kept an oilskin parcel tucked beneath the weathered cedar planks. Inside lay seventeen letters addressed to villages that had shifted twice with the river currents, yet he believed every letter deserved its rightful reader.',
            'Along the bank, the aroma of roasted tea leaves and wet clay mingled with the rhythmic splash of his bamboo oar. This was the hour when Bengal spoke in whispers rather than headlines.',
          ],
        },
        {
          heading: 'Chapter 2: Letters Across the Monsoon',
          paragraphs: [
            'When morning broke in pale copper hues, the tea stall near the banyan tree was already humming with fishermen, schoolteachers, and traveling book-peddlers from Faridpur.',
            'A young student opened a folded notebook and read aloud a poem about rivers that never forget their old beds. Everyone listened in quiet recognition, knowing their own ancestors had walked those shifting sands.',
            'Durjana Pathshala preserves stories like this in digital print so that readers across Bangladesh and abroad can revisit them from any screen, day or night.',
          ],
        },
        {
          heading: 'Chapter 3: Lanterns on the Water',
          paragraphs: [
            'By autumn, the water turned clear and gentle. The final letter found its home in a whitewashed courtyard surrounded by shiuli blossoms.',
            'Reading is itself a ferry crossing: it carries a quiet mind from one shore of understanding to another, leaving behind a trail of light upon the dark water.',
          ],
        },
        ...Array.from({ length: 28 }, (_, i) => {
          const n = i + 4;
          const places = ['Rajbari', 'Kushtia', 'Pabna', 'Manikganj', 'Faridpur', 'Shariatpur', 'Chandpur'];
          const place = places[i % places.length];
          return {
            heading: `Chapter ${n}: The Crossing near ${place}`,
            paragraphs: [
              `Page ${n + 1}. On the ${n}th evening of his journey, Hafiz guided the boat past the sandbanks of ${place}. The river was calm, and the sky held the soft grey color of an old slate.`,
              `He opened another letter from the oilskin parcel and read its address twice. Each name reminded him that every village along the Padma kept its own quiet history, waiting for someone to listen.`,
              `Children ran along the bank waving at the boat, and an old woman offered him warm rice and lentils. He thanked her, promising to return before the next monsoon with news from distant shores.`,
              `When the lanterns were lit, Hafiz wrote a short note in his diary: chapter ${n} of the journey is complete. Tomorrow the current would carry him further, one page at a time.`,
            ],
          };
        }),
      ],
    },
    {
      slug: 'banglar-islamic-oitijjho',
      title: 'Heritage of Bengal Mosques & Wisdom',
      titleBn: 'বাংলার ইসলামী ঐতিহ্য ও প্রজ্ঞা',
      categorySlug: 'islamic-books',
      authorSlug: 'dr-mahmudul-hasan',
      coverImage: '/covers/cover-islamic-heritage.jpg',
      bookType: ContentAccessType.PREMIUM,
      price: 60,
      isFeatured: true,
      isPopular: true,
      description: 'An illustrated historical journey through Bengal terracotta mosques, classical scholarship, and spiritual ethics.',
      descriptionBn: 'বাংলার ঐতিহাসিক টেরাকোটা মসজিদ, জ্ঞানচর্চার ধারা এবং আত্মশুদ্ধির প্রামাণ্য আলোচনা নিয়ে সমৃদ্ধ প্রিমিয়াম গ্রন্থ।',
      chapters: [
        {
          heading: 'Chapter 1: Terracotta Archways of Gaur & Bagerhat',
          paragraphs: [
            'Across the delta of Bengal, master artisans fused Islamic geometric harmony with local river clay to craft enduring sanctuaries of prayer and learning. From the Sixty Dome Mosque of Bagerhat to the graceful arches of Bagha, architecture became an open manuscript.',
            'Each carved floral rosette reflected both devotion and deep ecological intimacy with the land. Scholars gathered in the cool shaded verandas to teach jurisprudence, ethics, and calligraphy.',
          ],
        },
        {
          heading: 'Chapter 2: Adab of Seeking Knowledge',
          paragraphs: [
            'Classical teachers emphasized that true learning begins with humility, consistency, and service to one’s neighbors. Even twenty minutes of attentive reading each evening compounds into a lifetime of wisdom.',
            'With the Durjana Pathshala Monthly Reader Pass (20 BDT/month), students everywhere can access authentic historical and ethical literature without barriers.',
          ],
        },
        {
          heading: 'Chapter 3: Preserving Manuscripts for Tomorrow',
          paragraphs: [
            'Digitizing rare manuscripts and study guides ensures that the intellectual heritage of Bengal thrives in the twenty-first century.',
          ],
        },
      ],
    },
    {
      slug: 'bcs-preliminary-master-digest',
      title: 'BCS & Bank Job Master Digest 2026',
      titleBn: 'বিসিএস ও ব্যাংক জব মাস্টার ডাইজেস্ট ২০২৬',
      categorySlug: 'bcs-job-prep',
      authorSlug: 'farhana-kabir',
      coverImage: '/covers/cover-career-study.svg',
      bookType: ContentAccessType.PREMIUM,
      price: 80,
      isFeatured: true,
      isPopular: true,
      description: 'Complete structured digest covering Bangladesh Affairs, International Relations, Analytical Ability, and English Grammar.',
      descriptionBn: 'বাংলাদেশ বিষয়াবলি, আন্তর্জাতিক বিষয়াবলি, বাংলা সাহিত্য, ইংরেজি ও গাণিতিক যুক্তির পূর্ণাঙ্গ প্রিমিয়াম প্রস্তুতি বই।',
      chapters: [
        {
          heading: 'Unit 1: Bangladesh Affairs & Constitutional Milestones',
          paragraphs: [
            'Structured revision notes for competitive civil service candidates. Key historical timelines: 1952 Language Movement, 1966 Six-Point Program, 1971 Liberation War, and the 1972 Constitution of Bangladesh.',
            'Practice Tip: Use the built-in Bookmark and Page Notes tool inside the Durjana Pathshala PDF Reader to mark high-yield facts for rapid final-week revision.',
          ],
        },
        {
          heading: 'Unit 2: English Vocabulary & Analytical Reasoning',
          paragraphs: [
            'Master contextual synonyms, precise prepositions, and sentence correction patterns frequently tested in BCS Preliminary and Bangladesh Bank Assistant Director exams.',
            'Daily Schedule: Read 15 pages each morning, review saved bookmarks at night using Night Mode to reduce eye strain.',
          ],
        },
        {
          heading: 'Unit 3: Model Practice Set & Answer Explanations',
          paragraphs: [
            'Q1. Which river enters Bangladesh from Assam as the Jamuna? Answer: Brahmaputra. Q2. Which constitutional article guarantees equality before law? Answer: Article 27.',
          ],
        },
      ],
    },
    {
      slug: 'sharat-kabita-sankalan',
      title: 'Autumn Verses of Bengal',
      titleBn: 'শরতের কবিতা ও প্রবন্ধ সংকলন',
      categorySlug: 'poetry-anthology',
      authorSlug: 'shamsur-rahman-chowdhury',
      coverImage: '/covers/cover-poetry-bengal.svg',
      bookType: ContentAccessType.FREE,
      price: 0,
      isFeatured: true,
      isPopular: false,
      description: 'A serene anthology of Bengali autumn poems, reflections on Dhaka mornings, and literary essays.',
      descriptionBn: 'কাশফুল, শরতের আকাশ আর ঢাকার ভোরের স্মৃতি নিয়ে রচিত নির্বাচিত কবিতা ও মননশীল প্রবন্ধের ফ্রি সংকলন।',
      chapters: [
        {
          heading: 'Section I: White Kashful by the Shitalakshya',
          paragraphs: [
            'When September clouds drift like cotton sails across the indigo sky, the riverbanks bloom in silver plumes. Poetry enters everyday life unannounced, resting on rooftops and railway platforms.',
            'This free open-access anthology invites readers to pause for ten quiet minutes each day and savor language crafted with care.',
          ],
        },
        {
          heading: 'Section II: Essays on Reading Slowly',
          paragraphs: [
            'In an era of rapid scrolling, a long book is a sanctuary of attention. Turning a single page deliberately restores clarity to a hurried mind.',
          ],
        },
      ],
    },
    {
      slug: 'muktijuddho-o-banglar-itihas',
      title: 'Chronicles of Bengal Heritage & 1971',
      titleBn: 'বাংলার ইতিহাস ও মুক্তিযুদ্ধের দলিল',
      categorySlug: 'history-culture',
      authorSlug: 'shamsur-rahman-chowdhury',
      coverImage: '/covers/cover-novel-river.jpg',
      bookType: ContentAccessType.PREMIUM,
      price: 75,
      isFeatured: false,
      isPopular: true,
      description: 'Well-researched historical essays tracing Bengal from ancient Pundranagara to the birth of independent Bangladesh.',
      descriptionBn: 'প্রাচীন পুণ্ড্রনগর থেকে ১৯৭১-এর মহান মুক্তিযুদ্ধ পর্যন্ত বাংলার গৌরবময় ইতিহাসের প্রামাণ্য সংকলন।',
      chapters: [
        {
          heading: 'Chapter 1: From Pundranagara to Sonargaon',
          paragraphs: [
            'Bengal’s river networks connected thriving centers of trade, textiles, and scholarship for over two millennia. Muslin weavers of Sonargaon astonished travelers from Rome to Samarkand.',
          ],
        },
        {
          heading: 'Chapter 2: The Spirit of 1971',
          paragraphs: [
            'Ordinary citizens, students, farmers, and poets stood united for dignity, language, and self-determination. Remembering their courage anchors every new generation.',
          ],
        },
      ],
    },
    {
      slug: 'protidiner-suovvash',
      title: 'Daily Habits for Focused Students',
      titleBn: 'প্রতিদিনের সুঅভ্যাস ও মনোযোগের কৌশল',
      categorySlug: 'self-development',
      authorSlug: 'farhana-kabir',
      coverImage: '/covers/cover-career-study.svg',
      bookType: ContentAccessType.FREE,
      price: 0,
      isFeatured: false,
      isPopular: true,
      description: 'Practical, distraction-free study routines and time management frameworks tailored for Bangladeshi students.',
      descriptionBn: 'শিক্ষার্থী ও তরুণ পেশাজীবীদের জন্য মনোযোগ বৃদ্ধি, সময় ব্যবস্থাপনা এবং গভীর অধ্যয়নের কার্যকর নির্দেশিকা।',
      chapters: [
        {
          heading: 'Chapter 1: The 25-Minute Deep Reading Block',
          paragraphs: [
            'Place your phone on Do Not Disturb, open your book in Fullscreen Reader mode, and commit to twenty-five uninterrupted minutes of reading followed by a five-minute reflection note.',
          ],
        },
        {
          heading: 'Chapter 2: Building a Personal Knowledge Library',
          paragraphs: [
            'A book read without notes fades quickly; a book annotated with three thoughtful takeaways becomes a lifelong companion.',
          ],
        },
      ],
    },
  ];

  const seededBooks: Record<string, string> = {};
  for (const spec of bookSpecs) {
    const { buffer, pageCount } = await createSamplePdf(
      spec.title,
      `Durjana Pathshala Edition  |  ${spec.bookType} ACCESS`,
      spec.authorSlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      spec.chapters
    );
    const pdfFileId = await storePdfInDb(`${spec.slug}.pdf`, buffer, admin.id);

    const book = await prisma.book.upsert({
      where: { slug: spec.slug },
      update: { pdfFileId, pageCount },
      create: {
        title: spec.title,
        titleBn: spec.titleBn,
        slug: spec.slug,
        description: spec.description,
        descriptionBn: spec.descriptionBn,
        coverImage: spec.coverImage,
        pdfFileId,
        language: 'bn',
        bookType: spec.bookType,
        price: spec.price,
        pageCount,
        isFeatured: spec.isFeatured,
        isPopular: spec.isPopular,
        isDownloadable: true,
        isReadableOnline: true,
        status: PublishStatus.PUBLISHED,
        viewsCount: Math.floor(120 + Math.random() * 480),
        downloadsCount: Math.floor(35 + Math.random() * 190),
        categoryId: categories[spec.categorySlug],
        authorId: authors[spec.authorSlug],
        publisherId: publisher.id,
        createdById: admin.id,
      },
    });
    seededBooks[spec.slug] = book.id;
  }

  // 8. Seed Reviews
  const firstBookId = seededBooks['padmar-tiren-sandhya'];
  if (firstBookId) {
    await prisma.review.upsert({
      where: { userId_bookId: { userId: subscriber.id, bookId: firstBookId } },
      update: {},
      create: {
        userId: subscriber.id,
        bookId: firstBookId,
        rating: 5,
        comment: 'অসাধারণ একটি বই! নাইট মোডে অনলাইনে পড়তে খুবই আরামদায়ক লেগেছে।',
        status: 'APPROVED',
      },
    });
  }

  // 9. Seed Audiobooks (1 Free + 1 Premium)
  const ab1 = await prisma.audiobook.upsert({
    where: { slug: 'golpo-kotha-padma' },
    update: {},
    create: {
      title: 'Stories of the Padma — Audio Edition',
      titleBn: 'পদ্মার গল্পকথা — অডিও সংস্করণ',
      slug: 'golpo-kotha-padma',
      description: 'Soothing audio narration of classic riverine tales with chapter navigation and sleep timer.',
      descriptionBn: 'নদীমাতৃক বাংলার চিরায়ত গল্পের শ্রুতিমধুর অডিও সংস্করণ, অধ্যায়ভিত্তিক প্লেলিস্ট ও স্লিপ টাইমারসহ।',
      coverImage: '/covers/cover-audiobook.svg',
      narrator: 'Rafiqul Alam',
      narratorBn: 'রফিকুল আলম',
      accessType: ContentAccessType.FREE,
      price: 0,
      isFeatured: true,
      status: PublishStatus.PUBLISHED,
      listensCount: 342,
      authorId: authors['ariful-islam'],
      categoryId: categories['bangla-novels'],
    },
  });

  const existingCh1 = await prisma.audioChapter.findFirst({ where: { audiobookId: ab1.id } });
  if (!existingCh1) {
    await prisma.audioChapter.createMany({
      data: [
        { audiobookId: ab1.id, chapterNumber: 1, title: 'Chapter 1: Evening at the Ghat', titleBn: 'অধ্যায় ১: ঘাটের সন্ধ্যা', audioUrl: '/audio/audiobook-ch1.wav', durationSeconds: 24 },
        { audiobookId: ab1.id, chapterNumber: 2, title: 'Chapter 2: Monsoon Letters', titleBn: 'অধ্যায় ২: বর্ষার চিঠি', audioUrl: '/audio/audiobook-ch2.wav', durationSeconds: 24 },
      ],
    });
  }

  const ab2 = await prisma.audiobook.upsert({
    where: { slug: 'seerah-audio-series' },
    update: {},
    create: {
      title: 'Timeless Wisdom & Seerah Reflections',
      titleBn: 'সীরাত ও প্রজ্ঞার অডিওবুক সিরিজ',
      slug: 'seerah-audio-series',
      description: 'Premium reflective audio chapters for calm evening listening and study.',
      descriptionBn: 'শান্ত সন্ধ্যায় শোনার জন্য সীরাত ও ইসলামী ইতিহাসের প্রিমিয়াম অডিওবুক সিরিজ।',
      coverImage: '/covers/cover-islamic-heritage.jpg',
      narrator: 'Dr. Mahmudul Hasan',
      narratorBn: 'ড. মাহমুদুল হাসান',
      accessType: ContentAccessType.PREMIUM,
      price: 40,
      isFeatured: true,
      status: PublishStatus.PUBLISHED,
      listensCount: 518,
      authorId: authors['dr-mahmudul-hasan'],
      categoryId: categories['islamic-books'],
    },
  });

  const existingCh2 = await prisma.audioChapter.findFirst({ where: { audiobookId: ab2.id } });
  if (!existingCh2) {
    await prisma.audioChapter.createMany({
      data: [
        { audiobookId: ab2.id, chapterNumber: 1, title: 'Chapter 1: Seekers of Light', titleBn: 'অধ্যায় ১: আলোর অন্বেষণ', audioUrl: '/audio/audiobook-ch2.wav', durationSeconds: 24 },
        { audiobookId: ab2.id, chapterNumber: 2, title: 'Chapter 2: Character & Patience', titleBn: 'অধ্যায় ২: চরিত্র ও ধৈর্য', audioUrl: '/audio/audiobook-ch1.wav', durationSeconds: 24 },
      ],
    });
  }

  // 10. Speakers & Podcasts
  const speaker1 = await prisma.speaker.upsert({
    where: { slug: 'prof-anwar-hossain' },
    update: {},
    create: {
      name: 'Prof. Anwar Hossain',
      nameBn: 'অধ্যাপক আনোয়ার হোসেন',
      slug: 'prof-anwar-hossain',
      biography: 'Literary critic, host of Pathshala Adda podcast.',
      biographyBn: 'সাহিত্য সমালোচক এবং পাঠশালা আড্ডা পডকাস্টের সঞ্চালক।',
    },
  });

  const speaker2 = await prisma.speaker.upsert({
    where: { slug: 'farhana-kabir-speaker' },
    update: {},
    create: {
      name: 'Farhana Kabir',
      nameBn: 'ফারহানা কবির',
      slug: 'farhana-kabir-speaker',
      biography: 'Career mentor helping thousands of Bangladeshi graduates.',
      biographyBn: 'ক্যারিয়ার ও বিসিএস প্রস্তুতি বিষয়ক জনপ্রিয় মেন্টর।',
    },
  });

  const pod1 = await prisma.podcast.upsert({
    where: { slug: 'pathshala-sahitya-adda' },
    update: {},
    create: {
      title: 'Pathshala Literary Adda',
      titleBn: 'পাঠশালা সাহিত্য আড্ডা',
      slug: 'pathshala-sahitya-adda',
      description: 'Weekly conversations on Bengali classics, new authors, and the craft of deep reading.',
      descriptionBn: 'বাংলা ধ্রুপদী সাহিত্য, নতুন বই ও পাঠাভ্যাস নিয়ে সাপ্তাহিক পডকাস্ট আড্ডা।',
      coverImage: '/covers/cover-podcast.svg',
      accessType: ContentAccessType.FREE,
      isFeatured: true,
      status: PublishStatus.PUBLISHED,
      speakerId: speaker1.id,
      categoryId: categories['poetry-anthology'],
    },
  });

  const existingEp1 = await prisma.podcastEpisode.findFirst({ where: { podcastId: pod1.id } });
  if (!existingEp1) {
    await prisma.podcastEpisode.createMany({
      data: [
        { podcastId: pod1.id, episodeNumber: 1, title: 'Ep 1: Why Classic Bangla Novels Endure', titleBn: 'পর্ব ১: ধ্রুপদী বাংলা উপন্যাস কেন চিরসবুজ', description: 'Exploring timeless themes in Bengali riverine fiction.', audioUrl: '/audio/podcast-ep1.wav', durationSeconds: 24 },
        { podcastId: pod1.id, episodeNumber: 2, title: 'Ep 2: Building a Home Reading Routine', titleBn: 'পর্ব ২: প্রতিদিন বই পড়ার অভ্যাস গড়ার উপায়', description: 'How 20 minutes a day transforms your perspective.', audioUrl: '/audio/audiobook-ch1.wav', durationSeconds: 24 },
      ],
    });
  }

  const pod2 = await prisma.podcast.upsert({
    where: { slug: 'bcs-career-blueprint' },
    update: {},
    create: {
      title: 'BCS & Career Strategy Talk',
      titleBn: 'বিসিএস ও ক্যারিয়ার গাইডলাইন পডকাস্ট',
      slug: 'bcs-career-blueprint',
      description: 'Focused audio briefings for BCS, Bank Job, and higher study aspirants.',
      descriptionBn: 'বিসিএস ও ব্যাংক জব পরীক্ষার্থীদের জন্য নিয়মিত অডিও প্রস্তুতি ও দিকনির্দেশনা।',
      coverImage: '/covers/cover-career-study.svg',
      accessType: ContentAccessType.PREMIUM,
      isFeatured: true,
      status: PublishStatus.PUBLISHED,
      speakerId: speaker2.id,
      categoryId: categories['bcs-job-prep'],
    },
  });

  const existingEp2 = await prisma.podcastEpisode.findFirst({ where: { podcastId: pod2.id } });
  if (!existingEp2) {
    await prisma.podcastEpisode.createMany({
      data: [
        { podcastId: pod2.id, episodeNumber: 1, title: 'Ep 1: 90-Day Preliminary Study Map', titleBn: 'পর্ব ১: ৯০ দিনের প্রিলিমিনারি স্টাডি রোডম্যাপ', description: 'Prioritizing high-yield chapters without burnout.', audioUrl: '/audio/podcast-ep1.wav', durationSeconds: 24 },
        { podcastId: pod2.id, episodeNumber: 2, title: 'Ep 2: Viva Board Confidence & Current Affairs', titleBn: 'পর্ব ২: ভাইভা বোর্ড ও সাম্প্রতিক বিষয়াবলি', description: 'Practical communication habits for oral exams.', audioUrl: '/audio/audiobook-ch2.wav', durationSeconds: 24 },
      ],
    });
  }

  // 11. Sample Book Request
  const existingReq = await prisma.bookRequest.findFirst({ where: { bookTitle: 'হিমু সমগ্র (অনুরোধ)' } });
  if (!existingReq) {
    await prisma.bookRequest.create({
      data: {
        userId: subscriber.id,
        requesterName: subscriber.name,
        requesterEmail: subscriber.email,
        bookTitle: 'হিমু সমগ্র (অনুরোধ)',
        authorName: 'হুমায়ূন আহমেদ',
        category: 'বাংলা উপন্যাস',
        notes: 'অনুগ্রহ করে লাইসেন্সকৃত সংস্করণটি লাইব্রেরিতে যুক্ত করলে উপকৃত হতাম।',
        status: 'PENDING',
      },
    });
  }

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

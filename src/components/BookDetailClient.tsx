'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Crown,
  Download,
  Heart,
  Star,
  FileText,
  Eye,
  Lock,
  CheckCircle2,
  User,
  Headphones,
  RefreshCw,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { pickLang } from '@/lib/i18n';
import { toBnNumber } from '@/lib/utils';
import { BookCard, BookCardItem } from './BookCard';

interface ReviewItem {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  user: { id: string; name: string };
}

interface BookDetailProps {
  book: {
    id: string;
    title: string;
    titleBn: string;
    slug: string;
    isbn: string | null;
    description: string;
    descriptionBn: string;
    coverImage: string;
    language: string;
    bookType: 'FREE' | 'PREMIUM';
    price: number;
    pageCount: number;
    isDownloadable: boolean;
    viewsCount: number;
    downloadsCount: number;
    copyrightStatus?: string;
    sourceName?: string | null;
    sourceUrl?: string | null;
    author: { name: string; nameBn: string; biography: string | null; biographyBn: string | null };
    category: { name: string; nameBn: string; slug: string };
    publisher: { name: string; nameBn: string } | null;
  };
  access: { canRead: boolean; canDownload: boolean; reason: string };
  savedProgress: {
    currentPage: number;
    totalPages: number;
    progressPercent: number;
    lastMode: string;
  } | null;
  initialFavorited: boolean;
  initialReviews: ReviewItem[];
  relatedBooks: BookCardItem[];
}

export function BookDetailClient({
  book,
  access,
  savedProgress,
  initialFavorited,
  initialReviews,
  relatedBooks,
}: BookDetailProps) {
  const { lang, t, user } = useApp();
  const [favorited, setFavorited] = useState(initialFavorited);
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');

  const title = pickLang(lang, book.title, book.titleBn);
  const desc = pickLang(lang, book.description, book.descriptionBn);
  const authorName = pickLang(lang, book.author.name, book.author.nameBn);
  const categoryName = pickLang(lang, book.category.name, book.category.nameBn);
  const resumePage = savedProgress && savedProgress.currentPage > 1 ? savedProgress.currentPage : null;

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  const toggleFavorite = async () => {
    if (!user) {
      window.location.href = `/login?next=/book/${book.slug}`;
      return;
    }
    const res = await fetch('/api/v1/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookId: book.id }),
    });
    const data = await res.json();
    if (res.ok) setFavorited(Boolean(data.favorited));
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      window.location.href = `/login?next=/book/${book.slug}`;
      return;
    }
    if (!comment.trim()) return;
    setSubmitting(true);
    setMsg('');
    try {
      const res = await fetch('/api/v1/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookId: book.id, rating, comment }),
      });
      const data = await res.json();
      if (res.ok && data.review) {
        setReviews((prev) => [data.review, ...prev.filter((r) => r.user.id !== data.review.user.id)]);
        setComment('');
        setMsg(lang === 'bn' ? 'আপনার রিভিউ যুক্ত হয়েছে!' : 'Your review has been published!');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      {/* Minimalist Architectural Book Showcase */}
      <div className="paper-card rounded-3xl p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Book Cover */}
        <div className="lg:col-span-4 flex flex-col items-center">
          <div className="w-full max-w-[270px] aspect-[2/3] book-cover-3d overflow-hidden bg-[#E8E5DD]">
            <img src={book.coverImage} alt={title} className="w-full h-full object-cover" />
          </div>
          <div className="mt-5 flex items-center gap-5 text-xs text-[#6B6860]">
            <span className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#174236]" />
              {toBnNumber(book.pageCount, lang)} {t.sections.pages}
            </span>
            <span className="flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-[#141413]" />
              {toBnNumber(book.viewsCount, lang)}
            </span>
            <span className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-[#B08943] fill-current" />
              {avgRating}
            </span>
          </div>
        </div>

        {/* Details & Unified Read/Listen Sync Controls */}
        <div className="lg:col-span-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/books?category=${book.category.slug}`}
                className="px-3 py-1 rounded-full bg-[#ECEAE2] text-[#52504A] text-xs font-semibold hover:bg-[#141413] hover:text-white transition-colors"
              >
                {categoryName}
              </Link>
              {book.bookType === 'FREE' ? (
                <span className="px-3 py-1 rounded-full bg-[#E7F0EC] text-[#174236] text-xs font-bold">
                  {t.sections.free} PDF
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#141413] text-[#D8B46A] text-xs font-bold">
                  <Crown className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'প্রো মেম্বারশিপ (৳২০/মাস)' : 'Pro Pass (৳20/mo)'}
                </span>
              )}
            </div>

            <div>
              <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#141413] leading-tight">
                {title}
              </h1>
              {lang === 'bn' && book.title !== book.titleBn && (
                <p className="text-sm text-[#7D7A72] mt-1">{book.title}</p>
              )}
              <p className="text-base text-[#5E5C56] mt-2 font-medium">
                {lang === 'bn' ? 'লেখক:' : 'By'}{' '}
                <span className="text-[#141413] font-semibold">{authorName}</span>
                {book.publisher && (
                  <>
                    {' · '}
                    <span className="text-[#7D7A72]">
                      {pickLang(lang, book.publisher.name, book.publisher.nameBn)}
                    </span>
                  </>
                )}
              </p>
            </div>

            <p className="text-base text-[#3F3E3A] leading-relaxed whitespace-pre-line">{desc}</p>

            {/* Unified Read + Listen Sync Progress Pill */}
            {resumePage && (
              <div className="rounded-2xl eink-matte-paper border border-[#DDDAD0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#174236] text-white flex items-center justify-center shrink-0">
                    <RefreshCw className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#141413]">
                      {lang === 'bn'
                        ? `সর্বশেষ অবস্থান সংরক্ষিত: পৃষ্ঠা ${toBnNumber(resumePage, 'bn')} / ${toBnNumber(savedProgress?.totalPages || book.pageCount, 'bn')}`
                        : `Synced Position: Page ${resumePage} of ${savedProgress?.totalPages || book.pageCount}`}
                    </p>
                    <p className="text-[11px] text-[#5E5C56]">
                      {lang === 'bn'
                        ? 'আপনি ঠিক এই পৃষ্ঠা থেকেই ই-ইঙ্কে পড়তে অথবা অডিও শুনতে পারবেন।'
                        : 'Resume reading on E-Ink or start listening aloud right from this exact page.'}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-[#174236]">
                  {Math.round(savedProgress?.progressPercent || 0)}%
                </span>
              </div>
            )}

            {/* Access Policy Status Banner */}
            {access.canRead ? (
              <div className="rounded-2xl bg-[#E7F0EC] border border-[#C6DCD3] p-4 flex items-center gap-3 text-sm text-[#174236]">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>
                  {book.bookType === 'FREE'
                    ? lang === 'bn'
                      ? 'এই বইটি সম্পূর্ণ ফ্রি — ম্যাগনেটিক ই-ইঙ্ক ডিসপ্লেতে পড়ুন, শুনুন বা PDF ডাউনলোড করুন।'
                      : 'Free access — read in Magnetic E-Ink, listen with page sync, or download PDF.'
                    : lang === 'bn'
                      ? 'আপনার সক্রিয় সাবস্ক্রিপশনের মাধ্যমে প্রিমিয়াম অ্যাক্সেস আনলকড!'
                      : 'Unlocked with your active Reader Pass!'}
                </span>
              </div>
            ) : (
              <div className="rounded-2xl bg-[#141413] text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3 text-sm">
                  <Lock className="w-5 h-5 shrink-0 mt-0.5 text-[#D8B46A]" />
                  <div>
                    <p className="font-bold">
                      {lang === 'bn' ? 'প্রিমিয়াম সাবস্ক্রিপশন প্রয়োজন' : 'Monthly Reader Pass Required'}
                    </p>
                    <p className="text-xs text-[#B5B2A8] mt-0.5">
                      {lang === 'bn'
                        ? 'মাসিক মাত্র ৳২০ সাবস্ক্রিপশন নিলেই সকল প্রিমিয়াম বই, ই-ইঙ্ক রিডার ও অডিও সিঙ্ক আনলক হবে।'
                        : 'Subscribe for just ৳20/month to unlock all premium books and audio sync.'}
                    </p>
                  </div>
                </div>
                <Link
                  href="/pricing"
                  className="px-5 py-2.5 rounded-full bg-[#D8B46A] text-[#141413] text-xs font-bold hover:bg-[#E7C680] shrink-0 text-center"
                >
                  {lang === 'bn' ? '৳২০/মাস আনলক করুন' : 'Unlock ৳20/mo'}
                </Link>
              </div>
            )}
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#ECEAE2]">
            {access.canRead ? (
              <>
                <Link
                  href={`/reader/${book.id}?mode=read`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#141413] text-white text-sm font-bold hover:bg-[#174236] transition-colors shadow-xs"
                >
                  <BookOpen className="w-4 h-4" />
                  {resumePage
                    ? lang === 'bn'
                      ? `পৃষ্ঠা ${toBnNumber(resumePage, 'bn')} থেকে পড়ুন`
                      : `Continue Reading (P.${resumePage})`
                    : lang === 'bn'
                      ? 'ই-ইঙ্ক রিডারে পড়ুন'
                      : 'Read in E-Ink'}
                </Link>

                <Link
                  href={`/reader/${book.id}?mode=listen`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#174236] text-white text-sm font-bold hover:bg-[#103128] transition-colors shadow-xs"
                >
                  <Headphones className="w-4 h-4" />
                  {resumePage
                    ? lang === 'bn'
                      ? `পৃষ্ঠা ${toBnNumber(resumePage, 'bn')} থেকে শুনুন`
                      : `Listen from P.${resumePage}`
                    : lang === 'bn'
                      ? 'শুনুন (অডিও সিঙ্ক)'
                      : 'Listen (Audio Sync)'}
                </Link>

                {access.canDownload && (
                  <a
                    href={`/api/v1/reader/${book.id}/pdf?download=1`}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white border border-[#DDDAD0] text-[#141413] text-sm font-semibold hover:bg-[#ECEAE2] transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    {t.sections.downloadPdf}
                  </a>
                )}
              </>
            ) : (
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#174236] text-white text-sm font-bold hover:bg-[#103128] transition-colors"
              >
                <Crown className="w-4 h-4 text-[#D8B46A]" />
                {t.reader.unlockBtn}
              </Link>
            )}

            <button
              type="button"
              onClick={toggleFavorite}
              className={`inline-flex items-center gap-2 px-4 py-3 rounded-full border text-sm font-semibold transition-colors cursor-pointer ${
                favorited
                  ? 'bg-[#141413] border-[#141413] text-[#D8B46A]'
                  : 'bg-white border-[#DDDAD0] text-[#52504A] hover:bg-[#ECEAE2]'
              }`}
            >
              <Heart className={`w-4 h-4 ${favorited ? 'fill-current' : ''}`} />
              {favorited
                ? lang === 'bn' ? 'সংরক্ষিত' : 'Saved'
                : lang === 'bn' ? 'পছন্দ করুন' : 'Save'}
            </button>
          </div>

          {/* Transparent Source Attribution & Copyright Claim / Author Enlistment Bar */}
          <div className="pt-3 border-t border-[#ECEAE2] flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6860]">
            <div>
              <span className="font-semibold text-[#141413]">
                {lang === 'bn' ? 'সংগ্রহের উৎস: ' : 'Source: '}
              </span>
              {book.sourceName ? (
                book.sourceUrl ? (
                  <a
                    href={book.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#174236] underline underline-offset-2"
                  >
                    {book.sourceName}
                  </a>
                ) : (
                  <span>{book.sourceName}</span>
                )
              ) : (
                <span>
                  {lang === 'bn'
                    ? 'উন্মুক্ত শিক্ষামূলক ও অনলাইন সংগ্রহ (ব্যক্তিগত অধ্যয়নের জন্য)'
                    : 'Free Online Educational Archive (Fair Use)'}
                </span>
              )}
            </div>
            <Link
              href={`/copyright-claim?bookId=${book.id}`}
              className="text-[#B08943] hover:text-[#174236] font-semibold underline underline-offset-2"
            >
              {lang === 'bn'
                ? 'কপিরাইট দাবি / লেখক হিসেবে আয় শুরু করুন →'
                : 'Copyright Owner? Enlist to Earn or Request Removal →'}
            </Link>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 paper-card rounded-3xl p-6 space-y-4">
          <h2 className="font-editorial text-xl font-bold text-[#141413]">
            {lang === 'bn' ? 'আপনার মতামত লিখুন' : 'Write a Reader Review'}
          </h2>
          <form onSubmit={submitReview} className="space-y-4">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button key={star} type="button" onClick={() => setRating(star)} className="p-1 cursor-pointer">
                  <Star className={`w-5 h-5 ${star <= rating ? 'text-[#B08943] fill-current' : 'text-[#D6D2C7]'}`} />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={lang === 'bn' ? 'বইটি পড়ে আপনার কেমন লাগলো?' : 'Share your thoughts about this book...'}
              className="w-full p-3.5 rounded-2xl bg-[#F8F7F4] border border-[#E2DFD6] text-sm focus:outline-none focus:border-[#141413]"
              required
            />
            {msg && <p className="text-xs text-[#174236] font-semibold">{msg}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-full bg-[#141413] text-white text-sm font-semibold hover:bg-[#174236] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? '...' : lang === 'bn' ? 'রিভিউ জমা দিন' : 'Submit Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-editorial text-xl font-bold text-[#141413]">
            {lang === 'bn' ? `পাঠক রিভিউ (${toBnNumber(reviews.length, 'bn')})` : `Reader Reviews (${reviews.length})`}
          </h2>
          {reviews.length === 0 ? (
            <div className="paper-card rounded-3xl p-8 text-center text-sm text-[#7D7A72]">
              {lang === 'bn' ? 'এখনো কোনো রিভিউ নেই।' : 'No reviews yet.'}
            </div>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="paper-card rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#ECEAE2] flex items-center justify-center text-[#141413]">
                      <User className="w-4 h-4" />
                    </div>
                    <span className="font-semibold text-sm text-[#141413]">{rev.user.name}</span>
                  </div>
                  <div className="flex items-center gap-0.5 text-[#B08943]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-[#3F3E3A] leading-relaxed">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {relatedBooks.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-editorial text-2xl font-bold text-[#141413]">
            {lang === 'bn' ? 'সম্পর্কিত আরও বই' : 'Related Books'}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
            {relatedBooks.map((rb) => (
              <BookCard key={rb.id} book={rb} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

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
    author: { name: string; nameBn: string; biography: string | null; biographyBn: string | null };
    category: { name: string; nameBn: string; slug: string };
    publisher: { name: string; nameBn: string } | null;
  };
  access: { canRead: boolean; canDownload: boolean; reason: string };
  initialFavorited: boolean;
  initialReviews: ReviewItem[];
  relatedBooks: BookCardItem[];
}

export function BookDetailClient({
  book,
  access,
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      {/* Main Hero Card */}
      <div className="paper-card rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Book Cover */}
        <div className="lg:col-span-4 flex flex-col items-center">
          <div className="w-full max-w-[290px] aspect-[3/4] rounded-xl overflow-hidden book-spine bg-[#E5DDD0]">
            <img src={book.coverImage} alt={title} className="w-full h-full object-cover" />
          </div>
          <div className="mt-4 flex items-center gap-4 text-xs text-[#5C534A]">
            <span className="flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-[#9E3A24]" />
              {toBnNumber(book.pageCount, lang)} {t.sections.pages}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 text-[#1B4D3E]" />
              {toBnNumber(book.viewsCount, lang)}
            </span>
            <span className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-[#A67C2E] fill-current" />
              {avgRating}
            </span>
          </div>
        </div>

        {/* Details & Actions */}
        <div className="lg:col-span-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/books?category=${book.category.slug}`}
                className="px-3 py-1 rounded-md bg-[#F2ECE1] text-[#5C534A] text-xs font-semibold hover:text-[#9E3A24]"
              >
                {categoryName}
              </Link>
              {book.bookType === 'FREE' ? (
                <span className="px-3 py-1 rounded-md bg-[#E9F3EF] text-[#1B4D3E] text-xs font-bold">
                  {t.sections.free} PDF
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-[#FBF4E4] text-[#A67C2E] text-xs font-bold">
                  <Crown className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'প্রিমিয়াম (৳২০/মাস পাসে আনলক)' : 'Premium (Included in ৳20/mo Pass)'}
                </span>
              )}
            </div>

            <div>
              <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#1E1915] leading-tight">
                {title}
              </h1>
              {lang === 'bn' && book.title !== book.titleBn && (
                <p className="text-sm text-[#7D7267] mt-1">{book.title}</p>
              )}
              <p className="text-base text-[#5C534A] mt-2 font-medium">
                {lang === 'bn' ? 'লেখক:' : 'Author:'}{' '}
                <span className="text-[#1E1915] font-semibold">{authorName}</span>
                {book.publisher && (
                  <>
                    {' · '}
                    <span className="text-[#7D7267]">
                      {pickLang(lang, book.publisher.name, book.publisher.nameBn)}
                    </span>
                  </>
                )}
              </p>
            </div>

            <p className="text-base text-[#3D352E] leading-relaxed whitespace-pre-line">{desc}</p>

            {/* Access Policy Status Banner */}
            {access.canRead ? (
              <div className="rounded-xl bg-[#E9F3EF] border border-[#C6DFD5] p-4 flex items-center gap-3 text-sm text-[#1B4D3E]">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>
                  {book.bookType === 'FREE'
                    ? lang === 'bn'
                      ? 'এই বইটি সম্পূর্ণ ফ্রি — এখনই অনলাইনে পড়ুন বা PDF ডাউনলোড করুন।'
                      : 'This book is Free — read online or download PDF immediately.'
                    : lang === 'bn'
                      ? 'আপনার সক্রিয় সাবস্ক্রিপশনের মাধ্যমে এই প্রিমিয়াম বইটি আনলক করা হয়েছে!'
                      : 'Unlocked with your active Reader Pass! Read online or download PDF.'}
                </span>
              </div>
            ) : (
              <div className="rounded-xl bg-[#FBF4E4] border border-[#EAD9B0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 text-sm text-[#6E5118]">
                  <Lock className="w-5 h-5 shrink-0 mt-0.5 text-[#A67C2E]" />
                  <div>
                    <p className="font-bold">
                      {lang === 'bn' ? 'প্রিমিয়াম সাবস্ক্রিপশন প্রয়োজন' : 'Monthly Reader Pass Required'}
                    </p>
                    <p className="text-xs mt-0.5">
                      {lang === 'bn'
                        ? 'মাসিক মাত্র ৳২০ সাবস্ক্রিপশন নিলেই এই বইসহ সকল প্রিমিয়াম PDF, অডিওবুক ও পডকাস্ট আনলক হবে।'
                        : 'Subscribe for just ৳20/month to unlock this book and the entire premium catalog.'}
                    </p>
                  </div>
                </div>
                <Link
                  href="/pricing"
                  className="px-4 py-2 rounded-lg bg-[#9E3A24] text-white text-xs font-bold hover:bg-[#7F2D1B] shrink-0 text-center"
                >
                  {lang === 'bn' ? '৳২০/মাস আনলক করুন' : 'Unlock ৳20/mo'}
                </Link>
              </div>
            )}
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#EFE8DC]">
            {access.canRead ? (
              <>
                <Link
                  href={`/reader/${book.id}`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#9E3A24] text-white text-sm font-bold hover:bg-[#7F2D1B] transition-colors shadow-xs"
                >
                  <BookOpen className="w-4 h-4" />
                  {t.sections.readNow}
                </Link>
                {access.canDownload && (
                  <a
                    href={`/api/v1/reader/${book.id}/pdf?download=1`}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1B4D3E] text-white text-sm font-semibold hover:bg-[#143B2F] transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    {t.sections.downloadPdf}
                  </a>
                )}
              </>
            ) : (
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#9E3A24] text-white text-sm font-bold hover:bg-[#7F2D1B] transition-colors"
              >
                <Crown className="w-4 h-4 text-[#F5D487]" />
                {t.reader.unlockBtn}
              </Link>
            )}

            <button
              type="button"
              onClick={toggleFavorite}
              className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                favorited
                  ? 'bg-[#FCECE9] border-[#E8BEB4] text-[#9E3A24]'
                  : 'bg-white border-[#DDD3C4] text-[#3D352E] hover:bg-[#F2ECE1]'
              }`}
            >
              <Heart className={`w-4 h-4 ${favorited ? 'fill-current' : ''}`} />
              {favorited
                ? lang === 'bn'
                  ? 'পছন্দের তালিকায় আছে'
                  : 'Saved'
                : lang === 'bn'
                  ? 'পছন্দ করুন'
                  : 'Favorite'}
            </button>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 paper-card rounded-2xl p-6 space-y-4">
          <h2 className="font-editorial text-xl font-bold text-[#1E1915]">
            {lang === 'bn' ? 'আপনার মতামত লিখুন' : 'Write a Reader Review'}
          </h2>
          <form onSubmit={submitReview} className="space-y-4">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= rating ? 'text-[#A67C2E] fill-current' : 'text-[#D6CCBE]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                lang === 'bn' ? 'বইটি পড়ে আপনার কেমন লাগলো?' : 'Share what you thought about this book...'
              }
              className="w-full p-3 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
              required
            />
            {msg && <p className="text-xs text-[#1B4D3E] font-medium">{msg}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#1E1915] text-white text-sm font-semibold hover:bg-[#332B24] disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? '...'
                : lang === 'bn'
                  ? 'রিভিউ জমা দিন'
                  : 'Submit Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-editorial text-xl font-bold text-[#1E1915]">
            {lang === 'bn' ? `পাঠক রিভিউ (${toBnNumber(reviews.length, 'bn')})` : `Reader Reviews (${reviews.length})`}
          </h2>
          {reviews.length === 0 ? (
            <div className="paper-card rounded-2xl p-8 text-center text-sm text-[#7D7267]">
              {lang === 'bn' ? 'এখনো কোনো রিভিউ নেই। প্রথম রিভিউটি আপনিই দিন!' : 'No reviews yet. Be the first to review!'}
            </div>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="paper-card rounded-xl p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-[#EFE7DA] flex items-center justify-center text-[#9E3A24]">
                      <User className="w-4 h-4" />
                    </div>
                    <span className="font-semibold text-sm text-[#1E1915]">{rev.user.name}</span>
                  </div>
                  <div className="flex items-center gap-0.5 text-[#A67C2E]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-[#3D352E] leading-relaxed">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Books */}
      {relatedBooks.length > 0 && (
        <section className="space-y-5">
          <h2 className="font-editorial text-2xl font-bold text-[#1E1915]">
            {lang === 'bn' ? 'সম্পর্কিত আরও বই' : 'Related Books'}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {relatedBooks.map((rb) => (
              <BookCard key={rb.id} book={rb} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

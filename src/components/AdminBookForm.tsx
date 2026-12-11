'use client';

import React, { useState } from 'react';
import { Upload, FileText, Image as ImageIcon, CheckCircle2, Loader2 } from 'lucide-react';
import { uploadFileInChunks } from '@/lib/uploadClient';

interface CategoryOption {
  id: string;
  name: string;
  nameBn: string;
}

interface AuthorOption {
  id: string;
  name: string;
  nameBn: string;
}

export function AdminBookForm({
  categories,
  authors,
  onCreated,
}: {
  categories: CategoryOption[];
  authors: AuthorOption[];
  onCreated: () => void;
}) {
  const [form, setForm] = useState({
    title: '',
    titleBn: '',
    isbn: '',
    categoryId: categories[0]?.id || '',
    authorId: authors[0]?.id || '',
    newAuthorName: '',
    newAuthorNameBn: '',
    language: 'bn',
    description: '',
    descriptionBn: '',
    coverImage: '/covers/cover-novel-river.jpg',
    pdfFileId: '',
    pdfUrl: '',
    pageCount: 1,
    bookType: 'PREMIUM' as 'FREE' | 'PREMIUM',
    price: 0,
    isFeatured: true,
    isPopular: false,
    isDownloadable: true,
    isReadableOnline: true,
    status: 'PUBLISHED' as 'PUBLISHED' | 'DRAFT',
  });

  const [pdfUploading, setPdfUploading] = useState(false);
  const [pdfProgress, setPdfProgress] = useState(0);
  const [pdfFileName, setPdfFileName] = useState('');

  const [coverUploading, setCoverUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setError('Please select a valid PDF file (.pdf)');
      return;
    }
    setError('');
    setPdfUploading(true);
    setPdfProgress(5);
    setPdfFileName(file.name);
    try {
      const res = await uploadFileInChunks(file, 'PDF', (pct) => setPdfProgress(pct));
      setForm((prev) => ({
        ...prev,
        pdfFileId: res.fileId,
        pageCount: res.pageCount || prev.pageCount,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF upload failed');
      setPdfFileName('');
    } finally {
      setPdfUploading(false);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setCoverUploading(true);
    try {
      const res = await uploadFileInChunks(file, 'COVER');
      setForm((prev) => ({ ...prev, coverImage: res.url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cover upload failed');
    } finally {
      setCoverUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.pdfFileId && !form.pdfUrl.trim()) {
      setError('Please upload a PDF file or provide a PDF URL.');
      return;
    }
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const res = await fetch('/api/v1/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          authorId: form.newAuthorName.trim() ? undefined : form.authorId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to publish book');
      setSuccess(`"${data.book.titleBn || data.book.title}" published successfully!`);
      setForm((prev) => ({
        ...prev,
        title: '',
        titleBn: '',
        isbn: '',
        newAuthorName: '',
        newAuthorNameBn: '',
        description: '',
        descriptionBn: '',
        pdfFileId: '',
        pdfUrl: '',
        pageCount: 1,
      }));
      setPdfFileName('');
      setPdfProgress(0);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Publish failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="paper-card rounded-2xl p-6 space-y-5">
      <div className="border-b border-[#EFE8DC] pb-4 flex items-center justify-between">
        <div>
          <h2 className="font-editorial text-xl font-bold text-[#1E1915]">
            নতুন PDF বই আপলোড করুন · Upload New PDF Book
          </h2>
          <p className="text-xs text-[#5C534A] mt-0.5">
            Direct chunked PDF upload (up to 60MB) with automatic page detection.
          </p>
        </div>
      </div>

      {/* PDF & Cover Upload Dropzones */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border-2 border-dashed border-[#D5C9B8] bg-[#FAF7F2] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#1E1915] flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#9E3A24]" />
              PDF File Upload *
            </span>
            {form.pdfFileId && (
              <span className="text-[11px] font-bold text-[#1B4D3E] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Ready ({form.pageCount} pages)
              </span>
            )}
          </div>
          <label className="flex flex-col items-center justify-center py-4 px-3 rounded-lg bg-white border border-[#E5DDD0] hover:border-[#9E3A24] cursor-pointer transition-colors">
            {pdfUploading ? (
              <div className="flex flex-col items-center gap-1.5 text-xs text-[#9E3A24] font-semibold">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Uploading... {pdfProgress}%</span>
              </div>
            ) : (
              <>
                <Upload className="w-5 h-5 text-[#9E3A24] mb-1" />
                <span className="text-xs font-semibold text-[#1E1915] text-center">
                  {pdfFileName || 'Click to choose PDF file (max 60MB)'}
                </span>
              </>
            )}
            <input type="file" accept="application/pdf,.pdf" onChange={handlePdfUpload} className="hidden" />
          </label>
          <input
            type="url"
            value={form.pdfUrl}
            onChange={(e) => setForm({ ...form, pdfUrl: e.target.value })}
            placeholder="Or paste external direct PDF URL (optional)"
            className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#DDD3C4] text-xs"
          />
        </div>

        <div className="rounded-xl border-2 border-dashed border-[#D5C9B8] bg-[#FAF7F2] p-4 space-y-2.5">
          <span className="text-xs font-bold text-[#1E1915] flex items-center gap-1.5">
            <ImageIcon className="w-4 h-4 text-[#1B4D3E]" />
            Book Cover Image
          </span>
          <div className="flex items-center gap-3">
            <img
              src={form.coverImage}
              alt="Cover preview"
              className="w-16 h-22 rounded-lg object-cover border border-[#DDD3C4] shrink-0 bg-white"
            />
            <div className="flex-1 space-y-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#DDD3C4] text-xs font-semibold hover:border-[#1B4D3E] cursor-pointer">
                {coverUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                Upload Cover (JPG/PNG)
                <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'River', url: '/covers/cover-novel-river.jpg' },
                  { label: 'Islamic', url: '/covers/cover-islamic-heritage.jpg' },
                  { label: 'Academic', url: '/covers/cover-career-study.svg' },
                  { label: 'Poetry', url: '/covers/cover-poetry-bengal.svg' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setForm({ ...form, coverImage: preset.url })}
                    className="px-2 py-0.5 rounded bg-white border border-[#DDD3C4] text-[10px] hover:border-[#9E3A24] cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Metadata Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">Book Title (English) *</label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Shesher Kobita"
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">বইয়ের নাম (বাংলা) *</label>
          <input
            type="text"
            required
            value={form.titleBn}
            onChange={(e) => setForm({ ...form, titleBn: e.target.value })}
            placeholder="যেমন: শেষের কবিতা"
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">Category *</label>
          <select
            value={form.categoryId}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameBn} ({c.name})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Existing Author</label>
          <select
            value={form.authorId}
            onChange={(e) => setForm({ ...form, authorId: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
          >
            {authors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nameBn} ({a.name})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Or Quick New Author (Optional)</label>
          <input
            type="text"
            value={form.newAuthorName}
            onChange={(e) => setForm({ ...form, newAuthorName: e.target.value, newAuthorNameBn: e.target.value })}
            placeholder="Type new author name..."
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">Access Policy *</label>
          <select
            value={form.bookType}
            onChange={(e) => setForm({ ...form, bookType: e.target.value as 'FREE' | 'PREMIUM' })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm font-semibold"
          >
            <option value="PREMIUM">Premium (৳20/mo Pass)</option>
            <option value="FREE">Free (Public)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Page Count</label>
          <input
            type="number"
            min={1}
            value={form.pageCount}
            onChange={(e) => setForm({ ...form, pageCount: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Language</label>
          <select
            value={form.language}
            onChange={(e) => setForm({ ...form, language: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
          >
            <option value="bn">Bangla (বাংলা)</option>
            <option value="en">English</option>
            <option value="both">Bangla + English</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Publish Status</label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as 'PUBLISHED' | 'DRAFT' })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
          >
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">Description (English)</label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">বিবরণ (বাংলা)</label>
          <textarea
            rows={2}
            value={form.descriptionBn}
            onChange={(e) => setForm({ ...form, descriptionBn: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
          />
        </div>
      </div>

      {/* Toggles */}
      <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-[#3D352E]">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={form.isDownloadable}
            onChange={(e) => setForm({ ...form, isDownloadable: e.target.checked })}
            className="accent-[#1B4D3E]"
          />
          Allow PDF Download
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={form.isFeatured}
            onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
            className="accent-[#9E3A24]"
          />
          Featured on Homepage
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={form.isPopular}
            onChange={(e) => setForm({ ...form, isPopular: e.target.checked })}
            className="accent-[#9E3A24]"
          />
          Mark Popular
        </label>
      </div>

      {error && <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
      {success && <p className="text-xs text-[#1B4D3E] bg-[#E9F3EF] border border-[#C1DDD2] rounded-lg p-3 font-semibold">{success}</p>}

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="submit"
          disabled={submitting || pdfUploading}
          className="px-6 py-2.5 rounded-xl bg-[#9E3A24] text-white text-sm font-bold hover:bg-[#7F2D1B] disabled:opacity-50 cursor-pointer"
        >
          {submitting ? 'Publishing...' : 'Publish PDF Book'}
        </button>
      </div>
    </form>
  );
}

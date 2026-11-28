/**
 * ALVINA ERP - HOMEPAGE & STOREFRONT CMS MANAGER
 * Allows admins to manage Announcement Bar, Hero Banners, Section ordering,
 * visibility, customer review moderation, and featured products without code changes.
 */

import React, { useState } from 'react';
import { HomepageSectionConfig, CustomerReview, Product, Language } from '../types';
import {
  LayoutTemplate,
  Sliders,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  Star,
  MessageSquare,
  Sparkles,
  Image as ImageIcon,
  ExternalLink,
  Plus,
  Trash2,
  Check,
  Megaphone,
} from 'lucide-react';

interface HomepageCmsViewProps {
  sections: HomepageSectionConfig[];
  reviews: CustomerReview[];
  products: Product[];
  onSaveSections: (sections: HomepageSectionConfig[]) => void;
  onApproveReview: (id: string) => void;
  onRejectReview: (id: string) => void;
  onReplyReview: (id: string, reply: string) => void;
  lang?: Language;
}

export const HomepageCmsView: React.FC<HomepageCmsViewProps> = ({
  sections,
  reviews,
  products,
  onSaveSections,
  onApproveReview,
  onRejectReview,
  onReplyReview,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'sections' | 'hero' | 'reviews'>('sections');
  const [sectionList, setSectionList] = useState<HomepageSectionConfig[]>(sections);
  const [isSaved, setIsSaved] = useState(false);

  // Review reply state
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // Toggle section visibility
  const handleToggleSection = (id: string) => {
    const updated = sectionList.map((s) => (s.id === id ? { ...s, isEnabled: !s.isEnabled } : s));
    setSectionList(updated);
  };

  // Move section up / down
  const handleMove = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === sectionList.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const cloned = [...sectionList];
    const temp = cloned[index];
    cloned[index] = cloned[targetIndex];
    cloned[targetIndex] = temp;

    // reassign order numbers
    const reordered = cloned.map((s, idx) => ({ ...s, order: idx + 1 }));
    setSectionList(reordered);
  };

  const handleSaveAll = () => {
    onSaveSections(sectionList);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <LayoutTemplate className="w-5 h-5 text-[#60A5FA]" />
            <span>{isBn ? 'হোমপেজ ও ওয়েবসাইট কন্টেন্ট কন্ট্রোল' : 'Storefront Homepage & CMS'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'টপ ব্যানার, হিরো স্লাইডার, সেকশনের সিরিয়াল ও কাস্টমার রিভিউ লাইভ নিয়ন্ত্রণ করুন'
              : 'Manage announcement bar, hero banners, section reordering, and customer review moderation'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Tab buttons */}
          <div className="flex items-center gap-1.5 bg-[var(--admin-surface-alt)] p-1.5 rounded-2xl border border-[var(--admin-border)]">
            <button
              onClick={() => setActiveTab('sections')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'sections'
                  ? 'bg-[#2563EB] text-white shadow-md'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              {isBn ? 'হোমপেজ সেকশনসমূহ' : 'Sections Order'}
            </button>
            <button
              onClick={() => setActiveTab('hero')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'hero'
                  ? 'bg-[#2563EB] text-white shadow-md'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              {isBn ? 'অফার ও ব্যানার' : 'Banners & Offers'}
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'reviews'
                  ? 'bg-[#2563EB] text-white shadow-md'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              {isBn ? 'কাস্টমার রিভিউ' : 'Customer Reviews'} ({reviews.length})
            </button>
          </div>

          <button
            onClick={handleSaveAll}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs shadow-md transition-all cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{isSaved ? 'সেভ সম্পন্ন ✓' : 'পরিবর্তন সংরক্ষণ করুন'}</span>
          </button>
        </div>
      </div>

      {/* 1. SECTIONS ORDER & VISIBILITY TAB */}
      {activeTab === 'sections' && (
        <div className="space-y-4">
          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
              <span>হোমপেজের উপর থেকে নিচ পর্যন্ত সাজানো ক্রম (Order)</span>
              <span>মোট সেকশন: {sectionList.length} টি</span>
            </div>

            <div className="divide-y divide-[var(--admin-border)]">
              {sectionList.map((sec, idx) => (
                <div
                  key={sec.id}
                  className={`p-4 flex items-center justify-between transition-colors ${
                    sec.isEnabled ? 'hover:bg-[var(--admin-soft-bg)]' : 'opacity-60 bg-[var(--admin-surface-alt)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg bg-[var(--admin-surface)] text-[#60A5FA] text-xs font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                        <span>{sec.banglaTitle}</span>
                        <span className="text-[11px] text-[var(--admin-text-muted)] font-normal">({sec.title})</span>
                      </div>
                      <div className="text-[10px] text-[var(--admin-text-muted)] mt-0.5">
                        টাইপ: <code className="text-[#60A5FA]">{sec.type}</code>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Move Up / Down Buttons */}
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleMove(idx, 'up')}
                        disabled={idx === 0}
                        className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        title="Move Up"
                      >
                        <MoveUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMove(idx, 'down')}
                        disabled={idx === sectionList.length - 1}
                        className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        title="Move Down"
                      >
                        <MoveDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Enable / Disable Toggle */}
                    <button
                      onClick={() => handleToggleSection(sec.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        sec.isEnabled
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {sec.isEnabled ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>দৃশ্যমান (Visible)</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>লুকানো (Hidden)</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. HERO SLIDER & ANNOUNCEMENT BAR TAB */}
      {activeTab === 'hero' && (
        <div className="space-y-6">
          {/* Announcement Bar Settings */}
          <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3">
            <h4 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#60A5FA]" />
              <span>টপ অ্যানাউন্সমেন্ট বার (Announcement Bar Message)</span>
            </h4>
            <p className="text-xs text-[var(--admin-text-muted)]">
              ওয়েবসাইটের একদম উপরে যে অফার ও ফ্রি ডেলিভারি ব্যানার স্ক্রল করে
            </p>
            <textarea
              rows={2}
              value={
                sectionList.find((s) => s.type === 'announcement_bar')?.promotionalText ||
                'রমজান ও ঈদ কালেকশনে সারাদেশে ডেলিভারি মাত্র ৮০ টাকা! বন্ধুদের রেফার করলেই পাচ্ছেন ৫% নিশ্চিত ছাড়!'
              }
              onChange={(e) => {
                const val = e.target.value;
                setSectionList(
                  sectionList.map((s) =>
                    s.type === 'announcement_bar' ? { ...s, promotionalText: val } : s
                  )
                );
              }}
              className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl p-3 text-xs text-[var(--admin-text)]"
            />
          </div>

          {/* Hero Banner Images */}
          <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
            <h4 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#60A5FA]" />
              <span>হিরো স্লাইডার ও প্রধান ব্যানার ইমেজ (Hero Banner)</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs text-[var(--admin-text-muted)] block">ব্যানার ইমেজ লিংক (WebP / JPG)</label>
                <input
                  type="text"
                  value={
                    sectionList.find((s) => s.type === 'hero_slider')?.bannerImage ||
                    '/src/assets/images/fashion_organza_dress_1791729125639.jpg'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    setSectionList(
                      sectionList.map((s) =>
                        s.type === 'hero_slider' ? { ...s, bannerImage: val } : s
                      )
                    );
                  }}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)]"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs text-[var(--admin-text-muted)] block">ক্লিক করলে যে পেজে যাবে (Target Link)</label>
                <input
                  type="text"
                  value={
                    sectionList.find((s) => s.type === 'hero_slider')?.bannerLink ||
                    '/category/womens-clothing'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    setSectionList(
                      sectionList.map((s) =>
                        s.type === 'hero_slider' ? { ...s, bannerLink: val } : s
                      )
                    );
                  }}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)]"
                />
              </div>
            </div>

            {/* Banner preview */}
            <div className="rounded-xl overflow-hidden border border-[var(--admin-border)] h-48 relative bg-black/40">
              <img
                src={
                  sectionList.find((s) => s.type === 'hero_slider')?.bannerImage ||
                  '/src/assets/images/fashion_organza_dress_1791729125639.jpg'
                }
                alt="Banner Preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-4">
                <span className="text-xs font-bold text-white bg-[#070B12]/70 px-3 py-1 rounded-lg backdrop-blur-md">
                  লাইভ প্রিভিউ (Desktop & Mobile)
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. CUSTOMER REVIEWS TAB */}
      {activeTab === 'reviews' && (
        <div className="space-y-4">
          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
              <span>কাস্টমার রিভিউ অনুমোদন ও রিপ্লাই মডারেশন</span>
              <span>মোট রিভিউ: {reviews.length} টি</span>
            </div>

            <div className="divide-y divide-[var(--admin-border)]">
              {reviews.map((rev) => (
                <div key={rev.id} className="p-4 hover:bg-[var(--admin-soft-bg)] transition-colors space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--admin-text)] text-xs">{rev.customerName}</span>
                        {rev.customerPhone && (
                          <span className="text-[11px] text-[var(--admin-text-muted)]">({rev.customerPhone})</span>
                        )}
                        <span className="text-[10px] text-[#60A5FA] bg-[var(--admin-surface)] px-2 py-0.5 rounded border border-[var(--admin-border)]">
                          {rev.productName}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 mt-1 text-amber-400">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          rev.status === 'Approved'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : rev.status === 'Rejected'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {rev.status}
                      </span>
                      {rev.status !== 'Approved' && (
                        <button
                          onClick={() => onApproveReview(rev.id)}
                          className="px-2 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-white text-[11px] font-semibold"
                        >
                          অনুমোদন
                        </button>
                      )}
                      {rev.status !== 'Rejected' && (
                        <button
                          onClick={() => onRejectReview(rev.id)}
                          className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white text-[11px] font-semibold"
                        >
                          বাতিল
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-[var(--admin-text)] leading-relaxed italic bg-[var(--admin-surface-alt)] p-2.5 rounded-xl border border-[var(--admin-border)]">
                    "{rev.comment}"
                  </p>

                  {rev.reply && (
                    <div className="text-[11px] text-[#60A5FA] bg-[var(--admin-soft-bg)] p-2 rounded-lg border border-[var(--admin-border)] ml-4">
                      <span className="font-bold">আলভিনা রিপ্লাই:</span> {rev.reply}
                    </div>
                  )}

                  {!rev.reply && (
                    <button
                      onClick={() => {
                        setReplyingReviewId(rev.id);
                        setReplyText('');
                      }}
                      className="text-[11px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] underline cursor-pointer"
                    >
                      + উত্তর / রিপ্লাই লিখুন
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Review Reply Modal */}
      {replyingReviewId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] p-5 rounded-2xl space-y-4 text-[var(--admin-text)]">
            <h4 className="text-base font-bold text-[#60A5FA]">কাস্টমার রিভিউতে রিপ্লাই দিন</h4>
            <div>
              <label className="text-xs text-[var(--admin-text-muted)] block mb-1">অফিসিয়াল বার্তা / রিপ্লাই</label>
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                rows={3}
                placeholder="ধন্যবাদ আপু! আপনার মতামতের জন্য আমরা কৃতজ্ঞ..."
                className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl p-3 text-xs text-[var(--admin-text)]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setReplyingReviewId(null)}
                className="px-4 py-2 rounded-xl text-xs bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)]"
              >
                বাতিল
              </button>
              <button
                onClick={() => {
                  if (replyingReviewId && replyText.trim()) {
                    onReplyReview(replyingReviewId, replyText.trim());
                    setReplyingReviewId(null);
                  }
                }}
                className="px-4 py-2 rounded-xl text-xs bg-[#2563EB] text-white font-bold hover:bg-[#1D4ED8]"
              >
                রিপ্লাই পোস্ট করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

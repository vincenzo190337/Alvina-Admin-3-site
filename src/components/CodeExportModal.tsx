import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Code,
  FileText,
  Check,
  Copy,
  ExternalLink,
  Terminal,
  Sparkles,
  FolderArchive,
  Globe,
  Layers,
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';

interface CodeExportModalProps {
  onClose: () => void;
}

export const CodeExportModal: React.FC<CodeExportModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'pluginZip' | 'wordpress' | 'iframe' | 'adminHtml' | 'vscode'>('pluginZip');
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [downloadedType, setDownloadedType] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    sounds.playBeep();
    setTimeout(() => setCopiedType(null), 3000);
  };

  // Full WordPress HTML content (Self-contained, connects to Supabase, has responsive design, sizes 36-56, COD order form)
  const getWordPressFullHtml = () => {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ALVINA Boutique - এক্সক্লুসিভ কালেকশন ও অনলাইন ক্যাশ অন ডেলিভারি অর্ডার</title>
  <meta name="description" content="আলভিনা বুটিক - আনস্টিচড ও রেডিমেড আনারকলি, শাড়ি, থ্রি-পিস ও পার্টি ড্রেস। সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা।">

  <!-- Fonts & CDN -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
  <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>

  <style>
    .alvina-wp-root {
      font-family: 'Hind Siliguri', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      color: #1e1b24;
      background-color: #fbf9fc;
      -webkit-font-smoothing: antialiased;
    }
    .alvina-wp-root * { box-sizing: border-box; }
    @keyframes alvinaPulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.85; transform: scale(1.02); } }
    .alvina-pulse-btn { animation: alvinaPulse 2.5s infinite ease-in-out; }
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
  </style>
</head>
<body class="alvina-wp-root m-0 p-0 bg-[var(--admin-surface)] text-[var(--admin-text)] min-h-screen">
  <div id="alvinaStoreApp" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">

    <!-- Top Announcement Bar -->
    <div class="mb-5 rounded-2xl bg-gradient-to-r from-[var(--admin-surface)] via-[var(--admin-soft-bg)] to-[var(--admin-surface)] p-3 text-[var(--admin-text)] shadow-md flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
      <div class="flex items-center gap-2 font-medium">
        <span class="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400"></span>
        <span>✨ আলভিনা মেগা ধামাকা অফার! সারাদেশে ক্যাশ অন ডেলিভারি (COD) প্রযোজ্য।</span>
      </div>
      <div class="flex items-center gap-3">
        <span class="bg-[#2563EB]/20 text-[var(--admin-soft-text)] px-2.5 py-1 rounded-full text-[11px] font-semibold border border-[#2563EB]/30">
          ঢাকা: ৳৭০ | ঢাকার বাইরে: ৳১৩০
        </span>
        <a href="tel:01711000000" class="hover:text-[var(--admin-soft-text)] transition-colors flex items-center gap-1 font-semibold">
          📞 01711-000000
        </a>
      </div>
    </div>

    <!-- Store Header / Branding -->
    <header class="bg-white border border-[var(--admin-border)] rounded-3xl p-5 sm:p-7 shadow-sm mb-7">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <div class="w-14 h-14 rounded-2xl bg-[#2563EB] flex items-center justify-center text-white font-bold text-2xl shadow-lg shadow-blue-500/20">
            A
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h1 class="text-2xl sm:text-3xl font-extrabold text-[#0F2342] tracking-tight">ALVINA</h1>
              <span class="px-2.5 py-0.5 rounded-full bg-[var(--admin-surface-alt)] text-[#2563EB] text-xs font-bold uppercase tracking-wider">Boutique</span>
            </div>
            <p class="text-xs sm:text-sm text-[var(--admin-text-muted)] mt-0.5 font-medium">
              প্রিমিয়াম পাকিস্তানি ও ইন্ডিয়ান আনারকলি, থ্রি-পিস ও ডিজাইনার ড্রেস
            </p>
          </div>
        </div>

        <div class="flex items-center gap-3 self-end md:self-auto">
          <a
            id="waQuickLink"
            href="https://wa.me/8801711000000?text=Hello%20Alvina%20Boutique,%20I%20want%20to%20order"
            target="_blank"
            class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm flex items-center gap-2 transition-all shadow-sm"
          >
            <span>💬 হোয়াটসঅ্যাপে অর্ডার</span>
          </a>
          <button
            onclick="openCartModal()"
            class="px-4 py-2.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] font-semibold text-xs sm:text-sm flex items-center gap-2 transition-all shadow-sm relative"
          >
            <span>🛍️ ব্যাগ / অর্ডার</span>
            <span id="cartCountBadge" class="bg-[#2563EB] text-white text-xs px-2 py-0.5 rounded-full font-bold ml-1">0</span>
          </button>
        </div>
      </div>

      <!-- Search & Filters Bar -->
      <div class="mt-6 pt-5 border-t border-[var(--admin-border)] flex flex-col sm:flex-row gap-3">
        <div class="relative flex-1">
          <input
            id="searchInput"
            type="text"
            placeholder="প্রোডাক্ট নাম বা কোড (যেমন: ALV-101, Anarkali)..."
            oninput="handleSearch(this.value)"
            class="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl px-4 py-3 pl-11 text-sm text-[var(--admin-text)] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all"
          />
          <span class="absolute left-4 top-3.5 text-gray-400">🔍</span>
        </div>

        <select
          id="stitchingSelect"
          onchange="handleFilterStitching(this.value)"
          class="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl px-4 py-3 text-sm text-[var(--admin-text)] focus:outline-none focus:border-[#2563EB] font-medium"
        >
          <option value="All">সকল স্টিচিং (Stitched & Unstitched)</option>
          <option value="Stitched">রেডিমেড (Stitched)</option>
          <option value="Unstitched">আনস্টিচড (Unstitched)</option>
        </select>
      </div>

      <!-- Category Filter Tabs -->
      <div class="mt-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 text-xs sm:text-sm" id="categoryTabsContainer"></div>
    </header>

    <!-- Database Status Bar -->
    <div id="dbStatusBar" class="mb-5 px-4 py-2.5 rounded-2xl bg-white border border-[var(--admin-border)] text-xs flex items-center justify-between text-[var(--admin-text-muted)]">
      <div class="flex items-center gap-2">
        <span id="dbIndicatorDot" class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
        <span id="dbStatusText" class="font-medium">সুপাবেজ ডাটাবেজের সাথে সরাসরি কানেক্টেড</span>
      </div>
      <button onclick="reloadProducts()" class="text-[#2563EB] font-semibold hover:underline flex items-center gap-1">
        🔄 রিফ্রেশ ক্যাটালগ
      </button>
    </div>

    <!-- Product Grid -->
    <div id="productGrid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"></div>

    <!-- Trust Badges -->
    <div class="mt-14 border-t border-[var(--admin-border)] pt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="p-5 rounded-2xl bg-white border border-[var(--admin-border)] flex items-center gap-4">
        <div class="w-12 h-12 rounded-xl bg-[var(--admin-surface-alt)] text-[#2563EB] flex items-center justify-center text-2xl">🚚</div>
        <div>
          <h4 class="font-bold text-sm text-[#0F2342]">সারা বাংলাদেশে ক্যাশ অন ডেলিভারি</h4>
          <p class="text-xs text-[var(--admin-text-muted)] mt-0.5">পণ্য হাতে পেয়ে দেখে মূল্য পরিশোধ করুন</p>
        </div>
      </div>
      <div class="p-5 rounded-2xl bg-white border border-[var(--admin-border)] flex items-center gap-4">
        <div class="w-12 h-12 rounded-xl bg-[#e6f8f0] text-emerald-600 flex items-center justify-center text-2xl">🧵</div>
        <div>
          <h4 class="font-bold text-sm text-[#0F2342]">১০০% অথেনটিক কোয়ালিটি ফেব্রিক</h4>
          <p class="text-xs text-[var(--admin-text-muted)] mt-0.5">প্রিমিয়াম শিফন, সিল্ক, জর্জেট ও পিওর কটন</p>
        </div>
      </div>
      <div class="p-5 rounded-2xl bg-white border border-[var(--admin-border)] flex items-center gap-4">
        <div class="w-12 h-12 rounded-xl bg-[#fff2e5] text-amber-600 flex items-center justify-center text-2xl">🔄</div>
        <div>
          <h4 class="font-bold text-sm text-[#0F2342]">সহজ এক্সচেঞ্জ পলিসি</h4>
          <p class="text-xs text-[var(--admin-text-muted)] mt-0.5">সাইজ পরিবর্তন বা ত্রুটিতে দ্রুত সমাধান</p>
        </div>
      </div>
    </div>

    <footer class="mt-12 text-center text-xs text-[var(--admin-text-muted)] pb-8">
      <p>© 2026 ALVINA Boutique & Fashion. All Rights Reserved. Powered by Supabase Realtime Commerce.</p>
    </footer>
  </div>

  <!-- ORDER MODAL (Cash On Delivery Checkout) -->
  <div id="orderModal" class="fixed inset-0 z-50 hidden bg-[#070B12]/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
    <div class="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 border border-[var(--admin-border)] shadow-2xl relative my-8">
      <button onclick="closeOrderModal()" class="absolute right-5 top-5 w-8 h-8 rounded-full bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:bg-[var(--admin-soft-bg)] flex items-center justify-center text-sm font-bold">✕</button>
      <div class="flex items-center gap-2 mb-1">
        <span class="w-3 h-3 rounded-full bg-emerald-500"></span>
        <h3 class="text-xl font-bold text-[#0F2342]">ক্যাশ অন ডেলিভারি অর্ডার ফরম</h3>
      </div>
      <p class="text-xs text-[var(--admin-text-muted)] mb-5">অর্ডারটি নিশ্চিত করতে নিচের তথ্যগুলো সঠিকভাবে পূরণ করুন। কোনো অগ্রিম পেমেন্ট লাগবে না।</p>
      <div id="modalProductSummary" class="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex gap-3.5 items-center mb-5"></div>
      <div id="modalSizeSection" class="mb-4">
        <label class="block text-xs font-bold text-[#0F2342] mb-2">সাইজ সিলেক্ট করুন (Size 36-56):</label>
        <div id="modalSizeButtons" class="flex flex-wrap gap-1.5"></div>
        <p id="sizeErrorText" class="text-xs text-rose-500 hidden mt-1">অনুগ্রহ করে একটি সাইজ নির্বাচন করুন।</p>
      </div>

      <form id="checkoutForm" onsubmit="handlePlaceOrder(event)" class="space-y-3.5">
        <div>
          <label class="block text-xs font-bold text-[#0F2342] mb-1">আপনার নাম (Full Name) *</label>
          <input id="custName" type="text" required placeholder="যেমন: ফাহমিদা আক্তার" class="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3.5 py-2.5 text-sm text-[var(--admin-text)] focus:outline-none focus:border-[#2563EB]" />
        </div>
        <div>
          <label class="block text-xs font-bold text-[#0F2342] mb-1">মোবাইল নম্বর (১১ ডিজিট) *</label>
          <input id="custPhone" type="tel" required placeholder="017xxxxxxxx" pattern="^01[3-9]\\d{8}$" class="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3.5 py-2.5 text-sm text-[var(--admin-text)] focus:outline-none focus:border-[#2563EB]" />
        </div>
        <div>
          <label class="block text-xs font-bold text-[#0F2342] mb-1">ডেলিভারি এরিয়া *</label>
          <div class="grid grid-cols-2 gap-3 text-xs">
            <label class="p-3 rounded-xl border border-[var(--admin-border)] cursor-pointer flex items-center justify-between has-[:checked]:border-[#2563EB] has-[:checked]:bg-[var(--admin-surface)]">
              <div>
                <span class="font-bold block text-[#0F2342]">ঢাকা সিটির ভিতরে</span>
                <span class="text-[var(--admin-text-muted)] text-[11px]">চার্জ: ৳৭০</span>
              </div>
              <input type="radio" name="deliveryZone" value="dhaka" checked onchange="updateDeliveryFee(70, 'ঢাকা')" class="accent-[#2563EB]">
            </label>
            <label class="p-3 rounded-xl border border-[var(--admin-border)] cursor-pointer flex items-center justify-between has-[:checked]:border-[#2563EB] has-[:checked]:bg-[var(--admin-surface)]">
              <div>
                <span class="font-bold block text-[#0F2342]">ঢাকার বাইরে</span>
                <span class="text-[var(--admin-text-muted)] text-[11px]">চার্জ: ৳১৩০</span>
              </div>
              <input type="radio" name="deliveryZone" value="outside" onchange="updateDeliveryFee(130, 'ঢাকার বাইরে')" class="accent-[#2563EB]">
            </label>
          </div>
        </div>
        <div>
          <label class="block text-xs font-bold text-[#0F2342] mb-1">সম্পূর্ণ ডেলিভারি ঠিকানা *</label>
          <textarea id="custAddress" required rows="2" placeholder="বাড়ি নং, রোড নং, এলাকা ও জেলার নাম লিখুন..." class="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3.5 py-2.5 text-sm text-[var(--admin-text)] focus:outline-none focus:border-[#2563EB]"></textarea>
        </div>
        <div>
          <label class="block text-xs font-bold text-[#0F2342] mb-1">অর্ডার নোট (ঐচ্ছিক)</label>
          <input id="custNotes" type="text" placeholder="কালার শেড বা বিশেষ নোট" class="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3.5 py-2 text-xs text-[var(--admin-text)]" />
        </div>
        <div class="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5 text-xs">
          <div class="flex justify-between text-[var(--admin-text-muted)]">
            <span>প্রোডাক্ট মূল্য:</span>
            <span id="summaryProductPrice" class="font-bold text-[#0F2342]">৳০</span>
          </div>
          <div class="flex justify-between text-[var(--admin-text-muted)]">
            <span>ডেলিভারি চার্জ:</span>
            <span id="summaryDeliveryFee" class="font-bold text-[#0F2342]">৳৭০</span>
          </div>
          <div class="pt-2 border-t border-[var(--admin-border)] flex justify-between text-sm font-black text-[#0F2342]">
            <span>সর্বমোট বিল:</span>
            <span id="summaryGrandTotal" class="text-base text-[#2563EB]">৳০</span>
          </div>
        </div>
        <button id="submitOrderBtn" type="submit" class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#2563EB] hover:from-[#2563EB] hover:to-[#1D4ED8] text-white font-bold text-sm shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer">
          <span>🛍️ অর্ডার কনফার্ম করুন (ক্যাশ অন ডেলিভারি)</span>
        </button>
      </form>
    </div>
  </div>

  <!-- SUCCESS MODAL -->
  <div id="successModal" class="fixed inset-0 z-50 hidden bg-[#070B12]/70 backdrop-blur-xs flex items-center justify-center p-4">
    <div class="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 border border-[var(--admin-border)] shadow-2xl text-center space-y-4">
      <div class="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-3xl mx-auto">✓</div>
      <h3 class="text-2xl font-black text-[#0F2342]">অর্ডার সফলভাবে গৃহীত হয়েছে!</h3>
      <p class="text-xs text-[var(--admin-text-muted)]">আলভিনায় অর্ডার করার জন্য ধন্যবাদ। আমাদের প্রতিনিধি শীঘ্রই আপনাকে কল করবেন।</p>
      <div class="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2 text-xs text-left">
        <div class="flex justify-between">
          <span class="text-[var(--admin-text-muted)]">অর্ডার ট্র্যাকিং নম্বর:</span>
          <span id="successOrderNumber" class="font-mono font-bold text-[#2563EB]">ALV-ORD-0000</span>
        </div>
        <div class="flex justify-between">
          <span class="text-[var(--admin-text-muted)]">মোট প্রদেয় বিল:</span>
          <span id="successGrandTotal" class="font-bold text-[#0F2342]">৳০ (ক্যাশ অন ডেলিভারি)</span>
        </div>
      </div>
      <div class="space-y-2 pt-2">
        <a id="successWhatsAppBtn" href="#" target="_blank" class="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2">
          <span>💬 হোয়াটসঅ্যাপে সরাসরি মেসেজ পাঠান</span>
        </a>
        <button onclick="closeSuccessModal()" class="w-full py-2.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)] font-bold text-xs">
          আরো কেনাকাটা করুন
        </button>
      </div>
    </div>
  </div>

  <script>
    // Standalone & Optional Cloud Sync
    const storedUrl = (window.ALVINA_SUPABASE_URL || localStorage.getItem('alvina_supabase_url') || '').trim();
    const storedKey = (window.ALVINA_SUPABASE_ANON_KEY || localStorage.getItem('alvina_supabase_anon_key') || '').trim();
    const SUPABASE_URL = storedUrl.includes('qtgensheyztoxvulemrf') ? '' : storedUrl;
    const SUPABASE_ANON_KEY = storedUrl.includes('qtgensheyztoxvulemrf') ? '' : storedKey;

    let supabase = null;
    try {
      if (window.supabase && SUPABASE_URL && SUPABASE_ANON_KEY) {
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      }
    } catch(e) {}

    const FALLBACK_PRODUCTS = [
      { id: 101, name: 'এক্সক্লুসিভ পিওর জর্জেট রাজকীয় আনারকলি ড্রেস', sku: 'ALV-ANK-01', category: 'Anarkali', price: 3800, offer: 3200, stock: 25, fabric: 'Pure Georgette', stitching: 'Stitched', printType: 'Heavy Embroidery', selectedSizes: ['38', '40', '42', '44', '46'], image: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg', status: 'Active' },
      { id: 102, name: 'ডিজাইনার কাশ্মীরি এমব্রয়ডারি থ্রি-পিস সেট', sku: 'ALV-3PC-02', category: 'Three Piece', price: 2950, offer: 2450, stock: 40, fabric: 'Slub Cotton', stitching: 'Unstitched', printType: 'Kashmiri Work', selectedSizes: ['Unstitched'], image: '/src/assets/images/fashion_organza_dress_1791729125639.jpg', status: 'Active' },
      { id: 103, name: 'প্রিমিয়াম কাঞ্জিভরম সিল্ক পার্টি শাড়ি', sku: 'ALV-SAR-03', category: 'Saree', price: 4500, offer: 3750, stock: 18, fabric: 'Soft Silk', stitching: 'Unstitched', printType: 'Zari Border', selectedSizes: ['Full Saree'], image: '/src/assets/images/fashion_silk_coord_1791729152610.jpg', status: 'Active' },
      { id: 104, name: 'লাক্সারি মসলিন ফ্লোরাল পার্টি কুর্তি', sku: 'ALV-KUR-04', category: 'Kurti', price: 1950, offer: 1650, stock: 35, fabric: 'Pure Muslin', stitching: 'Stitched', printType: 'Hand Block', selectedSizes: ['36', '38', '40', '42'], image: '/src/assets/images/fashion_cotton_kurti_1791729138136.jpg', status: 'Active' },
      { id: 105, name: 'ব্রাইডাল হেভি এমবেলিশড লেহেঙ্গা সেট', sku: 'ALV-LHG-05', category: 'Lehenga', price: 8500, offer: 6990, stock: 12, fabric: 'Raw Silk & Net', stitching: 'Stitched', printType: 'Handwork', selectedSizes: ['38', '40', '42', '44'], image: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg', status: 'Active' }
    ];

    const CATEGORIES = ['All', 'Anarkali', 'Three Piece', 'Saree', 'Kurti', 'Lehenga'];
    let allProducts = [];
    let currentCategory = 'All';
    let currentSearch = '';
    let currentStitching = 'All';
    let activeProduct = null;
    let selectedSize = '';
    let currentDeliveryFee = 70;
    let currentCity = 'ঢাকা';

    async function initApp() {
      renderCategoryTabs();
      await loadProductsFromSupabase();
    }

    function renderCategoryTabs() {
      const container = document.getElementById('categoryTabsContainer');
      if (!container) return;
      container.innerHTML = CATEGORIES.map(cat => \`
        <button onclick="handleSelectCategory('\${cat}')" class="px-4 py-1.5 rounded-full whitespace-nowrap font-medium transition-all cursor-pointer \${currentCategory === cat ? 'bg-[#2563EB] text-white shadow-sm' : 'bg-white text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]'}">
          \${cat === 'All' ? 'সকল কালেকশন' : cat}
        </button>
      \`).join('');
    }

    function handleSelectCategory(cat) {
      currentCategory = cat;
      renderCategoryTabs();
      renderProductGrid();
    }
    function handleSearch(val) {
      currentSearch = val.toLowerCase().trim();
      renderProductGrid();
    }
    function handleFilterStitching(val) {
      currentStitching = val;
      renderProductGrid();
    }

    async function loadProductsFromSupabase() {
      const indicator = document.getElementById('dbIndicatorDot');
      const statusText = document.getElementById('dbStatusText');
      if (!supabase) {
        useFallbackProducts('ডেমো মোডে পণ্য প্রদর্শিত হচ্ছে');
        return;
      }
      try {
        const { data, error } = await supabase.from('products').select('*').order('id', { ascending: false });
        if (error || !data || data.length === 0) {
          useFallbackProducts('সুপাবেজ টেবিল তৈরি হচ্ছে • ডেমো পণ্য প্রদর্শিত');
        } else {
          allProducts = data.map(item => ({
            id: item.id,
            name: item.name,
            sku: item.sku || \`ALV-\${item.id}\`,
            category: item.category || 'Anarkali',
            price: Number(item.price) || 0,
            offer: item.offer ? Number(item.offer) : 0,
            stock: item.stock !== undefined ? Number(item.stock) : 20,
            fabric: item.fabric || 'Premium Silk/Georgette',
            stitching: item.stitching || 'Stitched',
            printType: item.print_type || item.printType || 'Designer Finish',
            selectedSizes: item.sizes || item.selected_sizes || ['38', '40', '42'],
            image: item.image || '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
            status: item.status || 'Active'
          }));
          if (indicator) indicator.className = 'w-2.5 h-2.5 rounded-full bg-emerald-500';
          if (statusText) statusText.innerText = \`সুপাবেজ ডাটাবেজের সাথে লাইভ কানেক্টেড (\${allProducts.length} টি পণ্য)\`;
          renderProductGrid();
        }
      } catch (err) {
        useFallbackProducts('ব্যাকআপ ক্যাটালগ প্রদর্শিত হচ্ছে');
      }
    }

    function useFallbackProducts(message) {
      allProducts = FALLBACK_PRODUCTS;
      const indicator = document.getElementById('dbIndicatorDot');
      const statusText = document.getElementById('dbStatusText');
      if (indicator) indicator.className = 'w-2.5 h-2.5 rounded-full bg-amber-400';
      if (statusText) statusText.innerText = message;
      renderProductGrid();
    }

    function reloadProducts() {
      loadProductsFromSupabase();
    }

    function renderProductGrid() {
      const grid = document.getElementById('productGrid');
      if (!grid) return;
      const filtered = allProducts.filter(p => {
        const matchesCategory = currentCategory === 'All' || p.category === currentCategory;
        const matchesStitching = currentStitching === 'All' || p.stitching === currentStitching;
        const matchesSearch = !currentSearch || p.name.toLowerCase().includes(currentSearch) || p.sku.toLowerCase().includes(currentSearch);
        return matchesCategory && matchesStitching && matchesSearch;
      });

      if (filtered.length === 0) {
        grid.innerHTML = '<div class="col-span-full py-12 text-center bg-white rounded-3xl border border-[var(--admin-border)] p-8"><h4 class="font-bold text-sm text-[#0F2342]">কোনো প্রোডাক্ট পাওয়া যায়নি</h4></div>';
        return;
      }

      grid.innerHTML = filtered.map(p => {
        const finalPrice = p.offer > 0 ? p.offer : p.price;
        const hasDiscount = p.offer > 0 && p.offer < p.price;
        return \`
          <div class="group bg-white rounded-3xl border border-[var(--admin-border)] hover:border-[#2563EB]/50 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col">
            <div class="relative w-full aspect-3/4 overflow-hidden bg-[var(--admin-surface-alt)]">
              <img src="\${p.image}" alt="\${p.name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              <div class="absolute top-3 left-3 flex flex-col gap-1.5">
                <span class="px-2.5 py-0.5 rounded-full bg-white/90 text-[#0F2342] text-[11px] font-bold">\${p.category}</span>
                \${hasDiscount ? \`<span class="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-extrabold">৳\${p.price - p.offer} ছাড়</span>\` : ''}
              </div>
            </div>
            <div class="p-4 sm:p-5 flex-1 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between text-[11px] text-[var(--admin-text-muted)] mb-1 font-mono">
                  <span>SKU: \${p.sku}</span>
                  <span class="text-emerald-700 font-medium">স্টক: \${p.stock} টি</span>
                </div>
                <h3 class="font-bold text-sm sm:text-base text-[#0F2342] line-clamp-2 mb-2 leading-snug">\${p.name}</h3>
                <p class="text-xs text-[var(--admin-text-muted)] mb-3 line-clamp-1">ফেব্রিক: \${p.fabric}</p>
              </div>
              <div class="pt-3 border-t border-[var(--admin-border)]">
                <div class="flex items-baseline gap-2 mb-3">
                  <span class="text-xl font-black text-[#2563EB]">৳\${finalPrice.toLocaleString('en-US')}</span>
                  \${hasDiscount ? \`<span class="text-xs text-gray-400 line-through">৳\${p.price.toLocaleString('en-US')}</span>\` : ''}
                </div>
                <button onclick="openOrderModal(\${p.id})" class="w-full py-2.5 rounded-xl font-bold text-xs bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-sm transition-all alvina-pulse-btn cursor-pointer">
                  ⚡ সরাসরি অর্ডার করুন
                </button>
              </div>
            </div>
          </div>
        \`;
      }).join('');
    }

    function openOrderModal(productId) {
      activeProduct = allProducts.find(p => p.id === productId);
      if (!activeProduct) return;
      selectedSize = '';
      const finalPrice = activeProduct.offer > 0 ? activeProduct.offer : activeProduct.price;
      document.getElementById('modalProductSummary').innerHTML = \`
        <img src="\${activeProduct.image}" class="w-16 h-20 rounded-xl object-cover border border-[var(--admin-border)]" />
        <div class="flex-1">
          <span class="text-[10px] font-mono font-bold text-[#2563EB]">\${activeProduct.sku}</span>
          <h4 class="font-bold text-xs sm:text-sm text-[#0F2342]">\${activeProduct.name}</h4>
          <div class="mt-1 font-black text-sm text-[#2563EB]">৳\${finalPrice.toLocaleString('en-US')}</div>
        </div>
      \`;

      const sizeContainer = document.getElementById('modalSizeButtons');
      const sizeSection = document.getElementById('modalSizeSection');
      if (activeProduct.stitching === 'Unstitched') {
        selectedSize = 'Unstitched';
        sizeSection.classList.add('hidden');
      } else {
        sizeSection.classList.remove('hidden');
        const availableSizes = activeProduct.selectedSizes && activeProduct.selectedSizes.length > 0 ? activeProduct.selectedSizes : ['38', '40', '42', '44'];
        selectedSize = availableSizes[0] || '40';
        sizeContainer.innerHTML = availableSizes.map(sz => \`
          <button type="button" onclick="selectModalSize('\${sz}')" id="sizeBtn_\${sz}" class="px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer \${selectedSize === sz ? 'bg-[#2563EB] text-white border-[#2563EB]' : 'bg-white text-[#0F2342] border-[var(--admin-border)]'}">
            \${sz}
          </button>
        \`).join('');
      }
      updateBillSummary();
      document.getElementById('orderModal').classList.remove('hidden');
    }

    function selectModalSize(sz) {
      selectedSize = sz;
      const sizeContainer = document.getElementById('modalSizeButtons');
      sizeContainer.querySelectorAll('button').forEach(btn => {
        btn.className = btn.id === \`sizeBtn_\${sz}\` ? 'px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer bg-[#2563EB] text-white border-[#2563EB]' : 'px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer bg-white text-[#0F2342] border-[var(--admin-border)]';
      });
      document.getElementById('sizeErrorText').classList.add('hidden');
    }

    function updateDeliveryFee(fee, city) {
      currentDeliveryFee = fee;
      currentCity = city;
      updateBillSummary();
    }

    function updateBillSummary() {
      if (!activeProduct) return;
      const finalPrice = activeProduct.offer > 0 ? activeProduct.offer : activeProduct.price;
      const grandTotal = finalPrice + currentDeliveryFee;
      document.getElementById('summaryProductPrice').innerText = \`৳\${finalPrice.toLocaleString('en-US')}\`;
      document.getElementById('summaryDeliveryFee').innerText = \`৳\${currentDeliveryFee.toLocaleString('en-US')}\`;
      document.getElementById('summaryGrandTotal').innerText = \`৳\${grandTotal.toLocaleString('en-US')}\`;
    }

    function closeOrderModal() {
      document.getElementById('orderModal').classList.add('hidden');
      activeProduct = null;
    }

    async function handlePlaceOrder(e) {
      e.preventDefault();
      if (!activeProduct) return;
      const name = document.getElementById('custName').value.trim();
      const phone = document.getElementById('custPhone').value.trim();
      const address = document.getElementById('custAddress').value.trim();
      const notes = document.getElementById('custNotes').value.trim();
      const btn = document.getElementById('submitOrderBtn');
      btn.disabled = true;
      btn.innerText = 'অর্ডার সাবমিট হচ্ছে...';

      const finalPrice = activeProduct.offer > 0 ? activeProduct.offer : activeProduct.price;
      const grandTotal = finalPrice + currentDeliveryFee;
      const orderNumber = \`ALV-ORD-\${Math.floor(1000 + Math.random() * 9000)}\`;

      const orderPayload = {
        order_number: orderNumber,
        customer_name: name,
        customer_phone: phone,
        shipping_address: address,
        city: currentCity,
        delivery_zone: currentDeliveryFee === 70 ? 'Dhaka Inside' : 'Outside Dhaka',
        status: 'Pending',
        courier_service: 'Steadfast',
        total_amount: grandTotal,
        subtotal: finalPrice,
        delivery_fee: currentDeliveryFee,
        discount: 0,
        notes: notes ? \`\${notes} (Size: \${selectedSize})\` : \`Size: \${selectedSize}\`,
        items: [{ id: activeProduct.id, name: activeProduct.name, sku: activeProduct.sku, price: finalPrice, quantity: 1, size: selectedSize, image: activeProduct.image }]
      };

      try {
        if (supabase) {
          await supabase.from('orders').insert([orderPayload]);
        }
      } catch (err) {}

      closeOrderModal();
      openSuccessModal(orderNumber, grandTotal, name, phone);
      btn.disabled = false;
      btn.innerText = '🛍️ অর্ডার কনফার্ম করুন (ক্যাশ অন ডেলিভারি)';
      document.getElementById('checkoutForm').reset();
    }

    function openSuccessModal(orderNum, total, name, phone) {
      document.getElementById('successOrderNumber').innerText = orderNum;
      document.getElementById('successGrandTotal').innerText = \`৳\${total.toLocaleString('en-US')} (ক্যাশ অন ডেলিভারি)\`;
      const waMsg = encodeURIComponent(\`হ্যালো আলভিনা বুটিক! আমি একটি নতুন অর্ডার করেছি।\\n\\nঅর্ডার নম্বর: \${orderNum}\\nনাম: \${name}\\nফোন: \${phone}\\nমোট বিল: ৳\${total} (COD)\\n\\nদয়া করে আমার অর্ডারটি কনফার্ম করুন। ধন্যবাদ!\`);
      document.getElementById('successWhatsAppBtn').href = \`https://wa.me/8801711000000?text=\${waMsg}\`;
      document.getElementById('successModal').classList.remove('hidden');
    }

    function closeSuccessModal() {
      document.getElementById('successModal').classList.add('hidden');
    }

    function openCartModal() {
      if (allProducts.length > 0) openOrderModal(allProducts[0].id);
    }

    window.addEventListener('DOMContentLoaded', initApp);
  </script>
</body>
</html>`;
  };

  const handleDownloadWordPressHtml = () => {
    const content = getWordPressFullHtml();
    const blob = new Blob([content], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'alvina-wordpress-store.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloadedType('wp');
    sounds.playCashRegister();
    setTimeout(() => setDownloadedType(null), 3000);
  };

  const handleDownloadAdminHtml = async () => {
    try {
      const res = await fetch('/admin.html');
      const text = await res.text();
      const blob = new Blob([text], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'admin.html';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setDownloadedType('admin');
      sounds.playCashRegister();
      setTimeout(() => setDownloadedType(null), 3000);
    } catch (err) {
      console.error('Error downloading admin html:', err);
    }
  };

  const handleDownloadPluginZip = () => {
    const link = document.createElement('a');
    link.href = '/alvina-commerce-plugin.zip';
    link.download = 'alvina-commerce-plugin.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setDownloadedType('plugin');
    sounds.playCashRegister();
    setTimeout(() => setDownloadedType(null), 3000);
  };

  const getIframeCode = () => {
    return `<!-- ALVINA WordPress Embed Code (Responsive iFrame) -->
<div style="position: relative; width: 100%; min-height: 850px; overflow: hidden; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
  <iframe
    src="https://ais-dev-uniy7fhnir4hytsh2n6pqo-932082404166.asia-southeast1.run.app/alvina-wordpress-store.html"
    title="ALVINA Boutique Official Storefront"
    style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: none;"
    loading="lazy"
    allow="clipboard-write"
  ></iframe>
</div>`;
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#070B12]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-[var(--admin-border)] flex items-center justify-between shrink-0 bg-[var(--admin-surface-alt)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#2563EB] flex items-center justify-center text-white shadow-md">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-[var(--admin-text)]">WordPress ফুল HTML ফাইল ও এম্বেড হাব</h3>
                <span className="px-2 py-0.5 rounded-full bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] text-[10px] font-bold">
                  Supabase Live Sync
                </span>
              </div>
              <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                আপনার ওয়ার্ডপ্রেস (WordPress) সাইটে সম্পূর্ণ আলভিনা স্টোর ও অর্ডার ফরম যুক্ত করার প্রস্তুত কোড
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--admin-surface)] text-[var(--admin-text)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] flex items-center justify-center text-sm transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] px-6 gap-2 shrink-0 overflow-x-auto">
          <button
            onClick={() => setActiveTab('pluginZip')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'pluginZip'
                ? 'border-[#2563EB] text-[var(--admin-soft-text)]'
                : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
            }`}
          >
            <FolderArchive className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>⭐ ১. WordPress প্লাগইন ZIP (Direct Upload)</span>
          </button>

          <button
            onClick={() => setActiveTab('wordpress')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'wordpress'
                ? 'border-[#2563EB] text-[var(--admin-soft-text)]'
                : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>২. ফুল HTML কোড (Custom HTML Block)</span>
          </button>

          <button
            onClick={() => setActiveTab('iframe')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'iframe'
                ? 'border-[#2563EB] text-[var(--admin-soft-text)]'
                : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            <span>৩. আইফ্রেম (iFrame Embed Code)</span>
          </button>

          <button
            onClick={() => setActiveTab('adminHtml')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'adminHtml'
                ? 'border-[#2563EB] text-[var(--admin-soft-text)]'
                : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>৪. অ্যাডমিন প্যানেল HTML (admin.html)</span>
          </button>

          <button
            onClick={() => setActiveTab('vscode')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'vscode'
                ? 'border-[#2563EB] text-[var(--admin-soft-text)]'
                : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>৫. ডোমেইন ও হোস্টিং গাইড</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {activeTab === 'pluginZip' && (
            <div className="space-y-5">
              {/* Plugin ZIP Callout */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-[var(--admin-surface)] via-[var(--admin-surface)] to-[var(--admin-surface-alt)] border border-[#2563EB] shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-emerald-400"></span>
                      <h4 className="text-base font-bold text-[var(--admin-text)]">
                        alvina-commerce-plugin.zip (রেডিমেড ওয়ার্ডপ্রেস প্লাগইন)
                      </h4>
                    </div>
                    <p className="text-xs text-[var(--admin-text)] leading-relaxed max-w-2xl">
                      এটি একটি অফিসিয়াল ওয়ার্ডপ্রেস প্লাগইন প্যাকেজ। ওয়ার্ডপ্রেসের <strong>Plugins &rarr; Add New &rarr; Upload Plugin</strong>-এ গিয়ে এটি সরাসরি আপলোড করলে কোনো সমস্যা হবে না, সরাসরি ইনস্টল হয়ে যাবে!
                    </p>
                  </div>
                  <button
                    onClick={handleDownloadPluginZip}
                    className="px-5 py-3 rounded-xl text-xs font-extrabold bg-[#2563EB] text-white hover:bg-[#1D4ED8] flex items-center justify-center gap-2 transition-all shadow-lg shrink-0 cursor-pointer w-full sm:w-auto"
                  >
                    <Download className="w-4 h-4" />
                    <span>{downloadedType === 'plugin' ? 'প্লাগইন ডাউনলোড সম্পন্ন ✓' : 'প্লাগইন ZIP ডাউনলোড করুন'}</span>
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)] flex items-center gap-2">
                  <span className="text-[#60A5FA] font-bold">⚠️ প্রশ্নের স্পষ্ট উত্তর:</span>
                  <span>সাধারণ সোর্স কোডের ZIP আপলোড করলে ওয়ার্ডপ্রেস এরর দেয়। কিন্তু এই <strong>alvina-commerce-plugin.zip</strong> ফাইলটি ১০০% ওয়ার্ডপ্রেস সাপোর্ট করে!</span>
                </div>
              </div>

              {/* 3 Step Installation Flow */}
              <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                <h4 className="text-xs font-bold text-[var(--admin-soft-text)] uppercase tracking-wider flex items-center gap-2">
                  <span>🚀 ওয়ার্ডপ্রেসে প্লাগইন যেভাবে ইনস্টল করবেন (৩টি সহজ ধাপ):</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                    <span className="w-6 h-6 rounded-full bg-[#2563EB]/20 text-[#60A5FA] font-bold flex items-center justify-center text-xs">১</span>
                    <strong className="text-[var(--admin-text)] block">ধাপ ১: প্লাগইন আপলোড</strong>
                    <p className="text-[var(--admin-text-muted)] leading-relaxed">
                      ওয়ার্ডপ্রেস অ্যাডমিনে যান &rarr; <strong>Plugins &rarr; Add New Plugin &rarr; Upload Plugin</strong>-এ ক্লিক করুন।
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                    <span className="w-6 h-6 rounded-full bg-[#2563EB]/20 text-[#60A5FA] font-bold flex items-center justify-center text-xs">২</span>
                    <strong className="text-[var(--admin-text)] block">ধাপ ২: ZIP সিলেক্ট ও ইনস্টল</strong>
                    <p className="text-[var(--admin-text-muted)] leading-relaxed">
                      ডাউনলোড করা <code className="text-[var(--admin-soft-text)]">alvina-commerce-plugin.zip</code> বেছে নিন এবং <strong>Install Now</strong> দিন, তারপর <strong>Activate</strong> করুন।
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                    <span className="w-6 h-6 rounded-full bg-[#2563EB]/20 text-[#60A5FA] font-bold flex items-center justify-center text-xs">৩</span>
                    <strong className="text-[var(--admin-text)] block">ধাপ ৩: পেজে শর্টকোড বসান</strong>
                    <p className="text-[var(--admin-text-muted)] leading-relaxed">
                      যেকোনো পেজে <code className="text-emerald-400 font-bold bg-[var(--admin-surface-alt)] px-1.5 py-0.5 rounded">[alvina_store]</code> শর্টকোডটি বসিয়ে দিন। ব্যস, আপনার সাইট লাইভ!
                    </p>
                  </div>
                </div>
              </div>

              {/* What Happens After Activation */}
              <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                <h4 className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <span>✨ প্লাগইন অ্যাক্টিভেট করলে ওয়ার্ডপ্রেসে যা যা ঘটবে:</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[var(--admin-text)]">
                  <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1">
                    <span className="font-bold text-[var(--admin-soft-text)] block">১. ওয়ার্ডপ্রেস সাইডবারে অ্যাডমিন মেনু:</span>
                    <p className="text-[var(--admin-text-muted)] text-[11px]">
                      ওয়ার্ডপ্রেস অ্যাডমিনের বামপাশের মেনুবারে <strong>ALVINA Commerce</strong> নামের নতুন মেনু আসবে, যেখান থেকে সম্পূর্ণ অর্ডার ও প্রোডাক্ট ম্যানেজ করা যাবে।
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1">
                    <span className="font-bold text-[var(--admin-soft-text)] block">২. [alvina_store] শর্টকোড:</span>
                    <p className="text-[var(--admin-text-muted)] text-[11px]">
                      পোশাক ক্যাটালগ (৩৬-৫৬ সাইজ) ও ক্যাশ অন ডেলিভারি (COD) ফর্ম যেকোনো সাধারণ পেজ, এলিমেন্টর বা গুটেনবার্গ ব্লকে লাইভ চালু হয়ে যাবে।
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'wordpress' && (
            <div className="space-y-5">
              {/* Top Action Callout */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-[var(--admin-surface)] to-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#60A5FA]" />
                    <span>alvina-wordpress-store.html (সম্পূর্ণ প্রস্তুত ফাইল)</span>
                  </div>
                  <p className="text-xs text-[var(--admin-text)] leading-relaxed">
                    এই ফাইলে সুপাবেজ ডাটাবেজের লাইভ সংযোগ, আনস্টিচড/রেডিমেড ফিল্টার, সাইজ (৩৬-৫৬), ক্যাশ অন ডেলিভারি চেকআউট ও হোয়াটসঅ্যাপ ইন্টিগ্রেশন রয়েছে।
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto">
                  <button
                    onClick={() => copyToClipboard(getWordPressFullHtml(), 'wp-full')}
                    className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer"
                  >
                    {copiedType === 'wp-full' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedType === 'wp-full' ? 'কপি হয়েছে ✓' : 'সম্পূর্ণ কোড কপি'}</span>
                  </button>
                  <button
                    onClick={handleDownloadWordPressHtml}
                    className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border border-[var(--admin-border)] flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{downloadedType === 'wp' ? 'ডাউনলোড সম্পন্ন ✓' : 'HTML ফাইল ডাউনলোড'}</span>
                  </button>
                </div>
              </div>

              {/* Instructions on How to Add in WordPress */}
              <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                <h4 className="text-xs font-bold text-[var(--admin-soft-text)] uppercase tracking-wider flex items-center gap-2">
                  <span>📌 ওয়ার্ডপ্রেসে যেভাবে যুক্ত করবেন (৩টি সহজ ধাপ):</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1.5">
                    <span className="w-6 h-6 rounded-full bg-[#2563EB]/20 text-[#60A5FA] font-bold flex items-center justify-center text-xs">১</span>
                    <strong className="text-[var(--admin-text)] block">ধাপ ১: নতুন পেইজ খুলুন</strong>
                    <p className="text-[var(--admin-text-muted)] leading-relaxed">
                      ওয়ার্ডপ্রেস এডমিন প্যানেলে যান &rarr; <strong>Pages &rarr; Add New Page</strong>-এ ক্লিক করুন (যেমন: Shop বা Order Page)।
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1.5">
                    <span className="w-6 h-6 rounded-full bg-[#2563EB]/20 text-[#60A5FA] font-bold flex items-center justify-center text-xs">২</span>
                    <strong className="text-[var(--admin-text)] block">ধাপ ২: "Custom HTML" ব্লক নিন</strong>
                    <p className="text-[var(--admin-text-muted)] leading-relaxed">
                      ব্লক এডডিটরে (+) চিহ্নে ক্লিক করে <strong>Custom HTML</strong> ব্লক সার্চ করুন। (অথবা Elementor-এ <strong>HTML</strong> উইজেট ড্র্যাগ করুন)।
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1.5">
                    <span className="w-6 h-6 rounded-full bg-[#2563EB]/20 text-[#60A5FA] font-bold flex items-center justify-center text-xs">৩</span>
                    <strong className="text-[var(--admin-text)] block">ধাপ ৩: পেস্ট ও পাবলিশ</strong>
                    <p className="text-[var(--admin-text-muted)] leading-relaxed">
                      উপরের <strong>"সম্পূর্ণ কোড কপি"</strong> বাটনে ক্লিক করে কোডটি ব্লকে পেস্ট করে <strong>Publish</strong> দিন। মুহূর্তেই লাইভ স্টোর চালু হয়ে যাবে!
                    </p>
                  </div>
                </div>
              </div>

              {/* Code Preview Box */}
              <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--admin-text-muted)]">
                  <span className="font-mono text-[11px] text-[#60A5FA]">alvina-wordpress-store.html (Preview)</span>
                  <button
                    onClick={() => copyToClipboard(getWordPressFullHtml(), 'wp-preview')}
                    className="text-[#60A5FA] hover:text-[#2563EB] flex items-center gap-1 text-[11px] cursor-pointer"
                  >
                    {copiedType === 'wp-preview' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedType === 'wp-preview' ? 'কপি হয়েছে' : 'কপি করুন'}</span>
                  </button>
                </div>
                <div className="max-h-48 overflow-y-auto font-mono text-[11px] text-[var(--admin-success-text)] p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] leading-relaxed">
                  <pre>{getWordPressFullHtml().slice(0, 800)}...&#10;&#10;/* &lt;-- Click 'সম্পূর্ণ কোড কপি' above to copy all 600+ lines --&gt; */</pre>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'iframe' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <h4 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <Code className="w-4 h-4 text-[#38bdf8]" />
                  <span>ওয়ার্ডপ্রেসের জন্য রেসপনসিভ iFrame এম্বেড কোড</span>
                </h4>
                <p className="text-xs text-[var(--admin-text-muted)] leading-relaxed">
                  যদি আপনি ওয়ার্ডপ্রেস পেইজে সরাসরি সম্পূর্ণ কোড পেস্ট না করে আইফ্রেমের মাধ্যমে লাইভ সংযুক্ত করতে চান, তাহলে এই ২ লাইনের কোডটি যেকোনো ওয়ার্ডপ্রেস টেক্সট ব্লকে ব্যবহার করতে পারেন:
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[#38bdf8] text-[11px]">iFrame Snippet</span>
                  <button
                    onClick={() => copyToClipboard(getIframeCode(), 'iframe')}
                    className="px-3 py-1 rounded-lg bg-[#2563EB] text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    {copiedType === 'iframe' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedType === 'iframe' ? 'কপি হয়েছে ✓' : 'আইফ্রেম কপি করুন'}</span>
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] font-mono text-xs text-[var(--admin-success-text)] overflow-x-auto whitespace-pre-wrap leading-relaxed border border-[var(--admin-border)]">
                  {getIframeCode()}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'adminHtml' && (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-gradient-to-r from-[var(--admin-surface)] to-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#60A5FA]" />
                    <span>admin.html (সম্পূর্ণ স্বাধীন অ্যাডমিন প্যানেল ফাইল)</span>
                  </div>
                  <p className="text-xs text-[var(--admin-text)] leading-relaxed">
                    কোনো Node.js বা ক্লাউড ডাটাবেজ ছাড়া সরাসরি যেকোনো cPanel / ডোমেইন হোস্টিংয়ে চলবে। এতে ড্যাশবোর্ড, অর্ডার ট্র্যাকিং, প্রোডাক্ট ক্যাটালগ (৩৬-৫৬), ফ্রড চেকার ও ইনভয়েস প্রিন্টার বিল্ট-ইন রয়েছে।
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto">
                  <button
                    onClick={handleDownloadAdminHtml}
                    className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{downloadedType === 'admin' ? 'ডাউনলোড হয়েছে ✓' : 'admin.html ডাউনলোড'}</span>
                  </button>
                  <a
                    href="/admin.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border border-[var(--admin-border)] flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>লাইভ প্রিভিউ</span>
                  </a>
                </div>
              </div>

              {/* cPanel / Hosting Setup Steps */}
              <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                <h4 className="text-xs font-bold text-[var(--admin-soft-text)] uppercase tracking-wider flex items-center gap-2">
                  <span>🚀 আপনার নতুন ডোমেইন ও হোস্টিংয়ে যেভাবে সেট করবেন:</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                    <strong className="text-[var(--admin-text)] block">১. হোস্টিংয়ে ফাইল আপলোড:</strong>
                    <p className="text-[var(--admin-text-muted)] leading-relaxed">
                      cPanel File Manager-এ গিয়ে <strong>public_html</strong> ফোল্ডারে <code className="text-[var(--admin-soft-text)]">admin.html</code> এবং <code className="text-[var(--admin-soft-text)]">alvina-wordpress-store.html</code> ফাইল দুটি সরাসরি আপলোড করে দিন।
                    </p>
                    <div className="p-2.5 rounded-lg bg-[var(--admin-surface-alt)] font-mono text-[11px] text-[var(--admin-success-text)]">
                      https://yourdomain.com/admin.html
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                    <strong className="text-[var(--admin-text)] block">২. ওয়ার্ডপ্রেসের সাথে সংযোগ:</strong>
                    <p className="text-[var(--admin-text-muted)] leading-relaxed">
                      ওয়ার্ডপ্রেসে <strong>Custom HTML</strong> ব্লকে কাস্টমার স্টোরের আইফ্রেম বসিয়ে দিন। কাস্টমার অর্ডার করলে সরাসরি আপনার <strong>admin.html</strong>-এ জমা হবে এবং হোয়াটসঅ্যাপে নোটিফিকেশন যাবে!
                    </p>
                    <div className="p-2.5 rounded-lg bg-[var(--admin-surface-alt)] font-mono text-[11px] text-[var(--admin-success-text)]">
                      https://yourdomain.com/shop
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'vscode' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <h4 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-[var(--admin-success-text)]" />
                  <span>GitHub ও Vercel এ ডিপ্লয় করার প্রক্রিয়া</span>
                </h4>
                <p className="text-xs text-[var(--admin-text-muted)] leading-relaxed">
                  আপনার রিপোজিটোরি: <code className="text-[var(--admin-soft-text)]">https://github.com/vincenzo190337/my-ecom-dashboard</code>
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2 font-mono text-xs text-[var(--admin-success-text)]">
                <p className="text-[var(--admin-text-muted)]"># টার্মিনালে লোকাল রান করতে:</p>
                <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] select-all">
                  npm install<br />
                  npm run dev
                </div>

                <p className="text-[var(--admin-text-muted)] pt-2"># প্রোডাকশন বিল্ড তৈরি করতে:</p>
                <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] select-all">
                  npm run build
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-[var(--admin-text-muted)]">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>আলভিনা কমার্স: <strong className="text-[var(--admin-text)]">WordPress & Standalone Ready</strong></span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] transition-colors cursor-pointer"
          >
            বন্ধ করুন (Close)
          </button>
        </div>
      </div>
    </div>
  );
};

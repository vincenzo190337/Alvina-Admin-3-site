import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Check,
  Download,
  ImagePlus,
  Loader2,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useAlvinaWebsite } from './AlvinaWebsiteContext';
import { AlvinaProduct, formatTaka, getLocalizedProduct, resolveProductDiscount } from './alvinaWebsiteData';
import { generateDressVirtualTryOn } from '../../services/api/backendSyncService';

interface VirtualTryOnModalProps {
  open: boolean;
  product: AlvinaProduct;
  selectedSize: string;
  selectedColor?: string;
  onClose: () => void;
  onAddDressToBag: () => void;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

export const VirtualTryOnModal: React.FC<VirtualTryOnModalProps> = ({
  open,
  product,
  selectedSize,
  selectedColor,
  onClose,
  onAddDressToBag,
}) => {
  const { language, isLoggedIn, showToast } = useAlvinaWebsite();
  const isBn = language === 'bn';
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploadedPhoto, setUploadedPhoto] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [consentProcessing, setConsentProcessing] = useState(false);
  const [saveToAccount, setSaveToAccount] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultPhoto, setResultPhoto] = useState<string>('');
  const [disclaimer, setDisclaimer] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !generating) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, generating, onClose]);

  useEffect(() => {
    setErrorMsg(null);
    setResultPhoto('');
    setSavedNotice(null);
  }, [product.id]);

  if (!open || product.department !== 'dress' || typeof document === 'undefined') {
    return null;
  }

  const loc = getLocalizedProduct(product, language);
  const discount = resolveProductDiscount(product);
  const numericProductId = Number(product.erpId ?? String(product.id).replace(/\D/g, ''));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setErrorMsg(null);
    if (!file) return;

    if (!ALLOWED_MIME.has(file.type.toLowerCase())) {
      setErrorMsg(
        isBn
          ? 'অনুগ্রহ করে একটি বৈধ JPG, PNG অথবা WebP ছবি আপলোড করুন।'
          : 'Please upload a valid JPG, PNG, or WebP portrait photo.',
      );
      return;
    }
    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      setErrorMsg(isBn ? 'ছবির আকার ৫ MB-এর নিচে হতে হবে।' : 'Portrait file size must be under 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl.startsWith('data:image/')) {
        setErrorMsg(isBn ? 'ছবি পড়া যায়নি।' : 'Could not read image data.');
        return;
      }
      setUploadedPhoto(dataUrl);
      setFileName(file.name);
      setResultPhoto('');
      setSavedNotice(null);
    };
    reader.onerror = () => {
      setErrorMsg(isBn ? 'ছবি লোড করতে সমস্যা হয়েছে।' : 'Failed to load portrait photo.');
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    setErrorMsg(null);
    setSavedNotice(null);
    if (!uploadedPhoto) {
      setErrorMsg(isBn ? 'প্রথমে আপনার একটি স্পষ্ট ছবি আপলোড করুন।' : 'Please upload a portrait photo first.');
      return;
    }
    if (!consentProcessing) {
      setErrorMsg(
        isBn
          ? 'ভার্চুয়াল ট্রাই-অন চালানোর আগে ছবির সম্মতি চেকবক্সটি নির্বাচন করুন।'
          : 'Please accept AI photo processing consent to generate your try-on preview.',
      );
      return;
    }
    if (!Number.isFinite(numericProductId) || numericProductId <= 0) {
      setErrorMsg(isBn ? 'এই ড্রেস আইডি যাচাই করা যায়নি।' : 'Dress catalog ID could not be resolved.');
      return;
    }

    setGenerating(true);
    const res = await generateDressVirtualTryOn({
      productId: numericProductId,
      imageBase64: uploadedPhoto,
      consentProcessing: true,
      saveToAccount: isLoggedIn && saveToAccount,
      saveConsentConfirmed: isLoggedIn && saveToAccount,
    });
    setGenerating(false);

    if (!res.ok || !res.resultImageDataUrl) {
      setErrorMsg(
        res.error ||
          (isBn
            ? 'এই ছবিতে প্রিভিউ তৈরি করা যায়নি। আরও স্পষ্ট সামনে থেকে তোলা ছবি দিয়ে চেষ্টা করুন।'
            : 'Could not generate preview from this photo. Please try a clear, well-lit portrait.'),
      );
      return;
    }

    setResultPhoto(res.resultImageDataUrl);
    setDisclaimer(
      res.disclaimer ||
        (isBn
          ? 'এআই প্রিভিউ শুধুমাত্র স্টাইল ধারণার জন্য। প্রকৃত ফিট আপনার নির্বাচিত সাইজের ওপর নির্ভর করবে।'
          : 'AI preview is for visual style reference only. Actual drape and fit depend on your chosen size and measurements.'),
    );
    if (res.savedPhotoId) {
      setSavedNotice(
        isBn
          ? 'আপনার অ্যাকাউন্টের "Saved Try-On" গ্যালারিতে ছবিটি সংরক্ষণ করা হয়েছে।'
          : 'Saved privately to your account under Saved Try-On.',
      );
      showToast(isBn ? 'ট্রাই-অন ছবি সংরক্ষিত হয়েছে!' : 'Try-on preview saved to your account!');
    }
  };

  const handleDownload = () => {
    if (!resultPhoto) return;
    const link = document.createElement('a');
    link.href = resultPhoto;
    link.download = `alvina-tryon-${product.sku || numericProductId}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-0 sm:p-4"
      onClick={() => !generating && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="alvina-tryon-heading"
        onClick={(e) => e.stopPropagation()}
        className="w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-4xl bg-[#FAF8F4] dark:bg-[#161514] text-[#171717] dark:text-[#F5F2EA] sm:rounded-2xl border border-[#E6E1D8] dark:border-[#2C2926] flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#E6E1D8] dark:border-[#2C2926] flex items-center justify-between bg-white dark:bg-[#1A1918]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#C86D7E]/15 text-[#C86D7E] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 id="alvina-tryon-heading" className="text-sm sm:text-base font-bold truncate">
                {isBn ? 'ভার্চুয়াল ট্রাই-অন স্টুডিও (ড্রেস)' : 'Virtual Try-On Studio — Dress Preview'}
              </h3>
              <p className="text-[11px] opacity-65 truncate">
                {loc.name} · {formatTaka(discount.finalPrice, language)}
                {selectedSize ? ` · ${isBn ? 'সাইজ' : 'Size'}: ${selectedSize}` : ''}
                {selectedColor ? ` · ${selectedColor}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={generating}
            onClick={onClose}
            aria-label="Close try-on"
            className="p-2 rounded-full hover:bg-[#F5F2EA] dark:hover:bg-[#262421] disabled:opacity-40 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Workspace */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Dress Summary Strip */}
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#1E1D1B] border border-[#E6E1D8] dark:border-[#2C2926] flex items-center gap-3.5">
            <img
              src={product.images[0]}
              alt={loc.name}
              className="w-14 h-18 rounded-xl object-cover object-top shrink-0 border border-[#E6E1D8] dark:border-[#2C2926]"
            />
            <div className="min-w-0 flex-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#C86D7E]">
                {loc.categoryLabel} · {product.sku}
              </span>
              <p className="font-semibold text-sm truncate mt-0.5">{loc.name}</p>
              <p className="text-xs opacity-70 mt-0.5">
                {loc.fabric ? `${isBn ? 'কাপড়:' : 'Fabric:'} ${loc.fabric}` : ''}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Upload & Privacy Controls */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-4 rounded-2xl bg-white dark:bg-[#1E1D1B] border border-[#E6E1D8] dark:border-[#2C2926] space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">
                    {isBn ? '১. আপনার ছবি আপলোড করুন' : '1. Upload Your Portrait Photo'}
                  </p>
                  {fileName && <span className="text-[10px] opacity-60 truncate max-w-[130px]">{fileName}</span>}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {!uploadedPhoto ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-8 px-4 rounded-xl border-2 border-dashed border-[#C86D7E]/45 hover:border-[#C86D7E] bg-[#FAF8F4] dark:bg-[#141413] flex flex-col items-center justify-center text-center gap-2 transition-colors cursor-pointer"
                  >
                    <Upload className="w-6 h-6 text-[#C86D7E]" />
                    <span className="text-xs font-semibold">
                      {isBn ? 'স্পষ্ট পোর্ট্রেট ছবি বাছাই করুন' : 'Choose Portrait Photo'}
                    </span>
                    <span className="text-[11px] opacity-60">
                      JPG, PNG or WebP · Max 5 MB
                    </span>
                  </button>
                ) : (
                  <div className="space-y-2.5">
                    <div className="relative aspect-[3/4] max-h-64 mx-auto rounded-xl overflow-hidden border border-[#E6E1D8] dark:border-[#2C2926] bg-[#F5F2EA] dark:bg-[#141413]">
                      <img src={uploadedPhoto} alt="Uploaded portrait" className="w-full h-full object-cover object-top" />
                    </div>
                    <button
                      type="button"
                      disabled={generating}
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-2 px-3 rounded-xl border border-[#E6E1D8] dark:border-[#2C2926] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:border-[#C86D7E] cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      {isBn ? 'অন্য ছবি বাছাই করুন' : 'Change Portrait Photo'}
                    </button>
                  </div>
                )}

                <p className="text-[11px] opacity-70 leading-relaxed">
                  {isBn
                    ? 'ভালো ফলাফলের জন্য উজ্জ্বল আলোতে সামনে থেকে তোলা পূর্ণ বা কোমর-পর্যন্ত ছবি ব্যবহার করুন।'
                    : 'Best results: front-facing, well-lit portrait with uncluttered background.'}
                </p>
              </div>

              {/* Mandatory Consent & Save Preference */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#1E1D1B] border border-[#E6E1D8] dark:border-[#2C2926] space-y-3 text-xs">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentProcessing}
                    onChange={(e) => setConsentProcessing(e.target.checked)}
                    className="mt-0.5 accent-[#C86D7E]"
                  />
                  <span className="leading-relaxed">
                    {isBn
                      ? 'আমি এই ড্রেসটি ভার্চুয়ালি দেখার জন্য আমার ছবি এআই প্রসেসিং করতে সম্মতি দিচ্ছি। সংরক্ষণ না করলে অস্থায়ী প্রিভিউ স্বয়ংক্রিয়ভাবে মুছে যাবে।'
                      : 'I consent to AI processing of my uploaded portrait strictly to preview this dress. Unsaved previews expire automatically.'}
                  </span>
                </label>

                {isLoggedIn ? (
                  <label className="flex items-start gap-2.5 pt-2 border-t border-[#E6E1D8]/80 dark:border-[#2C2926] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveToAccount}
                      onChange={(e) => setSaveToAccount(e.target.checked)}
                      className="mt-0.5 accent-[#C86D7E]"
                    />
                    <span className="leading-relaxed opacity-85">
                      {isBn
                        ? 'তৈরি হওয়া ট্রাই-অন ছবি আমার প্রাইভেট অ্যাকাউন্টে সংরক্ষণ করুন (যে কোনো সময় মুছতে পারবেন)।'
                        : 'Save generated look privately to my ALVINA account (view & delete anytime).'}
                    </span>
                  </label>
                ) : (
                  <p className="text-[11px] opacity-65 pt-2 border-t border-[#E6E1D8]/80 dark:border-[#2C2926] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#C86D7E] shrink-0" />
                    <span>
                      {isBn
                        ? 'অ্যাকাউন্টে ছবি সেভ করতে চাইলে মেম্বার পোর্টালে সাইন ইন করুন।'
                        : 'Sign in to your account if you want to save generated looks privately.'}
                    </span>
                  </p>
                )}

                {errorMsg && (
                  <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 flex items-start gap-2 text-[11px]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={generating || !uploadedPhoto || !consentProcessing}
                  onClick={handleGenerate}
                  className="w-full py-3 px-4 rounded-xl bg-[#C86D7E] hover:bg-[#B2586A] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {generating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isBn ? 'এআই ট্রাই-অন তৈরি হচ্ছে...' : 'Generating Dress Preview...'}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>{isBn ? 'ভার্চুয়াল ট্রাই-অন দেখুন' : 'Generate Virtual Try-On'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Before & After Comparison Result */}
            <div className="lg:col-span-7 p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#1E1D1B] border border-[#E6E1D8] dark:border-[#2C2926] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold">
                  {isBn ? '২. আগে ও পরে তুলনা' : '2. Before & After Comparison'}
                </p>
                {resultPhoto && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="px-3 py-1.5 rounded-lg border border-[#E6E1D8] dark:border-[#2C2926] text-[11px] font-semibold inline-flex items-center gap-1 hover:border-[#C86D7E] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {isBn ? 'ডাউনলোড' : 'Download'}
                    </button>
                    <button
                      type="button"
                      disabled={generating}
                      onClick={handleGenerate}
                      className="px-3 py-1.5 rounded-lg border border-[#E6E1D8] dark:border-[#2C2926] text-[11px] font-semibold inline-flex items-center gap-1 hover:border-[#C86D7E] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      {isBn ? 'পুনরায় দেখুন' : 'Regenerate'}
                    </button>
                  </div>
                )}
              </div>

              {!resultPhoto ? (
                <div className="min-h-[320px] rounded-xl bg-[#FAF8F4] dark:bg-[#141413] border border-dashed border-[#E6E1D8] dark:border-[#2C2926] flex flex-col items-center justify-center text-center p-6 space-y-3">
                  {generating ? (
                    <>
                      <Loader2 className="w-8 h-8 text-[#C86D7E] animate-spin" />
                      <p className="text-sm font-semibold">
                        {isBn ? 'আপনার ছবিতে ড্রেসটি স্টাইল করা হচ্ছে...' : 'Draping the dress onto your portrait...'}
                      </p>
                      <p className="text-xs opacity-65 max-w-sm">
                        {isBn
                          ? 'এতে ১০–২০ সেকেন্ড সময় লাগতে পারে। অনুগ্রহ করে অপেক্ষা করুন।'
                          : 'This usually takes 10–20 seconds while preserving lighting and natural drape.'}
                      </p>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-8 h-8 text-[#C86D7E]/70" />
                      <p className="text-sm font-semibold">
                        {isBn ? 'আপনার ট্রাই-অন প্রিভিউ এখানে দেখা যাবে' : 'Your Before & After Comparison Appears Here'}
                      </p>
                      <p className="text-xs opacity-65 max-w-sm">
                        {isBn
                          ? 'বাম দিক থেকে আপনার ছবি আপলোড করে সম্মতি দিন এবং জেনারেট বাটনে ক্লিক করুন।'
                          : 'Upload a portrait on the left, confirm consent, and tap Generate Virtual Try-On.'}
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider opacity-65">
                        {isBn ? 'আগে (মূল ছবি)' : 'Before (Original)'}
                      </span>
                      <div className="aspect-[3/4] rounded-xl overflow-hidden border border-[#E6E1D8] dark:border-[#2C2926] bg-[#F5F2EA] dark:bg-[#141413]">
                        <img src={uploadedPhoto} alt="Original portrait" className="w-full h-full object-cover object-top" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#C86D7E]">
                        {isBn ? 'পরে (ALVINA ড্রেস)' : 'After (With ALVINA Dress)'}
                      </span>
                      <div className="aspect-[3/4] rounded-xl overflow-hidden border-2 border-[#C86D7E] bg-[#F5F2EA] dark:bg-[#141413]">
                        <img src={resultPhoto} alt={`${loc.name} try-on result`} className="w-full h-full object-cover object-top" />
                      </div>
                    </div>
                  </div>

                  {savedNotice && (
                    <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" />
                      <span>{savedNotice}</span>
                    </div>
                  )}

                  {disclaimer && (
                    <p className="text-[11px] opacity-70 leading-relaxed bg-[#FAF8F4] dark:bg-[#141413] p-3 rounded-xl border border-[#E6E1D8] dark:border-[#2C2926]">
                      {disclaimer}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      onAddDressToBag();
                      onClose();
                    }}
                    className="w-full py-3 rounded-xl bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{isBn ? `পছন্দ হয়েছে — ব্যাগে যোগ করুন (${selectedSize})` : `Love This Look — Add to Bag (${selectedSize})`}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};

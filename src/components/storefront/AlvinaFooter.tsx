import React, { useState } from 'react';
import { Globe, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { ALVINA_BRAND_LOGO } from '../../constants/brand';
import { useAlvinaWebsite } from './AlvinaWebsiteContext';
import { buildWhatsappLink, InfoSectionKey } from './alvinaWebsiteData';

export const AlvinaFooter: React.FC<{ onOpenInfo: (section: InfoSectionKey) => void }> = ({ onOpenInfo }) => {
  const { language, subscribeNewsletter, cmsState } = useAlvinaWebsite();
  const isBn = language === 'bn';
  const [contact, setContact] = useState('');
  const [consent, setConsent] = useState(true);
  const [subscribed, setSubscribed] = useState(false);

  const footerCfg = cmsState?.footer;
  const brandTitle = footerCfg?.businessName || 'ALVINA';
  const aboutText = isBn
    ? footerCfg?.aboutShort || 'বাংলাদেশের নারীদের জন্য আরামদায়ক ফ্যাশন, বিশুদ্ধ স্কিনকেয়ার ও প্রাইভেট বিউটি পার্লার স্টুডিও।'
    : footerCfg?.aboutShort || 'Contemporary women’s fashion, authentic skincare & in-parlour beauty artistry in Bangladesh.';
  const whatsappHref =
    footerCfg?.whatsappUrl && footerCfg.whatsappUrl.startsWith('http')
      ? footerCfg.whatsappUrl
      : buildWhatsappLink(isBn ? 'হ্যালো ALVINA সাপোর্ট' : 'Hello ALVINA Support', footerCfg?.whatsappNumber);

  const socialLinks = [
    footerCfg?.facebookUrl ? { label: 'Facebook', href: footerCfg.facebookUrl } : null,
    footerCfg?.instagramUrl ? { label: 'Instagram', href: footerCfg.instagramUrl } : null,
    footerCfg?.youtubeUrl ? { label: 'YouTube', href: footerCfg.youtubeUrl } : null,
    footerCfg?.tiktokUrl ? { label: 'TikTok', href: footerCfg.tiktokUrl } : null,
  ].filter(Boolean) as Array<{ label: string; href: string }>;

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contact.trim() || !consent) return;
    await subscribeNewsletter(contact.trim());
    setSubscribed(true);
    setContact('');
  };

  return (
    <footer className="bg-[#EFEAE0] dark:bg-[#161514] border-t border-[#E6E1D8] dark:border-[#2C2926] pt-12 pb-24 md:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2.5">
            <img
              src={ALVINA_BRAND_LOGO}
              alt={brandTitle}
              className="w-8 h-8 rounded-full object-contain bg-white border border-[#E6E1D8] p-0.5 shrink-0"
            />
            <span className="font-display text-2xl font-bold tracking-[0.08em]">ALVINA</span>
          </div>
          <p className="mt-2.5 text-xs opacity-75 leading-relaxed">{aboutText}</p>
          <div className="mt-3 space-y-1 text-[11px] opacity-80">
            {footerCfg?.phone && (
              <p className="flex items-center gap-1.5 tabular-nums">
                <Phone className="w-3.5 h-3.5 text-[#C86D7E] shrink-0" />
                <span>{footerCfg.phone}</span>
              </p>
            )}
            {footerCfg?.email && (
              <p className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#C86D7E] shrink-0" />
                <span>{footerCfg.email}</span>
              </p>
            )}
            {footerCfg?.address && (
              <p className="flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#C86D7E] shrink-0 mt-0.5" />
                <span>{footerCfg.address}</span>
              </p>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#25D366] text-white text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
            {socialLinks.map((soc) => (
              <a
                key={soc.label}
                href={soc.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D1C6] dark:border-[#322F2B] bg-white/70 dark:bg-[#1E1D1B] text-[11px] font-medium hover:border-[#C86D7E] transition-colors"
              >
                <Globe className="w-3 h-3 text-[#C86D7E]" />
                {soc.label}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider mb-3">
            {isBn ? 'ক্রেতা সেবা' : 'Customer Care'}
          </h4>
          <ul className="space-y-2 text-xs opacity-85">
            <li>
              <button type="button" onClick={() => onOpenInfo('delivery')} className="hover:underline cursor-pointer">
                {isBn ? 'ডেলিভারি তথ্য' : 'Delivery Info'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenInfo('return')} className="hover:underline cursor-pointer">
                {isBn ? 'রিটার্ন ও এক্সচেঞ্জ নীতি' : 'Returns & Exchange'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenInfo('payment')} className="hover:underline cursor-pointer">
                {isBn ? 'পেমেন্ট ও ব্যাংক ট্রান্সফার' : 'Payment & Bank Transfer'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenInfo('faq')} className="hover:underline cursor-pointer">
                {isBn ? 'প্রশ্নোত্তর (FAQ)' : 'Help & FAQ'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenInfo('contact')} className="hover:underline cursor-pointer">
                {isBn ? 'যোগাযোগ ও সাপোর্ট' : 'Contact Support'}
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider mb-3">
            {isBn ? 'ALVINA ও নীতিমালা' : 'Company & Policy'}
          </h4>
          <ul className="space-y-2 text-xs opacity-85">
            <li>
              <button type="button" onClick={() => onOpenInfo('about')} className="hover:underline cursor-pointer">
                {isBn ? 'ALVINA সম্পর্কে' : 'About ALVINA'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenInfo('privacy')} className="hover:underline cursor-pointer">
                {isBn ? 'প্রাইভেসি নীতি' : 'Privacy Policy'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenInfo('terms')} className="hover:underline cursor-pointer">
                {isBn ? 'ব্যবহারের শর্তাবলী' : 'Terms & Conditions'}
              </button>
            </li>
          </ul>

          {footerCfg?.paymentIcons && (
            <div className="mt-5">
              <p className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1.5">
                {isBn ? 'গ্রহণযোগ্য পেমেন্ট' : 'Accepted Payments'}
              </p>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                {footerCfg.paymentIcons.cod && (
                  <span className="px-2 py-0.5 rounded bg-white/80 dark:bg-[#22201E] border border-[#E6E1D8] dark:border-[#2C2926]">
                    COD
                  </span>
                )}
                {footerCfg.paymentIcons.bkash && (
                  <span className="px-2 py-0.5 rounded bg-white/80 dark:bg-[#22201E] border border-[#E6E1D8] dark:border-[#2C2926]">
                    bKash
                  </span>
                )}
                {footerCfg.paymentIcons.nagad && (
                  <span className="px-2 py-0.5 rounded bg-white/80 dark:bg-[#22201E] border border-[#E6E1D8] dark:border-[#2C2926]">
                    Nagad
                  </span>
                )}
                {footerCfg.paymentIcons.rocket && (
                  <span className="px-2 py-0.5 rounded bg-white/80 dark:bg-[#22201E] border border-[#E6E1D8] dark:border-[#2C2926]">
                    Rocket
                  </span>
                )}
                {footerCfg.paymentIcons.bank && (
                  <span className="px-2 py-0.5 rounded bg-white/80 dark:bg-[#22201E] border border-[#E6E1D8] dark:border-[#2C2926]">
                    Bank Transfer
                  </span>
                )}
                {footerCfg.paymentIcons.card && (
                  <span className="px-2 py-0.5 rounded bg-white/80 dark:bg-[#22201E] border border-[#E6E1D8] dark:border-[#2C2926]">
                    Cards
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {footerCfg?.showNewsletter !== false && (
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider mb-3">
              {isBn ? 'অফার আপডেট পান' : 'Stay Updated'}
            </h4>
            {footerCfg?.newsletterHeading && !isBn && (
              <p className="text-[11px] opacity-70 mb-2.5 leading-snug">{footerCfg.newsletterHeading}</p>
            )}
            {subscribed ? (
              <p className="text-xs text-emerald-600 font-semibold">
                {isBn
                  ? 'ধন্যবাদ! নতুন কালেকশনের খবর সবার আগে পাবেন।'
                  : 'Thanks! You will receive new drop & offer updates.'}
              </p>
            ) : (
              <form onSubmit={handleSubscribe} className="space-y-2">
                <input
                  type="text"
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder={isBn ? 'ইমেইল বা মোবাইল নম্বর' : 'Email or Mobile Number'}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#1C1B1A]"
                />
                <label className="flex items-center gap-2 text-[11px] opacity-75">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="accent-[#C86D7E]"
                  />
                  {isBn ? 'নতুন অফার আপডেট পেতে সম্মত' : 'Notify me of new arrivals & offers'}
                </label>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-xs font-semibold cursor-pointer"
                >
                  {isBn ? 'সাবস্ক্রাইব' : 'Subscribe'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 pt-5 border-t border-[#E8E6E3] dark:border-[#2E2C29] flex flex-wrap items-center justify-between gap-2 text-[11px] opacity-75">
        <span>
          {isBn
            ? '© ২০২৬ ALVINA · সর্বস্বত্ব সংরক্ষিত'
            : footerCfg?.copyrightText || '© 2026 ALVINA · All rights reserved'}
        </span>
        <span>{isBn ? 'ড্রেস · স্কিনকেয়ার · বিউটি পার্লার · বাংলাদেশ' : 'Dress · Skincare · Beauty Parlour · Bangladesh'}</span>
      </div>
    </footer>
  );
};

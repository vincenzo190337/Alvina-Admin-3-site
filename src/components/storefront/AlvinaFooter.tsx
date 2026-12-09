import React, { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { ALVINA_BRAND_LOGO } from '../../constants/brand';
import { useAlvinaWebsite } from './AlvinaWebsiteContext';
import { MessengerSvgIcon } from './AlvinaWebsiteHeader';
import { buildWhatsappLink, InfoSectionKey, STORE_PAYMENT_CONFIG } from './alvinaWebsiteData';

export const AlvinaFooter: React.FC<{ onOpenInfo: (section: InfoSectionKey) => void }> = ({ onOpenInfo }) => {
  const { language, subscribeNewsletter } = useAlvinaWebsite();
  const isBn = language === 'bn';
  const [contact, setContact] = useState('');
  const [consent, setConsent] = useState(true);
  const [subscribed, setSubscribed] = useState(false);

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
              alt="ALVINA"
              className="w-8 h-8 rounded-full object-contain bg-white border border-[#E6E1D8] p-0.5 shrink-0"
            />
            <span className="font-display text-2xl font-bold tracking-[0.08em]">ALVINA</span>
          </div>
          <p className="mt-2.5 text-xs opacity-75 leading-relaxed">
            {isBn
              ? 'বাংলাদেশের নারীদের জন্য আরামদায়ক ফ্যাশন ও বিশুদ্ধ স্কিনকেয়ারের একীভূত অনলাইন স্টোর।'
              : 'Contemporary women’s fashion & dermatologist-tested everyday skincare in Bangladesh.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={buildWhatsappLink(isBn ? 'হ্যালো ALVINA সাপোর্ট' : 'Hello ALVINA Support')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#25D366] text-white text-xs font-semibold"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
            <a
              href={STORE_PAYMENT_CONFIG.messengerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0084FF] text-white text-xs font-semibold"
            >
              <MessengerSvgIcon className="w-3.5 h-3.5 text-white" />
              Messenger
            </a>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider mb-3">
            {isBn ? 'ক্রেতা সেবা' : 'Customer Care'}
          </h4>
          <ul className="space-y-2 text-xs opacity-85">
            <li>
              <button type="button" onClick={() => onOpenInfo('delivery')} className="hover:underline">
                {isBn ? 'ডেলিভারি তথ্য' : 'Delivery Info'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenInfo('return')} className="hover:underline">
                {isBn ? 'রিটার্ন ও এক্সচেঞ্জ নীতি' : 'Returns & Exchange'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenInfo('payment')} className="hover:underline">
                {isBn ? 'পেমেন্ট ও ব্যাংক ট্রান্সফার' : 'Payment & Bank Transfer'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenInfo('faq')} className="hover:underline">
                {isBn ? 'প্রশ্নোত্তর (FAQ)' : 'Help & FAQ'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenInfo('contact')} className="hover:underline">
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
              <button type="button" onClick={() => onOpenInfo('about')} className="hover:underline">
                {isBn ? 'ALVINA সম্পর্কে' : 'About ALVINA'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenInfo('privacy')} className="hover:underline">
                {isBn ? 'প্রাইভেসি নীতি' : 'Privacy Policy'}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenInfo('terms')} className="hover:underline">
                {isBn ? 'ব্যবহারের শর্তাবলী' : 'Terms & Conditions'}
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider mb-3">
            {isBn ? 'অফার আপডেট পান' : 'Stay Updated'}
          </h4>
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
                  className="accent-[#F43F70]"
                />
                {isBn ? 'নতুন অফার আপডেট পেতে সম্মত' : 'Notify me of new arrivals & offers'}
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-xs font-semibold"
              >
                {isBn ? 'সাবস্ক্রাইব' : 'Subscribe'}
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 pt-5 border-t border-[#E8E6E3] dark:border-[#2E2C29] flex flex-wrap items-center justify-between gap-2 text-[11px] opacity-75">
        <span>{isBn ? '© ২০২৬ ALVINA · সর্বস্বত্ব সংরক্ষিত' : '© 2026 ALVINA · All rights reserved'}</span>
        <span>{isBn ? 'ড্রেস · স্কিনকেয়ার · বিউটি পার্লার · বাংলাদেশ' : 'Dress · Skincare · Beauty Parlour · Bangladesh'}</span>
      </div>
    </footer>
  );
};

import React, { useEffect } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { useAlvinaWebsite } from './AlvinaWebsiteContext';
import { MessengerSvgIcon } from './AlvinaWebsiteHeader';
import { buildWhatsappLink, InfoSectionKey, STORE_PAYMENT_CONFIG } from './alvinaWebsiteData';

const INFO_CONTENT: Record<InfoSectionKey, { en: { title: string; body: string[] }; bn: { title: string; body: string[] } }> = {
  about: {
    en: {
      title: 'About ALVINA',
      body: [
        'ALVINA brings together contemporary women’s dresses and authentic daily skincare curated for Bangladesh weather and lifestyle.',
        'Every garment focuses on breathable muslin, cotton, linen, and khadi craftsmanship, paired with dermatologist-tested botanical skincare formulas.',
      ],
    },
    bn: {
      title: 'ALVINA সম্পর্কে',
      body: [
        'ALVINA বাংলাদেশের আবহাওয়া ও লাইফস্টাইলের উপযোগী সমসাময়িক ড্রেস এবং বিশুদ্ধ দৈনিক স্কিনকেয়ারের একটি একীভূত প্ল্যাটফর্ম।',
        'প্রতিটি পোশাকে ব্যবহৃত হয় আরামদায়ক মসলিন, কটন, লিনেন ও খাদি; এবং স্কিনকেয়ারে থাকে ডার্মাটোলজিক্যালি টেস্টেড বোটানিক্যাল ফর্মুলা।',
      ],
    },
  },
  contact: {
    en: {
      title: 'Contact & Customer Support',
      body: [
        `WhatsApp Support: ${STORE_PAYMENT_CONFIG.whatsappNumber}`,
        `Email: ${STORE_PAYMENT_CONFIG.supportEmail}`,
        'Support Hours: Daily 10:00 AM – 10:00 PM BST. Reach out via WhatsApp or Messenger for sizing help or order updates.',
      ],
    },
    bn: {
      title: 'যোগাযোগ ও সাপোর্ট',
      body: [
        `হোয়াটসঅ্যাপ সাপোর্ট: ${STORE_PAYMENT_CONFIG.whatsappNumber}`,
        `ইমেইল: ${STORE_PAYMENT_CONFIG.supportEmail}`,
        'সাপোর্ট সময়: প্রতিদিন সকাল ১০টা – রাত ১০টা। সাইজ বা অর্ডার আপডেটের জন্য হোয়াটসঅ্যাপ বা মেসেঞ্জারে যোগাযোগ করুন।',
      ],
    },
  },
  delivery: {
    en: {
      title: 'Delivery Information',
      body: [
        `Inside Dhaka: ৳${STORE_PAYMENT_CONFIG.deliveryChargeDhaka} (1–2 business days).`,
        `Outside Dhaka: ৳${STORE_PAYMENT_CONFIG.deliveryChargeOutsideDhaka} (2–4 business days).`,
        `Free delivery on orders ৳${STORE_PAYMENT_CONFIG.freeDeliveryThreshold}+ (or ৳${STORE_PAYMENT_CONFIG.memberFreeDeliveryMin}+ for members).`,
      ],
    },
    bn: {
      title: 'ডেলিভারি তথ্য',
      body: [
        `ঢাকার ভেতরে: ৳${STORE_PAYMENT_CONFIG.deliveryChargeDhaka} (১–২ কর্মদিবস)।`,
        `ঢাকার বাইরে: ৳${STORE_PAYMENT_CONFIG.deliveryChargeOutsideDhaka} (২–৪ কর্মদিবস)।`,
        `৳${STORE_PAYMENT_CONFIG.freeDeliveryThreshold}+ অর্ডারে এবং মেম্বারদের জন্য ৳${STORE_PAYMENT_CONFIG.memberFreeDeliveryMin}+ অর্ডারে ফ্রি ডেলিভারি।`,
      ],
    },
  },
  return: {
    en: {
      title: 'Returns & Exchange',
      body: [
        'Size exchanges or returns are accepted within 7 days of delivery on unworn items with original tags.',
        'Unopened, sealed skincare products are eligible for return if damaged in transit.',
        'Message us on WhatsApp with your Order ID to request an exchange or cancellation.',
      ],
    },
    bn: {
      title: 'রিটার্ন ও এক্সচেঞ্জ নীতি',
      body: [
        'পণ্য ডেলিভারির ৭ দিনের মধ্যে অব্যবহৃত ও ট্যাগ অক্ষুণ্ণ অবস্থায় সাইজ এক্সচেঞ্জ বা রিটার্ন করা যাবে।',
        'স্কিনকেয়ার পণ্যের সিল খোলা না থাকলে এবং প্যাকিং ত্রুটি থাকলে রিটার্ন গ্রহণযোগ্য।',
        'অর্ডার বাতিল বা এক্সচেঞ্জ অনুরোধের জন্য আপনার অর্ডার নম্বরসহ হোয়াটসঅ্যাপ সাপোর্টে যোগাযোগ করুন।',
      ],
    },
  },
  payment: {
    en: {
      title: 'Payment & Bank Transfer',
      body: [
        'Cash on Delivery (COD): Pay when you receive your parcel.',
        'Mobile Banking (bKash, Nagad, Rocket): Pay and submit your TrxID at checkout.',
        'Bank Transfer: Transfer via City Bank or BRAC Bank (NPSB/BEFTN) and submit your reference number. We never ask for PIN, password, or OTP.',
      ],
    },
    bn: {
      title: 'পেমেন্ট ও ব্যাংক ট্রান্সফার',
      body: [
        'ক্যাশ অন ডেলিভারি (COD): পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন।',
        'মোবাইল ব্যাংকিং (bKash, Nagad, Rocket): প্রদত্ত নম্বরে পাঠিয়ে TrxID জমা দিন।',
        'ব্যাংক ট্রান্সফার: সিটি ব্যাংক বা ব্র্যাক ব্যাংকে NPSB/BEFTN করে রেফারেন্স ও রসিদ জমা দিন। আপনার পিন, পাসওয়ার্ড বা ওটিপি কখনো চাওয়া হয় না।',
      ],
    },
  },
  privacy: {
    en: {
      title: 'Privacy Policy',
      body: [
        'Your name, phone number, and delivery address are encrypted locally with AES-256-GCM and synced securely.',
        'We never sell or share customer information with third parties.',
      ],
    },
    bn: {
      title: 'প্রাইভেসি নীতি',
      body: [
        'আপনার নাম, মোবাইল নম্বর ও ঠিকানা AES-256-GCM এনক্রিপশনের মাধ্যমে নিরাপদে সংরক্ষণ করা হয়।',
        'আমরা গ্রাহকের কোনো তথ্য তৃতীয় পক্ষের কাছে বিক্রি বা শেয়ার করি না।',
      ],
    },
  },
  terms: {
    en: {
      title: 'Terms & Conditions',
      body: [
        'All prices are listed in Bangladeshi Taka (৳).',
        'Advance mobile banking and bank transfers are verified by our team before dispatch.',
      ],
    },
    bn: {
      title: 'ব্যবহারের শর্তাবলী',
      body: [
        'ALVINA-তে প্রদর্শিত সকল পণ্যের মূল্য বাংলাদেশী টাকায় (৳) নির্ধারিত।',
        'অগ্রিম ব্যাংক বা মোবাইল পেমেন্টের ক্ষেত্রে ট্রানজেকশন যাচাইয়ের পর অর্ডার পাঠানো হয়।',
      ],
    },
  },
  faq: {
    en: {
      title: 'Help & FAQ',
      body: [
        'Q: Can I browse offline? — Yes, catalog items and your cart remain accessible offline and sync once online.',
        'Q: How do I cancel or modify an order? — Contact our WhatsApp Support team with your Order ID.',
      ],
    },
    bn: {
      title: 'প্রশ্নোত্তর (FAQ)',
      body: [
        'প্রশ্ন: অফলাইনে কি ব্যবহার করা যায়? — হ্যাঁ, ইন্টারনেট ছাড়াও ক্যাটালগ ও কার্ট ব্যবহার করতে পারবেন; অনলাইনে এলেই সিংক হবে।',
        'প্রশ্ন: অর্ডার পরিবর্তন বা বাতিল করবো কীভাবে? — আপনার অর্ডার নম্বরসহ হোয়াটসঅ্যাপ সাপোর্টে মেসেজ দিন।',
      ],
    },
  },
};

export const AlvinaInfoModal: React.FC<{ section: InfoSectionKey | null; onClose: () => void }> = ({
  section,
  onClose,
}) => {
  const { language, deliverySettings } = useAlvinaWebsite();
  const isBn = language === 'bn';

  useEffect(() => {
    if (!section) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [section, onClose]);

  if (!section || !INFO_CONTENT[section]) return null;
  const baseContent = isBn ? INFO_CONTENT[section].bn : INFO_CONTENT[section].en;
  const content =
    section === 'delivery'
      ? {
          title: baseContent.title,
          body: isBn
            ? [
                `ঢাকার ভেতরে: ৳${deliverySettings.insideDhakaCharge} (${deliverySettings.estimatedInsideDhaka})।`,
                `ঢাকার বাইরে: ৳${deliverySettings.outsideDhakaCharge} (${deliverySettings.estimatedOutsideDhaka})।`,
                `৳${deliverySettings.freeDeliveryThreshold}+ অর্ডারে এবং মেম্বারদের জন্য ৳${deliverySettings.memberFreeDeliveryMin}+ অর্ডারে ফ্রি ডেলিভারি।`,
              ]
            : [
                `Inside Dhaka: ৳${deliverySettings.insideDhakaCharge} (${deliverySettings.estimatedInsideDhaka}).`,
                `Outside Dhaka: ৳${deliverySettings.outsideDhakaCharge} (${deliverySettings.estimatedOutsideDhaka}).`,
                `Free delivery on orders ৳${deliverySettings.freeDeliveryThreshold}+ (or ৳${deliverySettings.memberFreeDeliveryMin}+ for members).`,
              ],
        }
      : baseContent;

  return (
    <div className="fixed inset-0 z-[80] bg-black/55 flex items-center justify-center p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white dark:bg-[#1C1B1A] rounded-2xl p-6 border border-[#E8E6E3] dark:border-[#2E2C29] max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E3] dark:border-[#2E2C29]">
          <h3 className="text-lg font-bold">{content.title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            className="p-1.5 rounded-full hover:bg-[#F5F2EA] dark:hover:bg-[#2A2825]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="mt-4 space-y-3 text-sm leading-relaxed opacity-85">
          {content.body.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>
        <div className="mt-5 pt-4 border-t border-[#E8E6E3] dark:border-[#2E2C29] flex flex-wrap gap-2">
          <a
            href={buildWhatsappLink(
              isBn
                ? `আসসালামু আলাইকুম ALVINA, "${content.title}" বিষয়ে জানতে চাই।`
                : `Hello ALVINA, I have a question regarding "${content.title}".`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#25D366] text-white text-xs font-semibold"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            WhatsApp Support
          </a>
          <a
            href={STORE_PAYMENT_CONFIG.messengerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0084FF] text-white text-xs font-semibold"
          >
            <MessengerSvgIcon className="w-3.5 h-3.5 text-white" />
            Messenger
          </a>
        </div>
      </div>
    </div>
  );
};

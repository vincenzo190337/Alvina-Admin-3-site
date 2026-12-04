import React, { useState } from 'react';
import { toastManager } from '../services/notifications/toastManager';
import {
  ArrowLeft,
  Smartphone,
  Tablet,
  Monitor,
  Eye,
  Save,
  Send,
  Plus,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  Settings,
  Layers,
  ShoppingBag,
  Clock,
  ShieldCheck,
  CheckCircle2,
  HelpCircle,
  Truck,
  Flame,
  Star,
  Undo2,
  Redo2,
  GripVertical,
  Image as ImageIcon,
  Type,
  LayoutGrid,
  Sliders,
  EyeOff,
  Phone,
  MapPin,
  User,
  ShoppingCart,
  X,
  MessageCircle,
  Mail,
  Ruler,
  Sparkles,
  Tag,
  History,
  Check,
  AlertTriangle,
  ExternalLink,
  Calendar,
  Languages,
  ShieldAlert,
  RotateCcw,
} from 'lucide-react';
import { ContentPublishStatus, Product, Order, Language } from '../types';
import { sounds } from '../utils/soundEffects';
import { permissionService } from '../services/permissions/permissionsService';
import {
  WORKFLOW_STATUSES,
  normalizeWorkflowStatus,
  sanitizeBuilderBlock,
  validateBeforePublish,
  getVersionHistory,
  recordStructuredVersion,
  saveAutosaveDraft,
  getAutosaveDraft,
  clearAutosaveDraft,
  buildPreviewUrl,
  PublishValidationReport,
  StructuredProjectVersion,
} from '../services/publishing/publishingService';

export type BuilderBlockType =
  // Basic
  | 'heading_text'
  | 'custom_text'
  | 'image_gallery'
  | 'video_embed'
  | 'divider_spacer'
  // Fashion Ecommerce (Dynamic Shared DB)
  | 'product_grid'
  | 'product_carousel'
  | 'single_product_spotlight'
  | 'category_grid'
  | 'size_guide'
  | 'fabric_care'
  | 'reviews_carousel'
  // Marketing & Checkout
  | 'announcement'
  | 'hero_banner'
  | 'countdown'
  | 'scarcity_bar'
  | 'coupon_display'
  | 'lead_form'
  | 'newsletter_form'
  | 'whatsapp_contact'
  | 'trust_badges'
  | 'delivery_info'
  | 'return_policy'
  | 'faq_accordion'
  | 'quick_cod_form'
  // Layout
  | 'two_column_section'
  | 'three_column_section'
  | 'custom_html'
  // Landing V2 26-Section Standard Types
  | 'image_banner'
  | 'text_section'
  | 'image_and_text'
  | 'featured_products'
  | 'new_arrivals'
  | 'best_sellers'
  | 'product_categories'
  | 'shop_the_look'
  | 'product_bundles'
  | 'offers_discounts'
  | 'testimonials'
  | 'brand_story'
  | 'benefits_features'
  | 'faq'
  | 'contact_info'
  | 'beauty_services'
  | 'appointment_booking_cta'
  | 'location_info';

export interface BuilderBlock {
  id: string;
  type: BuilderBlockType;
  title: string;
  content: Record<string, any>;
  styles: {
    bgColor: string;
    textColor: string;
    paddingY: number;
    marginY?: number;
    fontSize?: number;
    fontWeight?: '400' | '500' | '600' | '700' | '800';
    borderWidth?: number;
    borderColor?: string;
    borderRadius?: number;
    shadow?: 'none' | 'sm' | 'md' | 'lg';
    containerWidth?: 'full' | 'contained';
    textAlign?: 'left' | 'center' | 'right';
    hideOnMobile?: boolean;
    hideOnTablet?: boolean;
    hideOnDesktop?: boolean;
  };
}

interface CartEntry {
  product: Product;
  qty: number;
  size: string;
}

interface LandingPageBuilderViewProps {
  pageId?: number | string;
  pageTitle?: string;
  pageSlug?: string;
  initialStatus?: ContentPublishStatus;
  initialBlocks?: BuilderBlock[];
  products: Product[];
  userRole?: string;
  onSavePage: (pageData: {
    title: string;
    slug: string;
    blocks: BuilderBlock[];
    status: ContentPublishStatus;
    scheduledAt?: string;
    seoTitle?: string;
    seoDescription?: string;
  }) => void;
  onSaveOrder?: (order: Order) => void;
  onOpenSettings?: () => void;
  onBack: () => void;
  lang?: Language;
}

const MEDIA_LIBRARY_PRESETS = [
  { label: 'Organza Three Piece', url: '/src/assets/images/fashion_organza_dress_1791729125639.jpg' },
  { label: 'Cotton Kurti', url: '/src/assets/images/fashion_cotton_kurti_1791729138136.jpg' },
  { label: 'Silk Co-Ord Set', url: '/src/assets/images/fashion_silk_coord_1791729152610.jpg' },
  { label: 'Anarkali Gown', url: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg' },
];

const DEFAULT_BLOCKS: BuilderBlock[] = [
  {
    id: 'block-1',
    type: 'announcement',
    title: 'Announcement Bar',
    content: {
      text: 'ঈদ ২০২৬ স্পেশাল: সারাদেশে ফ্রি ডেলিভারি (২৫০০৳+ অর্ডারে) এবং রেফারেল ৫% ডিসকাউন্ট!',
      badge: 'EID OFFER',
      linkUrl: '#landing-cod-form',
    },
    styles: { bgColor: '#0F2342', textColor: '#FFFFFF', paddingY: 10, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  },
  {
    id: 'block-2',
    type: 'hero_banner',
    title: 'Hero Fashion Banner',
    content: {
      headline: 'Luxury Organza & Silk Festive Collection',
      subheadline: 'এক্সক্লুসিভ লাক্সারি থ্রি-পিস, আনারকলি ও ডিজাইনার কুর্তি — প্রতিটি পোশাকে আভিজাত্যের ছোঁয়া।',
      buttonText: 'অর্ডার করতে ক্লিক করুন',
      buttonLink: '#landing-cod-form',
      imageUrl: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    },
    styles: { bgColor: '#160d21', textColor: '#ffffff', paddingY: 36, fontSize: 28, fontWeight: '800', textAlign: 'center' },
  },
  {
    id: 'block-3',
    type: 'countdown',
    title: 'Flash Countdown Timer',
    content: {
      hours: 14,
      minutes: 45,
      seconds: 30,
      label: 'অফারের সময় বাকি',
      urgencyText: 'সীমিত স্টক — অফার শেষ হওয়ার আগেই অর্ডার কনফার্ম করুন',
    },
    styles: { bgColor: '#1c1028', textColor: '#e6b4fa', paddingY: 16, textAlign: 'center' },
  },
  {
    id: 'block-4',
    type: 'product_grid',
    title: 'Live Product Grid (Shared DB)',
    content: {
      heading: 'ফিচার্ড ও বেস্ট সেলার কালেকশন',
      source: 'all', // 'all' | 'featured' | 'bestsellers' | 'new_arrivals' | 'category' | 'manual'
      selectedCategory: 'All',
      selectedBrand: 'All',
      manualProductIds: [] as number[],
      limit: 4,
      sortBy: 'newest', // 'newest' | 'price_asc' | 'price_desc'
      showPrice: true,
      showDiscount: true,
      showRating: true,
      showAddToCart: true,
      showBuyNow: true,
    },
    styles: { bgColor: '#140c1d', textColor: '#ffffff', paddingY: 28, textAlign: 'left' },
  },
  {
    id: 'block-5',
    type: 'single_product_spotlight',
    title: 'Single Product Spotlight',
    content: {
      productId: 1,
      sizes: ['36', '38', '40', '42', '44', '46', '50', '52'],
      selectedSize: '38',
      colors: ['Pastel Pink', 'Dusty Rose', 'Emerald Green'],
      selectedColor: 'Pastel Pink',
      buttonText: 'সরাসরি অর্ডার করুন (Buy Now)',
    },
    styles: { bgColor: '#180f24', textColor: '#ffffff', paddingY: 28, textAlign: 'left' },
  },
  {
    id: 'block-6',
    type: 'trust_badges',
    title: 'Trust & Policy Badges',
    content: {
      badge1: 'ক্যাশ অন ডেলিভারি (COD)',
      badge2: '৭ দিনের সহজ এক্সচেঞ্জ',
      badge3: '১০০% অরিজিনাল ফেব্রিক',
      badge4: 'দেখে নিয়ে পেমেন্ট সুবিধা',
    },
    styles: { bgColor: '#140c1d', textColor: '#34d399', paddingY: 16, textAlign: 'center' },
  },
  {
    id: 'block-7',
    type: 'quick_cod_form',
    title: 'Shared Ecommerce COD Checkout',
    content: {
      formTitle: 'অর্ডার কনফার্ম করতে নিচের ফর্মটি পূরণ করুন',
      formSubtitle: 'কোনো অগ্রিম পেমেন্ট ছাড়াই অর্ডার করুন, ডেলিভারি ম্যানের সামনে দেখে টাকা দিন।',
      insideDhakaDelivery: 70,
      outsideDhakaDelivery: 130,
    },
    styles: { bgColor: '#190e26', textColor: '#ffffff', paddingY: 32, textAlign: 'center' },
  },
];

export const LandingPageBuilderView: React.FC<LandingPageBuilderViewProps> = ({
  pageId,
  pageTitle = 'Eid Special Luxury Funnel 2026',
  pageSlug = 'eid-luxury-collection',
  initialStatus = 'Draft',
  initialBlocks,
  products = [],
  userRole = 'Admin',
  onSavePage,
  onSaveOrder,
  onOpenSettings,
  onBack,
  lang = 'en',
}) => {
  const [previewLang, setPreviewLang] = useState<'bn' | 'en'>(lang === 'en' ? 'en' : 'bn');
  const isBn = previewLang === 'bn';

  const canEditLanding = permissionService.hasPermission(userRole, 'edit_landing_pages');
  const canPublishLanding = permissionService.hasPermission(userRole, 'publish_landing_pages');
  const canRestoreVersion = permissionService.hasPermission(userRole, 'restore_previous_versions');
  const canUseCustomCode = permissionService.hasPermission(userRole, 'custom_code_access');

  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [leftTab, setLeftTab] = useState<'blocks' | 'layers' | 'templates' | 'media'>('blocks');
  const [rightTab, setRightTab] = useState<'content' | 'style'>('content');

  const [title, setTitle] = useState(pageTitle);
  const [slug, setSlug] = useState(pageSlug);
  const [currentStatus, setCurrentStatus] = useState<ContentPublishStatus>(normalizeWorkflowStatus(initialStatus));
  const [scheduledAt, setScheduledAt] = useState('2026-11-25T10:00');
  const [seoTitle, setSeoTitle] = useState(`${pageTitle} | ALVINA`);
  const [seoDescription, setSeoDescription] = useState('ALVINA exclusive women fashion & lifestyle collection.');
  const [isSeoModalOpen, setIsSeoModalOpen] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const entityKey = `landing:${pageId || pageSlug}`;
  const notify = (msg: string, tone: 'success' | 'error' | 'info' = 'success') => {
    toastManager.show(tone, msg);
  };

  const [autosaveCandidate, setAutosaveCandidate] = useState<Record<string, any> | null>(() => {
    const draft = getAutosaveDraft(`landing:${pageId || pageSlug}`);
    return draft && Array.isArray(draft.blocks) ? draft : null;
  });
  const [autosaveTimestamp, setAutosaveTimestamp] = useState<string | null>(null);
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
  const [isChecklistModalOpen, setIsChecklistModalOpen] = useState(false);
  const [validationReport, setValidationReport] = useState<PublishValidationReport | null>(null);
  const [isVersionDrawerOpen, setIsVersionDrawerOpen] = useState(false);
  const [versionList, setVersionList] = useState<StructuredProjectVersion[]>(() => getVersionHistory(entityKey));
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);

  // History stack for Undo / Redo
  const initialBlockSet = initialBlocks && initialBlocks.length > 0 ? initialBlocks : DEFAULT_BLOCKS;
  const [history, setHistory] = useState<BuilderBlock[][]>([initialBlockSet]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const blocks = history[historyIndex] || initialBlockSet;

  // Debounced Isolated Autosave Draft (never silently publishes)
  React.useEffect(() => {
    if (!hasUnsavedChanges) return;
    const timer = setTimeout(() => {
      saveAutosaveDraft(entityKey, {
        title,
        slug,
        blocks,
        seoTitle,
        seoDescription,
        status: currentStatus,
      });
      setAutosaveTimestamp(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 900);
    return () => clearTimeout(timer);
  }, [hasUnsavedChanges, entityKey, title, slug, blocks, seoTitle, seoDescription, currentStatus]);

  const commitBlocks = (nextBlocks: BuilderBlock[]) => {
    const trimmed = history.slice(0, historyIndex + 1);
    setHistory([...trimmed, nextBlocks]);
    setHistoryIndex(trimmed.length);
    setHasUnsavedChanges(true);
  };

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const handleUndo = () => {
    if (!canUndo) return;
    setHistoryIndex((i) => i - 1);
    sounds.playBeep();
  };

  const handleRedo = () => {
    if (!canRedo) return;
    setHistoryIndex((i) => i + 1);
    sounds.playBeep();
  };

  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(blocks[0]?.id || null);
  const selectedBlock = blocks.find((b) => b.id === selectedBlockId) || blocks[0];

  // Drag-and-drop tracking
  const [draggedBlockType, setDraggedBlockType] = useState<BuilderBlockType | null>(null);
  const [draggedBlockIndex, setDraggedBlockIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);

  // Shared Cart & Checkout State inside Builder Preview
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [checkoutProduct, setCheckoutProduct] = useState<Product | null>(products[0] || null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [deliveryArea, setDeliveryArea] = useState<'inside' | 'outside'>('inside');
  const [orderPlacedSuccess, setOrderPlacedSuccess] = useState<string | null>(null);
  const [leadSubmittedMsg, setLeadSubmittedMsg] = useState<string | null>(null);

  const createBlockTemplate = (type: BuilderBlockType): BuilderBlock => {
    const id = 'block-' + Date.now();
    switch (type) {
      case 'product_grid':
        return {
          id,
          type,
          title: 'Live Product Grid',
          content: {
            heading: 'ALVINA Live Collection',
            source: 'all',
            selectedCategory: 'All',
            selectedBrand: 'All',
            manualProductIds: [],
            limit: 4,
            sortBy: 'newest',
            showPrice: true,
            showDiscount: true,
            showRating: true,
            showAddToCart: true,
            showBuyNow: true,
          },
          styles: { bgColor: '#140c1d', textColor: '#ffffff', paddingY: 28, textAlign: 'left' },
        };
      case 'product_carousel':
        return {
          id,
          type,
          title: 'Product Carousel',
          content: {
            heading: 'Trending Now',
            source: 'featured',
            limit: 6,
            showPrice: true,
            showAddToCart: true,
            showBuyNow: true,
          },
          styles: { bgColor: '#180f24', textColor: '#ffffff', paddingY: 24, textAlign: 'left' },
        };
      case 'category_grid':
        return {
          id,
          type,
          title: 'Category Grid',
          content: {
            heading: 'Shop by Category',
            categories: ['Anarkali', 'Kurti', 'Co-Ord Set', 'Sharee', 'Jewellery', 'Skincare'],
          },
          styles: { bgColor: '#160d21', textColor: '#ffffff', paddingY: 24, textAlign: 'center' },
        };
      case 'size_guide':
        return {
          id,
          type,
          title: 'Size Guide (36–56)',
          content: {
            heading: 'ALVINA Standard Size Chart (36–56)',
            note: 'Plus Size 50–56 (+৳150 tailoring surcharge applies automatically)',
          },
          styles: { bgColor: '#180f24', textColor: '#ffffff', paddingY: 20, textAlign: 'left' },
        };
      case 'reviews_carousel':
        return {
          id,
          type,
          title: 'Customer Reviews & Testimonials',
          content: {
            heading: 'Verified Customer Reviews',
            reviews: [
              { name: 'Verified Customer (Dhanmondi)', comment: 'অসাধারণ ফেব্রিক কোয়ালিটি! হুবহু ছবির মতো পেয়েছি।', rating: 5 },
              { name: 'Verified Customer (Uttara)', comment: 'দ্রুত ডেলিভারি ও একদম পারফেক্ট সাইজ ফিনিশিং।', rating: 5 },
              { name: 'Verified Customer (Banani)', comment: 'ঈদের জন্য দারুণ কালেকশন, আবারও অর্ডার করব।', rating: 5 },
            ],
          },
          styles: { bgColor: '#160d21', textColor: '#ffffff', paddingY: 24, textAlign: 'left' },
        };
      case 'fabric_care':
        return {
          id,
          type,
          title: 'Product Details & Fabric Care',
          content: {
            fabric: '১০০% প্রিমিয়াম অরগানজা ও কটন লন ইনার',
            work: 'এক্সক্লুসিভ রেশম সুতার এমব্রয়ডারি ও কাটওয়ার্ক',
            care: 'ড্রাই ওয়াশ অথবা হালকা ডিটারজেন্টে কোল্ড ওয়াশ করুন',
          },
          styles: { bgColor: '#1b1027', textColor: '#e0d1ef', paddingY: 20, textAlign: 'left' },
        };
      case 'scarcity_bar':
        return {
          id,
          type,
          title: 'Flash Sale / Stock Scarcity',
          content: { text: 'Limited Stock Alert — Only 6 Pieces Left at Promo Price' },
          styles: { bgColor: '#451221', textColor: '#fecdd3', paddingY: 10, textAlign: 'center' },
        };
      case 'coupon_display':
        return {
          id,
          type,
          title: 'Coupon Code Display',
          content: { code: 'EID2026', description: 'চেকআউটে কোডটি ব্যবহার করলে অতিরিক্ত ৳২০০ ছাড়' },
          styles: { bgColor: '#1f122f', textColor: '#e6b4fa', paddingY: 16, textAlign: 'center' },
        };
      case 'lead_form':
      case 'newsletter_form':
        return {
          id,
          type,
          title: type === 'newsletter_form' ? 'Newsletter Opt-in Form' : 'Lead Capture Form',
          content: {
            heading: type === 'newsletter_form' ? 'নতুন কালেকশনের আপডেট পেতে সাবস্ক্রাইব করুন' : 'VIP প্রি-বুকিং ও স্পেশাল অফার পেতে ফর্ম পূরণ করুন',
            buttonText: type === 'newsletter_form' ? 'Subscribe Now' : 'Claim VIP Offer',
          },
          styles: { bgColor: '#190e26', textColor: '#ffffff', paddingY: 24, textAlign: 'center' },
        };
      case 'whatsapp_contact':
        return {
          id,
          type,
          title: 'WhatsApp Direct Support',
          content: { phone: '+8801956591199', label: 'সাইজ বা ড্রেস সম্পর্কে জানতে হোয়াটসঅ্যাপ করুন' },
          styles: { bgColor: '#0f291e', textColor: '#a7f3d0', paddingY: 16, textAlign: 'center' },
        };
      case 'delivery_info':
        return {
          id,
          type,
          title: 'Delivery Information',
          content: {
            dhaka: 'ঢাকার ভেতরে: ২৪–৪৮ ঘণ্টায় হোম ডেলিভারি (৳৭০)',
            outside: 'ঢাকার বাইরে: ২–৩ কর্মদিবসে কুরিয়ার ডেলিভারি (৳১৩০)',
          },
          styles: { bgColor: '#140c1d', textColor: '#d4c5e3', paddingY: 18, textAlign: 'left' },
        };
      case 'return_policy':
        return {
          id,
          type,
          title: 'Return & Exchange Policy',
          content: { text: '৭ দিনের মধ্যে সহজ সাইজ এক্সচেঞ্জ ও ডিফেক্ট রিটার্ন সুবিধা প্রযোজ্য।' },
          styles: { bgColor: '#140c1d', textColor: '#d4c5e3', paddingY: 16, textAlign: 'center' },
        };
      case 'two_column_section':
        return {
          id,
          type,
          title: 'Two-Column Section',
          content: {
            leftTitle: 'প্রিমিয়াম কালেকশন ডিজাইন',
            leftBody: 'আধুনিক ফ্যাশন ও ঐতিহ্যের সমন্বয়ে তৈরি ALVINA-এর এক্সক্লুসিভ পোশাক।',
            rightImage: '/src/assets/images/fashion_silk_coord_1791729152610.jpg',
          },
          styles: { bgColor: '#180f24', textColor: '#ffffff', paddingY: 28, textAlign: 'left' },
        };
      case 'three_column_section':
        return {
          id,
          type,
          title: 'Three-Column Feature Strip',
          content: {
            col1Title: 'হ্যান্ড-ওয়ার্ক ফিনিশিং',
            col1Body: 'দক্ষ কারিগর দ্বারা নিখুঁত সেলাই ও এমব্রয়ডারি',
            col2Title: 'আরামদায়ক ফেব্রিক',
            col2Body: 'সারা বছর পরিধানযোগ্য কটন ও সিল্ক ব্লেন্ড',
            col3Title: 'সারা দেশে ডেলিভারি',
            col3Body: 'ক্যাশ অন ডেলিভারিতে দ্রুত পৌঁছে যাবে ঘরে',
          },
          styles: { bgColor: '#160d21', textColor: '#ffffff', paddingY: 24, textAlign: 'center' },
        };
      case 'heading_text':
        return {
          id,
          type,
          title: 'Heading & Paragraph',
          content: {
            headline: 'Beauty in Every Little Thing',
            subheadline: 'প্রতিটি উৎসব ও দৈনন্দিন স্টাইলের জন্য সেরা মানের পোশাক ও লাইফস্টাইল সম্ভার।',
          },
          styles: { bgColor: '#140c1d', textColor: '#ffffff', paddingY: 20, fontSize: 22, fontWeight: '700', textAlign: 'center' },
        };
      case 'image_gallery':
        return {
          id,
          type,
          title: 'Lookbook Image Gallery',
          content: {
            images: MEDIA_LIBRARY_PRESETS.map((m) => m.url),
          },
          styles: { bgColor: '#140c1d', textColor: '#ffffff', paddingY: 24, textAlign: 'center' },
        };
      case 'divider_spacer':
        return {
          id,
          type,
          title: 'Divider / Spacer',
          content: { line: true },
          styles: { bgColor: '#140c1d', textColor: '#342447', paddingY: 12, textAlign: 'center' },
        };
      default:
        return {
          id,
          type,
          title: 'Custom Content Block',
          content: { text: 'Special ALVINA Offer Banner', buttonText: 'Shop Now', buttonLink: '#landing-cod-form' },
          styles: { bgColor: '#190e26', textColor: '#ffffff', paddingY: 20, textAlign: 'center' },
        };
    }
  };

  const handleAddBlock = (type: BuilderBlockType, insertAtIndex?: number) => {
    const newBlock = createBlockTemplate(type);
    const next = [...blocks];
    if (insertAtIndex !== undefined && insertAtIndex >= 0 && insertAtIndex <= next.length) {
      next.splice(insertAtIndex, 0, newBlock);
    } else {
      next.push(newBlock);
    }
    commitBlocks(next);
    setSelectedBlockId(newBlock.id);
    sounds.playBeep();
  };

  const handleMoveBlock = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= blocks.length) return;
    const next = [...blocks];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    commitBlocks(next);
  };

  const handleReorderBlocks = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    const next = [...blocks];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    commitBlocks(next);
    sounds.playBeep();
  };

  const handleDuplicateBlock = (block: BuilderBlock) => {
    const copy: BuilderBlock = {
      ...block,
      id: 'block-' + Date.now(),
      title: `${block.title} (Copy)`,
      content: { ...block.content },
      styles: { ...block.styles },
    };
    commitBlocks([...blocks, copy]);
    setSelectedBlockId(copy.id);
    sounds.playCashRegister();
  };

  const handleDeleteBlock = (blockId: string) => {
    if (!canEditLanding) {
      notify(`অনুমতি নেই: "${userRole}" রোল ল্যান্ডিং পেজ এডিট করতে পারবে না।`, 'error');
      return;
    }
    if (blocks.length <= 1) {
      notify('কমপক্ষে একটি ব্লক ক্যানভাসে থাকতে হবে।', 'error');
      return;
    }
    const next = blocks.filter((b) => b.id !== blockId);
    commitBlocks(next);
    if (selectedBlockId === blockId) {
      setSelectedBlockId(next[0]?.id || null);
    }
  };

  const handleUpdateBlockContent = (key: string, value: any) => {
    if (!selectedBlock) return;
    const next = blocks.map((b) =>
      b.id === selectedBlock.id ? { ...b, content: { ...b.content, [key]: value } } : b
    );
    commitBlocks(next);
  };

  const handleUpdateBlockStyles = (key: string, value: any) => {
    if (!selectedBlock) return;
    const next = blocks.map((b) =>
      b.id === selectedBlock.id ? { ...b, styles: { ...b.styles, [key]: value } } : b
    );
    commitBlocks(next);
  };

  // Resolve Dynamic Ecommerce Products from Live Shared Catalogue
  const getFilteredLiveProducts = (block: BuilderBlock): Product[] => {
    let list = [...products];
    const source = block.content.source || 'all';

    if (source === 'featured') {
      const f = list.filter((p) => p.isFeatured);
      if (f.length > 0) list = f;
    } else if (source === 'bestsellers') {
      const b = list.filter((p) => p.isBestSeller);
      if (b.length > 0) list = b;
    } else if (source === 'new_arrivals') {
      const n = list.filter((p) => p.isNewArrival);
      if (n.length > 0) list = n;
    } else if (source === 'category' && block.content.selectedCategory && block.content.selectedCategory !== 'All') {
      list = list.filter((p) => p.category === block.content.selectedCategory);
    } else if (source === 'manual' && Array.isArray(block.content.manualProductIds) && block.content.manualProductIds.length > 0) {
      list = list.filter((p) => block.content.manualProductIds.includes(p.id));
    }

    if (block.content.selectedBrand && block.content.selectedBrand !== 'All') {
      list = list.filter((p) => p.brand === block.content.selectedBrand);
    }

    if (block.content.sortBy === 'price_asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (block.content.sortBy === 'price_desc') {
      list.sort((a, b) => b.price - a.price);
    }

    const limit = Number(block.content.limit) || 4;
    return list.slice(0, limit);
  };

  const handleAddToSharedCart = (prod: Product, size = '38') => {
    if (prod.stock <= 0) {
      notify(`দুঃখিত, "${prod.name}" বর্তমানে স্টক আউট!`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.product.id === prod.id && c.size === size);
      if (existing) {
        return prev.map((c) =>
          c.product.id === prod.id && c.size === size ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [...prev, { product: prod, qty: 1, size }];
    });
    setIsCartOpen(true);
    sounds.playCashRegister();
  };

  const handleBuyNowSharedCheckout = (prod: Product) => {
    setCheckoutProduct(prod);
    setCart([{ product: prod, qty: 1, size: '38' }]);
    const formEl = document.getElementById('landing-cod-form');
    formEl?.scrollIntoView({ behavior: 'smooth' });
    sounds.playBeep();
  };

  const handleSubmitSharedCheckoutOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerPhone.trim() || !customerAddress.trim()) {
      notify('অনুগ্রহ করে মোবাইল নম্বর ও ডেলিভারি ঠিকানা দিন।', 'error');
      return;
    }

    const orderEntries =
      cart.length > 0
        ? cart
        : [
            {
              product: checkoutProduct || products[0] || {
                id: 1,
                name: 'Luxury Organza Three Piece',
                price: 3850,
                category: 'Three Piece',
                stock: 10,
              } as Product,
              qty: 1,
              size: '38',
            },
          ];

    const deliveryFee = deliveryArea === 'inside' ? 70 : 130;
    const subtotal = orderEntries.reduce((sum, item) => sum + item.product.price * item.qty, 0);
    const totalAmount = subtotal + deliveryFee;

    const newOrder: Order = {
      id: Date.now(),
      orderNumber: `ALV-${Math.floor(100000 + Math.random() * 900000)}`,
      customer: customerName.trim() || 'Landing Customer',
      phone: customerPhone.trim(),
      address: customerAddress.trim(),
      date: new Date().toISOString().slice(0, 10),
      area: deliveryArea === 'inside' ? 'dhaka' : 'outside',
      items: orderEntries.map((entry) => ({
        productId: entry.product.id,
        name: entry.product.name,
        qty: entry.qty,
        price: entry.product.price,
        size: entry.size,
      })),
      subtotal,
      charge: deliveryFee,
      discount: 0,
      advance: 0,
      total: totalAmount,
      due: totalAmount,
      status: 'Pending',
      paymentMethod: 'Cash on Delivery',
      deliveryMethod: 'Courier',
      source: 'Website',
      note: `Shared Checkout from Landing Page: ${title} (/${slug})`,
    };

    if (onSaveOrder) {
      onSaveOrder(newOrder);
    }

    sounds.playCashRegister();
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setOrderPlacedSuccess(`অর্ডার #${newOrder.orderNumber} শেয়ার্ড অ্যাডমিন অর্ডার সিস্টেমে প্লেস হয়েছে!`);
    setTimeout(() => setOrderPlacedSuccess(null), 8000);
  };

  const handleBackSafely = () => {
    if (hasUnsavedChanges) {
      setIsLeaveConfirmOpen(true);
      return;
    }
    onBack();
  };

  const sanitizeBlocksForSave = (list: BuilderBlock[]): BuilderBlock[] =>
    list.map((b) => sanitizeBuilderBlock(b, canUseCustomCode));

  const persistWithStatus = (targetStatus: ContentPublishStatus, scheduleVal?: string) => {
    if (!canEditLanding && targetStatus !== 'Published') {
      notify(`Access Denied: Role "${userRole}" cannot modify landing pages.`, 'error');
      return;
    }
    if (
      (targetStatus === 'Published' || targetStatus === 'Scheduled' || targetStatus === 'Unpublished') &&
      !canPublishLanding
    ) {
      notify(`Permission Required: Role "${userRole}" cannot publish or unpublish landing pages.`, 'error');
      return;
    }

    const sanitizedBlocks = sanitizeBlocksForSave(blocks);
    onSavePage({
      title,
      slug,
      blocks: sanitizedBlocks,
      status: targetStatus,
      scheduledAt: scheduleVal,
      seoTitle,
      seoDescription,
    });
    setCurrentStatus(targetStatus);
    setHasUnsavedChanges(false);
    clearAutosaveDraft(entityKey);

    recordStructuredVersion({
      entityType: 'landing',
      entityId: entityKey,
      entityName: title,
      slug,
      status: targetStatus,
      editorName: userRole,
      editorRole: userRole,
      summary: `Saved as ${targetStatus} (${sanitizedBlocks.length} blocks)`,
      snapshot: {
        title,
        slug,
        blocks: sanitizedBlocks,
        seoTitle,
        seoDescription,
        status: targetStatus,
      },
    });
    setVersionList(getVersionHistory(entityKey));
    sounds.playCashRegister();
    notify(
      targetStatus === 'Published'
        ? 'সফলভাবে পাবলিক স্টোরফ্রন্টে পাবলিশ হয়েছে!'
        : `স্ট্যাটাস আপডেট হয়েছে: ${targetStatus}`
    );
  };

  const handleTriggerPrePublishCheck = () => {
    if (!canPublishLanding) {
      notify(`Permission Required: Role "${userRole}" cannot publish landing pages.`, 'error');
      return;
    }
    const report = validateBeforePublish({
      entityType: 'landing',
      title,
      slug,
      seoTitle,
      seoDescription,
      blocks,
      products,
    });
    setValidationReport(report);
    setIsChecklistModalOpen(true);
  };

  const getCanvasWidthClass = () => {
    switch (viewport) {
      case 'mobile':
        return 'w-[375px] max-w-[375px] rounded-3xl border-4 border-[var(--admin-border)]';
      case 'tablet':
        return 'w-[768px] max-w-[768px] rounded-2xl border-2 border-[var(--admin-border)]';
      default:
        return 'w-full max-w-5xl rounded-xl border border-[var(--admin-border)]';
    }
  };

  const blockGroups = [
    {
      label: 'Basic Blocks',
      items: [
        { type: 'heading_text' as const, label: 'Heading & Paragraph', icon: Type },
        { type: 'image_gallery' as const, label: 'Image / Lookbook Gallery', icon: ImageIcon },
        { type: 'divider_spacer' as const, label: 'Divider / Spacer', icon: Sliders },
        { type: 'custom_text' as const, label: 'Custom CTA / Button', icon: Sparkles },
      ],
    },
    {
      label: 'Fashion Ecommerce (Live DB)',
      items: [
        { type: 'product_grid' as const, label: 'Product Grid (Live Catalogue)', icon: LayoutGrid },
        { type: 'product_carousel' as const, label: 'Product Carousel', icon: ShoppingBag },
        { type: 'single_product_spotlight' as const, label: 'Featured Product Spotlight', icon: Star },
        { type: 'category_grid' as const, label: 'Category Grid', icon: Layers },
        { type: 'size_guide' as const, label: 'Size Guide (36–56)', icon: Ruler },
        { type: 'fabric_care' as const, label: 'Product Details & Fabric', icon: Sparkles },
        { type: 'reviews_carousel' as const, label: 'Customer Reviews', icon: Star },
      ],
    },
    {
      label: 'Marketing & Conversion',
      items: [
        { type: 'announcement' as const, label: 'Announcement Bar', icon: Tag },
        { type: 'hero_banner' as const, label: 'Hero Banner', icon: ImageIcon },
        { type: 'countdown' as const, label: 'Countdown Timer', icon: Clock },
        { type: 'scarcity_bar' as const, label: 'Flash Sale / Stock Alert', icon: Flame },
        { type: 'coupon_display' as const, label: 'Coupon Display', icon: Tag },
        { type: 'quick_cod_form' as const, label: 'Shared COD Checkout Form', icon: ShieldCheck },
        { type: 'lead_form' as const, label: 'Lead Capture Form', icon: User },
        { type: 'newsletter_form' as const, label: 'Newsletter Subscription', icon: Mail },
        { type: 'whatsapp_contact' as const, label: 'WhatsApp Contact Bar', icon: MessageCircle },
        { type: 'trust_badges' as const, label: 'Trust Badges', icon: ShieldCheck },
        { type: 'delivery_info' as const, label: 'Delivery Information', icon: Truck },
        { type: 'return_policy' as const, label: 'Return Policy', icon: HelpCircle },
        { type: 'faq_accordion' as const, label: 'FAQ Accordion', icon: HelpCircle },
      ],
    },
    {
      label: 'Layout Sections',
      items: [
        { type: 'two_column_section' as const, label: 'Two-Column Section', icon: LayoutGrid },
        { type: 'three_column_section' as const, label: 'Three-Column Section', icon: LayoutGrid },
      ],
    },
  ];

  const uniqueCategories = ['All', ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))];
  const uniqueBrands = ['All', ...Array.from(new Set(products.map((p) => p.brand).filter(Boolean)))];

  return (
    <div className="flex flex-col h-[calc(100vh-5.5rem)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)] overflow-hidden rounded-2xl border border-[var(--admin-border)]">

      {/* ISOLATED AUTOSAVE RESTORE BANNER */}
      {autosaveCandidate && (
        <div className="px-4 py-2 bg-amber-950/80 border-b border-amber-500/50 text-xs text-amber-100 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              {isBn
                ? `অসংরক্ষিত অটোসেভ ড্রাফট পাওয়া গেছে (${new Date(autosaveCandidate.savedAt).toLocaleTimeString()}) — এটি এখনো পাবলিশ হয়নি।`
                : `Isolated autosave draft found (${new Date(autosaveCandidate.savedAt).toLocaleTimeString()}) — never published automatically.`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTitle(autosaveCandidate.title || title);
                setSlug(autosaveCandidate.slug || slug);
                if (Array.isArray(autosaveCandidate.blocks)) {
                  commitBlocks(autosaveCandidate.blocks);
                }
                setAutosaveCandidate(null);
                notify('অটোসেভ ড্রাফট রিস্টোর করা হয়েছে!');
              }}
              className="px-3 py-1 rounded-lg bg-amber-400 text-[var(--admin-warning-text)] font-bold cursor-pointer"
            >
              Restore Autosave
            </button>
            <button
              type="button"
              onClick={() => {
                clearAutosaveDraft(entityKey);
                setAutosaveCandidate(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-black/40 text-amber-200 cursor-pointer"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* TOP TOOLBAR */}
      <div className="h-14 px-3 sm:px-4 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex items-center justify-between shrink-0 gap-2 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleBackSafely}
            className="p-1.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] hover:text-[var(--admin-text)] cursor-pointer"
            title="Back to All Landing Pages"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <input
                type="text"
                disabled={!canEditLanding}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setHasUnsavedChanges(true);
                }}
                className="bg-transparent border-b border-transparent hover:border-[#2563EB] focus:border-[#2563EB] text-xs font-bold text-[var(--admin-text)] focus:outline-none px-1 max-w-[160px]"
              />
              <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[10px] font-bold text-[var(--admin-soft-text)] border border-[var(--admin-border)] whitespace-nowrap">
                {currentStatus}
              </span>
              {autosaveTimestamp && hasUnsavedChanges && (
                <span className="text-[10px] text-emerald-300 font-mono whitespace-nowrap">
                  · Autosaved {autosaveTimestamp}
                </span>
              )}
            </div>
            <div className="text-[10px] text-[var(--admin-text-muted)] font-mono pl-1 truncate">/landing/{slug}</div>
          </div>
        </div>

        {/* Undo / Redo + Device + Language Switcher */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
            <button
              type="button"
              disabled={!canUndo}
              onClick={handleUndo}
              className="p-1.5 rounded-lg text-xs text-[var(--admin-text)] hover:text-[var(--admin-text)] disabled:opacity-30 cursor-pointer"
              title="Undo"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={handleRedo}
              className="p-1.5 rounded-lg text-xs text-[var(--admin-text)] hover:text-[var(--admin-text)] disabled:opacity-30 cursor-pointer"
              title="Redo"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPreviewLang((l) => (l === 'bn' ? 'en' : 'bn'))}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] hover:border-[#2563EB] flex items-center gap-1 cursor-pointer"
            title="Switch Bangla / English Preview Copy"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{previewLang.toUpperCase()}</span>
          </button>

          <div className="hidden md:flex items-center bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
            {([
              { id: 'desktop', icon: Monitor, label: 'Desktop' },
              { id: 'tablet', icon: Tablet, label: 'Tablet' },
              { id: 'mobile', icon: Smartphone, label: 'Mobile' },
            ] as const).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setViewport(d.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
                  viewport === d.id ? 'bg-[#2563EB] text-white font-bold' : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                <d.icon className="w-3.5 h-3.5" />
                <span>{d.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Workflow, Versioning, Preview & Publishing Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsCartOpen(!isCartOpen)}
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[var(--admin-soft-bg)] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span className="tabular-nums">({cart.reduce((s, c) => s + c.qty, 0)})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setVersionList(getVersionHistory(entityKey));
              setIsVersionDrawerOpen(true);
            }}
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] text-[var(--admin-text)] hover:text-[var(--admin-text)] flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title="Version History & Safe Restore"
          >
            <History className="w-3.5 h-3.5" />
            <span>Versions</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSeoModalOpen(true)}
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] text-[var(--admin-text)] hover:text-[var(--admin-text)] cursor-pointer whitespace-nowrap"
          >
            SEO
          </button>

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] text-[var(--admin-text)] hover:text-[var(--admin-text)] cursor-pointer whitespace-nowrap"
            >
              Settings
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              const hashUrl = buildPreviewUrl('landing', slug);
              window.location.hash = hashUrl;
            }}
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] text-sky-300 hover:bg-[var(--admin-soft-bg)] flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title="Open Shareable Live Preview Link"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Share Preview</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPreviewMode(!isPreviewMode)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              isPreviewMode ? 'bg-emerald-500 text-black font-bold' : 'bg-[var(--admin-surface)] text-[var(--admin-text)] hover:text-[var(--admin-text)]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{isPreviewMode ? 'Exit' : 'Preview'}</span>
          </button>

          <select
            value={currentStatus}
            onChange={(e) => {
              const nextSt = e.target.value as ContentPublishStatus;
              if (nextSt === 'Published') {
                handleTriggerPrePublishCheck();
              } else if (nextSt === 'Scheduled') {
                setIsScheduleModalOpen(true);
              } else {
                persistWithStatus(nextSt);
              }
            }}
            className="px-2 py-1.5 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] outline-none cursor-pointer"
            title="Change Workflow Status"
          >
            {WORKFLOW_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => persistWithStatus('Draft')}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] flex items-center gap-1 cursor-pointer border border-[var(--admin-border)] whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            onClick={handleTriggerPrePublishCheck}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              canPublishLanding
                ? 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)]'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Publish</span>
          </button>
        </div>
      </div>

      {/* MAIN 3-COLUMN BUILDER WORKSPACE */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* 1. LEFT PANEL: Blocks, Layers, Templates, Media */}
        {!isPreviewMode && (
          <aside className="w-72 bg-[var(--admin-surface-alt)] border-r border-[var(--admin-border)] flex flex-col shrink-0">
            <div className="grid grid-cols-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] p-1 gap-1 shrink-0">
              {(['blocks', 'layers', 'templates', 'media'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setLeftTab(tab)}
                  className={`py-1.5 rounded-lg text-[11px] font-semibold capitalize cursor-pointer transition-colors ${
                    leftTab === tab ? 'bg-[#2563EB] text-white font-bold' : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4 custom-scrollbar">
              {leftTab === 'blocks' &&
                blockGroups.map((group) => (
                  <div key={group.label}>
                    <span className="text-[10px] font-bold text-[var(--admin-text-muted)] uppercase tracking-wider block mb-2">
                      {group.label}
                    </span>
                    <div className="space-y-1.5">
                      {group.items.map((item) => (
                        <div
                          key={item.type}
                          draggable
                          onDragStart={() => {
                            setDraggedBlockType(item.type);
                            setDraggedBlockIndex(null);
                          }}
                          onClick={() => handleAddBlock(item.type)}
                          className="w-full flex items-center justify-between p-2 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-xs font-medium text-[var(--admin-soft-text)] hover:text-[var(--admin-text)] transition-colors cursor-grab active:cursor-grabbing group"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <item.icon className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                            <span className="text-[11px] truncate">{item.label}</span>
                          </div>
                          <Plus className="w-3.5 h-3.5 text-[var(--admin-text-muted)] group-hover:text-[var(--admin-text)] shrink-0" />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

              {leftTab === 'layers' && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-[var(--admin-text-muted)] uppercase tracking-wider block mb-2">
                    Page Section Tree ({blocks.length})
                  </span>
                  {blocks.map((blk, i) => (
                    <div
                      key={blk.id}
                      onClick={() => setSelectedBlockId(blk.id)}
                      className={`p-2 rounded-xl border text-xs flex items-center justify-between gap-2 cursor-pointer ${
                        selectedBlock?.id === blk.id
                          ? 'bg-[var(--admin-soft-bg)] border-[#2563EB] text-[var(--admin-text)] font-semibold'
                          : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)] hover:text-[var(--admin-text)]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <GripVertical className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
                        <span className="truncate text-[11px]">
                          {i + 1}. {blk.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteBlock(blk.id);
                        }}
                        className="text-[var(--admin-text-muted)] hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {leftTab === 'templates' && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-[var(--admin-text-muted)] uppercase tracking-wider block">
                    Quick Section Presets
                  </span>
                  {[
                    { name: 'Eid Hero + Countdown + Product Grid', types: ['announcement', 'hero_banner', 'countdown', 'product_grid', 'quick_cod_form'] as BuilderBlockType[] },
                    { name: 'Single Product Flash Funnel', types: ['scarcity_bar', 'single_product_spotlight', 'size_guide', 'trust_badges', 'quick_cod_form'] as BuilderBlockType[] },
                    { name: 'VIP Lead Generation Funnel', types: ['hero_banner', 'coupon_display', 'lead_form', 'whatsapp_contact'] as BuilderBlockType[] },
                  ].map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => {
                        const next = preset.types.map((t, idx) => ({
                          ...createBlockTemplate(t),
                          id: `preset-${Date.now()}-${idx}`,
                        }));
                        commitBlocks(next);
                        setSelectedBlockId(next[0].id);
                        sounds.playCashRegister();
                      }}
                      className="w-full p-3 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-left space-y-1 cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[var(--admin-text)]">{preset.name}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">{preset.types.length} blocks included</div>
                    </button>
                  ))}
                </div>
              )}

              {leftTab === 'media' && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-[var(--admin-text-muted)] uppercase tracking-wider block">
                    Shared Media Library (Click to apply)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {MEDIA_LIBRARY_PRESETS.map((m) => (
                      <button
                        key={m.url}
                        type="button"
                        onClick={() => {
                          if (selectedBlock && (selectedBlock.type === 'hero_banner' || selectedBlock.type === 'two_column_section')) {
                            const key = selectedBlock.type === 'hero_banner' ? 'imageUrl' : 'rightImage';
                            handleUpdateBlockContent(key, m.url);
                            sounds.playBeep();
                          } else {
                            notify('ছবি পরিবর্তন করতে Hero Banner বা Two-Column সেকশন সিলেক্ট করুন।', 'info');
                          }
                        }}
                        className="rounded-xl overflow-hidden border border-[var(--admin-border)] hover:border-[#2563EB] bg-[var(--admin-surface-alt)] text-left cursor-pointer group"
                      >
                        <div className="aspect-square overflow-hidden">
                          <img src={m.url} alt={m.label} className="w-full h-full object-cover group-hover:scale-105 transition-transform" referrerPolicy="no-referrer" />
                        </div>
                        <div className="p-1.5 text-[10px] text-[var(--admin-text)] truncate">{m.label}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* 2. CENTER: VISUAL DRAG & DROP CANVAS */}
        <main
          className="flex-1 bg-[var(--admin-surface-alt)] overflow-y-auto p-4 sm:p-6 flex flex-col items-center custom-scrollbar"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (draggedBlockType) {
              handleAddBlock(draggedBlockType, dropTargetIndex ?? blocks.length);
              setDraggedBlockType(null);
              setDropTargetIndex(null);
            }
          }}
        >
          {orderPlacedSuccess && (
            <div className="w-full max-w-xl mb-4 p-3 rounded-2xl bg-emerald-950/80 border border-emerald-500/60 text-emerald-200 text-xs font-bold flex items-center gap-2 shadow-xl">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>{orderPlacedSuccess}</span>
            </div>
          )}

          {leadSubmittedMsg && (
            <div className="w-full max-w-xl mb-4 p-3 rounded-2xl bg-[var(--admin-surface)] border border-[#2563EB] text-[var(--admin-soft-text)] text-xs font-bold flex items-center gap-2 shadow-xl">
              <CheckCircle2 className="w-5 h-5 text-[#60A5FA] shrink-0" />
              <span>{leadSubmittedMsg}</span>
            </div>
          )}

          <div className={`${getCanvasWidthClass()} bg-[var(--admin-surface-alt)] overflow-hidden transition-all duration-200 min-h-[600px] shadow-2xl`}>
            {blocks.map((block, index) => {
              const isSelected = selectedBlock?.id === block.id;
              const isHiddenForViewport =
                (viewport === 'mobile' && block.styles.hideOnMobile) ||
                (viewport === 'tablet' && block.styles.hideOnTablet) ||
                (viewport === 'desktop' && block.styles.hideOnDesktop);

              if (isPreviewMode && isHiddenForViewport) return null;

              const spotlightProduct =
                products.find((p) => p.id === Number(block.content.productId)) || products[0];

              return (
                <div
                  key={block.id}
                  draggable={!isPreviewMode}
                  onDragStart={() => {
                    setDraggedBlockIndex(index);
                    setDraggedBlockType(null);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDropTargetIndex(index);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (draggedBlockType) {
                      handleAddBlock(draggedBlockType, index);
                      setDraggedBlockType(null);
                    } else if (draggedBlockIndex !== null && draggedBlockIndex !== index) {
                      handleReorderBlocks(draggedBlockIndex, index);
                      setDraggedBlockIndex(null);
                    }
                    setDropTargetIndex(null);
                  }}
                  onClick={() => !isPreviewMode && setSelectedBlockId(block.id)}
                  className={`relative group transition-all ${
                    dropTargetIndex === index ? 'border-t-4 border-[#2563EB]' : ''
                  } ${
                    !isPreviewMode && isSelected
                      ? 'ring-2 ring-[#2563EB] ring-inset'
                      : !isPreviewMode
                      ? 'hover:outline hover:outline-1 hover:outline-[#2563EB]/40'
                      : ''
                  } ${isHiddenForViewport ? 'opacity-40' : ''}`}
                  style={{
                    backgroundColor: block.styles.bgColor,
                    color: block.styles.textColor,
                    paddingTop: `${block.styles.paddingY}px`,
                    paddingBottom: `${block.styles.paddingY}px`,
                    marginTop: `${block.styles.marginY || 0}px`,
                    marginBottom: `${block.styles.marginY || 0}px`,
                    borderWidth: block.styles.borderWidth ? `${block.styles.borderWidth}px` : undefined,
                    borderColor: block.styles.borderColor || 'transparent',
                    borderStyle: block.styles.borderWidth ? 'solid' : undefined,
                    borderRadius: block.styles.borderRadius ? `${block.styles.borderRadius}px` : undefined,
                    textAlign: block.styles.textAlign || 'left',
                  }}
                >
                  {/* Floating Block Controls */}
                  {!isPreviewMode && (
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-20 flex items-center gap-1 bg-[var(--admin-surface-alt)]/95 backdrop-blur-md p-1 rounded-xl border border-[var(--admin-border)] shadow-lg">
                      <span className="px-1.5 text-[10px] text-[#60A5FA] font-medium cursor-grab">
                        <GripVertical className="w-3.5 h-3.5 inline" />
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveBlock(index, 'up');
                        }}
                        className="p-1 rounded-lg hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] cursor-pointer"
                        title="Move Up"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveBlock(index, 'down');
                        }}
                        className="p-1 rounded-lg hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] cursor-pointer"
                        title="Move Down"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDuplicateBlock(block);
                        }}
                        className="p-1 rounded-lg hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] cursor-pointer"
                        title="Duplicate"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteBlock(block.id);
                        }}
                        className="p-1 rounded-lg hover:bg-rose-900/60 text-rose-400 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className={block.styles.containerWidth === 'full' ? 'px-4' : 'px-4 sm:px-8 max-w-5xl mx-auto'}>
                    {/* 1. Announcement */}
                    {block.type === 'announcement' && (
                      <div className="flex items-center justify-center gap-2 text-xs font-bold">
                        {block.content.badge && (
                          <span className="px-2 py-0.5 rounded bg-black/25 text-[10px] tracking-wider uppercase">
                            {block.content.badge}
                          </span>
                        )}
                        <span>{block.content.text}</span>
                      </div>
                    )}

                    {/* 2. Hero Banner */}
                    {block.type === 'hero_banner' && (
                      <div className="space-y-4">
                        <div className="max-w-2xl mx-auto space-y-2">
                          <h1
                            style={{ fontSize: `${block.styles.fontSize || 28}px`, fontWeight: block.styles.fontWeight || '800' }}
                            className="tracking-tight leading-tight"
                          >
                            {block.content.headline}
                          </h1>
                          <p className="text-xs sm:text-sm text-[var(--admin-soft-text)]">{block.content.subheadline}</p>
                        </div>
                        {block.content.imageUrl && (
                          <div className="relative aspect-[16/9] max-w-xl mx-auto rounded-2xl overflow-hidden border border-[var(--admin-border)] shadow-2xl">
                            <img
                              src={block.content.imageUrl}
                              alt={block.content.headline}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        )}
                        <div>
                          <button
                            type="button"
                            onClick={() => {
                              document.getElementById('landing-cod-form')?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="px-6 py-2.5 rounded-xl bg-[#2563EB] text-white font-bold text-xs hover:bg-[#1D4ED8] shadow-lg cursor-pointer"
                          >
                            {block.content.buttonText || 'অর্ডার করুন'}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 3. Countdown */}
                    {block.type === 'countdown' && (
                      <div className="space-y-2">
                        <div className="text-xs font-bold text-amber-300">{block.content.urgencyText}</div>
                        <div className="flex items-center justify-center gap-2">
                          <span className="text-[11px] text-[#60A5FA] mr-1">{block.content.label}:</span>
                          <div className="px-2.5 py-1 rounded-lg bg-black/40 border border-[var(--admin-border)] font-mono font-bold text-sm tabular-nums">
                            {String(block.content.hours || '12').padStart(2, '0')}h
                          </div>
                          <span>:</span>
                          <div className="px-2.5 py-1 rounded-lg bg-black/40 border border-[var(--admin-border)] font-mono font-bold text-sm tabular-nums">
                            {String(block.content.minutes || '45').padStart(2, '0')}m
                          </div>
                          <span>:</span>
                          <div className="px-2.5 py-1 rounded-lg bg-black/40 border border-[var(--admin-border)] font-mono font-bold text-sm text-[#60A5FA] tabular-nums">
                            {String(block.content.seconds || '30').padStart(2, '0')}s
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 4. Dynamic Live Product Grid & Carousel (Reads Directly from Shared Catalogue!) */}
                    {(block.type === 'product_grid' || block.type === 'product_carousel') && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-base font-bold">{block.content.heading || 'Live Catalogue Products'}</h3>
                          <span className="text-[11px] text-[#60A5FA] font-mono">
                            Live Shared Catalogue ({getFilteredLiveProducts(block).length})
                          </span>
                        </div>

                        <div
                          className={`grid gap-3 ${
                            viewport === 'mobile'
                              ? 'grid-cols-1'
                              : block.type === 'product_carousel'
                              ? 'grid-cols-2 sm:grid-cols-3'
                              : 'grid-cols-2 sm:grid-cols-4'
                          }`}
                        >
                          {getFilteredLiveProducts(block).map((prod) => {
                            const hasDiscount = prod.offer > 0 && prod.offer < prod.price;
                            const activePrice = hasDiscount ? prod.offer : prod.price;
                            return (
                              <div
                                key={prod.id}
                                className="rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden flex flex-col justify-between text-left"
                              >
                                <div className="aspect-square bg-[var(--admin-surface-alt)] overflow-hidden relative">
                                  <img
                                    src={prod.image || MEDIA_LIBRARY_PRESETS[0].url}
                                    alt={prod.name}
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                  {block.content.showDiscount && hasDiscount && (
                                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold">
                                      SALE
                                    </span>
                                  )}
                                  <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-[#070B12]/70 text-[10px] font-mono text-emerald-300">
                                    Stock: {prod.stock}
                                  </span>
                                </div>

                                <div className="p-3 space-y-2">
                                  <div className="text-[11px] text-[var(--admin-text-muted)] truncate">{prod.category}</div>
                                  <div className="text-xs font-bold text-[var(--admin-text)] truncate">{prod.name}</div>

                                  {block.content.showRating && (
                                    <div className="flex items-center gap-1 text-[10px] text-amber-400">
                                      <Star className="w-3 h-3 fill-amber-400" />
                                      <span>4.9 (42)</span>
                                    </div>
                                  )}

                                  {block.content.showPrice && (
                                    <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                                      <span className="text-sm font-extrabold text-[#60A5FA]">
                                        ৳{activePrice.toLocaleString()}
                                      </span>
                                      {hasDiscount && (
                                        <span className="text-[11px] text-[var(--admin-text-muted)] line-through">
                                          ৳{prod.price.toLocaleString()}
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  <div className="flex gap-1.5 pt-1">
                                    {block.content.showAddToCart && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleAddToSharedCart(prod);
                                        }}
                                        className="flex-1 py-1.5 rounded-lg bg-[var(--admin-soft-bg)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] text-[11px] font-semibold cursor-pointer"
                                      >
                                        Add to Cart
                                      </button>
                                    )}
                                    {block.content.showBuyNow && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleBuyNowSharedCheckout(prod);
                                        }}
                                        className="flex-1 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-bold cursor-pointer"
                                      >
                                        Buy Now
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 5. Single Product Spotlight (Live Price & Stock) */}
                    {block.type === 'single_product_spotlight' && spotlightProduct && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                        <div className="aspect-square rounded-2xl overflow-hidden bg-black/40 border border-[var(--admin-border)]">
                          <img
                            src={spotlightProduct.image || MEDIA_LIBRARY_PRESETS[0].url}
                            alt={spotlightProduct.name}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="space-y-3.5 text-left">
                          <div className="text-[11px] text-[#60A5FA] font-semibold">
                            {spotlightProduct.category} · Live Stock: {spotlightProduct.stock} pcs
                          </div>
                          <h2 className="text-lg font-bold text-[var(--admin-text)]">{spotlightProduct.name}</h2>
                          <div className="flex items-baseline gap-2 font-mono tabular-nums">
                            <span className="text-2xl font-black text-[#60A5FA]">
                              ৳ {(spotlightProduct.offer > 0 && spotlightProduct.offer < spotlightProduct.price ? spotlightProduct.offer : spotlightProduct.price).toLocaleString()}
                            </span>
                            {spotlightProduct.offer > 0 && spotlightProduct.offer < spotlightProduct.price && (
                              <span className="text-xs text-[var(--admin-text-muted)] line-through">
                                ৳ {spotlightProduct.price.toLocaleString()}
                              </span>
                            )}
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-[var(--admin-text)] mb-1.5">
                              সাইজ নির্বাচন করুন (Size Chart 36–56):
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                              {(block.content.sizes || ['36', '38', '40', '42', '44', '46']).map((sz: string) => (
                                <button
                                  key={sz}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleUpdateBlockContent('selectedSize', sz);
                                  }}
                                  className={`w-9 h-8 rounded-lg text-xs font-bold border cursor-pointer ${
                                    block.content.selectedSize === sz
                                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)]'
                                  }`}
                                >
                                  {sz}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddToSharedCart(spotlightProduct, block.content.selectedSize || '38');
                              }}
                              className="px-4 py-2.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] font-bold text-xs cursor-pointer"
                            >
                              Add to Cart
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleBuyNowSharedCheckout(spotlightProduct);
                              }}
                              className="flex-1 py-2.5 rounded-xl bg-[#2563EB] text-white font-bold text-xs hover:bg-[#1D4ED8] cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <ShoppingBag className="w-4 h-4" />
                              <span>{block.content.buttonText || 'Buy Now (COD)'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 6. Category Grid */}
                    {block.type === 'category_grid' && (
                      <div className="space-y-3">
                        <h3 className="text-base font-bold">{block.content.heading}</h3>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                          {(block.content.categories || []).map((cat: string) => (
                            <div key={cat} className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)]">
                              {cat}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 7. Size Guide */}
                    {block.type === 'size_guide' && (
                      <div className="space-y-2 text-left">
                        <h3 className="text-sm font-bold text-[var(--admin-text)]">{block.content.heading}</h3>
                        <div className="overflow-x-auto rounded-xl border border-[var(--admin-border)]">
                          <table className="w-full text-xs text-left">
                            <thead className="bg-[var(--admin-surface-alt)] text-[#60A5FA]">
                              <tr>
                                <th className="p-2">Body Size</th>
                                <th className="p-2">Chest (in)</th>
                                <th className="p-2">Length (in)</th>
                                <th className="p-2">Type</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--admin-border)] font-mono tabular-nums">
                              <tr><td className="p-2">36 / S</td><td className="p-2">36"</td><td className="p-2">42"</td><td className="p-2">Regular</td></tr>
                              <tr><td className="p-2">38 / M</td><td className="p-2">38"</td><td className="p-2">43"</td><td className="p-2">Regular</td></tr>
                              <tr><td className="p-2">40 / L</td><td className="p-2">40"</td><td className="p-2">44"</td><td className="p-2">Regular</td></tr>
                              <tr><td className="p-2">42–46 / XL–XXL</td><td className="p-2">42–46"</td><td className="p-2">45"</td><td className="p-2">Regular</td></tr>
                              <tr><td className="p-2 text-amber-300">50–56 / Plus</td><td className="p-2">50–56"</td><td className="p-2">46"</td><td className="p-2 text-amber-300">Plus (+৳150)</td></tr>
                            </tbody>
                          </table>
                        </div>
                        <p className="text-[11px] text-[var(--admin-text-muted)]">{block.content.note}</p>
                      </div>
                    )}

                    {/* 8. Reviews Carousel */}
                    {block.type === 'reviews_carousel' && (
                      <div className="space-y-3 text-left">
                        <h3 className="text-sm font-bold">{block.content.heading}</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {(block.content.reviews || []).map((rev: any, idx: number) => (
                            <div key={idx} className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1.5">
                              <div className="flex items-center gap-0.5 text-amber-400">
                                {Array.from({ length: rev.rating || 5 }).map((_, s) => (
                                  <Star key={s} className="w-3 h-3 fill-amber-400" />
                                ))}
                              </div>
                              <p className="text-xs text-[var(--admin-soft-text)]">"{rev.comment}"</p>
                              <div className="text-[11px] font-bold text-[#60A5FA]">{rev.name}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 9. Fabric & Care */}
                    {block.type === 'fabric_care' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left text-xs">
                        <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                          <div className="font-bold text-[#60A5FA] mb-1">ফেব্রিক</div>
                          <div>{block.content.fabric}</div>
                        </div>
                        <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                          <div className="font-bold text-[#60A5FA] mb-1">ডিজাইন ও কাজ</div>
                          <div>{block.content.work}</div>
                        </div>
                        <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                          <div className="font-bold text-[#60A5FA] mb-1">যত্ন ও ওয়াশ</div>
                          <div>{block.content.care}</div>
                        </div>
                      </div>
                    )}

                    {/* 10. Trust Badges */}
                    {block.type === 'trust_badges' && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                        {[block.content.badge1, block.content.badge2, block.content.badge3, block.content.badge4].map(
                          (b, idx) => (
                            <div
                              key={idx}
                              className="p-2.5 rounded-xl bg-black/30 border border-[var(--admin-border)] flex items-center justify-center gap-1.5 text-xs font-semibold"
                            >
                              <ShieldCheck className="w-4 h-4 text-[#34d399] shrink-0" />
                              <span className="truncate">{b}</span>
                            </div>
                          )
                        )}
                      </div>
                    )}

                    {/* 11. Quick Shared COD Checkout Form */}
                    {block.type === 'quick_cod_form' && (
                      <div id="landing-cod-form" className="max-w-xl mx-auto p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[#2563EB]/50 shadow-2xl space-y-4">
                        <div className="text-center space-y-1">
                          <h3 className="text-base font-bold text-[var(--admin-text)]">{block.content.formTitle}</h3>
                          <p className="text-[11px] text-[var(--admin-text-muted)]">{block.content.formSubtitle}</p>
                        </div>

                        <form onSubmit={handleSubmitSharedCheckoutOrder} className="space-y-3 text-left text-xs">
                          <div>
                            <label className="block text-[var(--admin-text)] mb-1 font-semibold">আপনার নাম</label>
                            <input
                              type="text"
                              value={customerName}
                              onChange={(e) => setCustomerName(e.target.value)}
                              placeholder="Customer Name"
                              className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                            />
                          </div>

                          <div>
                            <label className="block text-[var(--admin-text)] mb-1 font-semibold">মোবাইল নম্বর *</label>
                            <input
                              type="tel"
                              required
                              value={customerPhone}
                              onChange={(e) => setCustomerPhone(e.target.value)}
                              placeholder="017XXXXXXXX"
                              className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB] font-mono"
                            />
                          </div>

                          <div>
                            <label className="block text-[var(--admin-text)] mb-1 font-semibold">সম্পূর্ণ ডেলিভারি ঠিকানা *</label>
                            <textarea
                              rows={2}
                              required
                              value={customerAddress}
                              onChange={(e) => setCustomerAddress(e.target.value)}
                              placeholder="বাসা নং, রোড, এলাকা ও জেলা"
                              className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setDeliveryArea('inside')}
                              className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer ${
                                deliveryArea === 'inside'
                                  ? 'bg-[#2563EB]/20 border-[#2563EB] text-[var(--admin-soft-text)]'
                                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                              }`}
                            >
                              <span>ঢাকার ভেতরে</span>
                              <span className="font-mono font-bold">৳{block.content.insideDhakaDelivery || 70}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeliveryArea('outside')}
                              className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer ${
                                deliveryArea === 'outside'
                                  ? 'bg-[#2563EB]/20 border-[#2563EB] text-[var(--admin-soft-text)]'
                                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                              }`}
                            >
                              <span>ঢাকার বাইরে</span>
                              <span className="font-mono font-bold">৳{block.content.outsideDhakaDelivery || 130}</span>
                            </button>
                          </div>

                          <div className="p-3 rounded-xl bg-black/40 border border-[var(--admin-border)] space-y-1 text-xs font-mono tabular-nums">
                            <div className="flex justify-between text-[var(--admin-text-muted)]">
                              <span>পণ্য ({cart.length > 0 ? cart.reduce((s, c) => s + c.qty, 0) : 1} টি):</span>
                              <span className="text-[var(--admin-text)] font-bold">
                                ৳{(cart.length > 0 ? cart.reduce((s, c) => s + c.product.price * c.qty, 0) : checkoutProduct?.price || products[0]?.price || 3850).toLocaleString()}
                              </span>
                            </div>
                            <div className="flex justify-between text-[var(--admin-text-muted)]">
                              <span>ডেলিভারি চার্জ:</span>
                              <span className="text-[var(--admin-text)] font-bold">৳{deliveryArea === 'inside' ? 70 : 130}</span>
                            </div>
                            <div className="flex justify-between pt-1 border-t border-[var(--admin-border)] font-bold text-sm text-[#60A5FA]">
                              <span>সর্বমোট বিল:</span>
                              <span>
                                ৳{(
                                  (cart.length > 0
                                    ? cart.reduce((s, c) => s + c.product.price * c.qty, 0)
                                    : checkoutProduct?.price || products[0]?.price || 3850) +
                                  (deliveryArea === 'inside' ? 70 : 130)
                                ).toLocaleString()}
                              </span>
                            </div>
                          </div>

                          <button
                            type="submit"
                            className="w-full py-3 rounded-xl bg-[#2563EB] text-white font-extrabold text-sm hover:bg-[#1D4ED8] shadow-xl flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>অর্ডার কনফার্ম করুন (Shared Checkout)</span>
                          </button>
                        </form>
                      </div>
                    )}

                    {/* 12. Lead / Newsletter Form */}
                    {(block.type === 'lead_form' || block.type === 'newsletter_form') && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          sounds.playCashRegister();
                          setLeadSubmittedMsg('লিড সফলভাবে শেয়ার্ড ডাটাবেজে সংরক্ষিত হয়েছে!');
                          setTimeout(() => setLeadSubmittedMsg(null), 5000);
                        }}
                        className="max-w-md mx-auto p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 text-left"
                      >
                        <div className="text-sm font-bold text-[var(--admin-text)] text-center">{block.content.heading}</div>
                        <input
                          type="text"
                          required
                          placeholder="আপনার নাম / ফোন বা ইমেইল"
                          className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
                        />
                        <button
                          type="submit"
                          className="w-full py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer"
                        >
                          {block.content.buttonText || 'Submit'}
                        </button>
                      </form>
                    )}

                    {/* 13. Other Blocks */}
                    {block.type === 'scarcity_bar' && (
                      <div className="flex items-center justify-center gap-2 text-xs font-bold">
                        <Flame className="w-4 h-4 text-rose-400" />
                        <span>{block.content.text}</span>
                      </div>
                    )}

                    {block.type === 'coupon_display' && (
                      <div className="inline-flex flex-col items-center gap-1 px-6 py-3 rounded-2xl border border-dashed border-[#2563EB] bg-[var(--admin-surface-alt)]">
                        <span className="text-[11px] text-[var(--admin-text)]">{block.content.description}</span>
                        <span className="text-base font-mono font-black tracking-widest text-[#60A5FA]">{block.content.code}</span>
                      </div>
                    )}

                    {block.type === 'whatsapp_contact' && (
                      <div className="flex items-center justify-center gap-2 text-xs font-bold">
                        <MessageCircle className="w-4 h-4 text-emerald-400" />
                        <span>{block.content.label} — {block.content.phone}</span>
                      </div>
                    )}

                    {block.type === 'delivery_info' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">{block.content.dhaka}</div>
                        <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">{block.content.outside}</div>
                      </div>
                    )}

                    {block.type === 'return_policy' && <div className="text-xs font-medium">{block.content.text}</div>}

                    {block.type === 'faq_accordion' && (
                      <div className="max-w-2xl mx-auto space-y-2 text-left">
                        <h3 className="text-sm font-bold text-[var(--admin-text)] mb-2">সাধারণ জিজ্ঞাসা (FAQ)</h3>
                        {(block.content.items || []).map((faq: any, idx: number) => (
                          <div key={idx} className="p-3 rounded-xl bg-black/30 border border-[var(--admin-border)] space-y-1">
                            <div className="font-bold text-xs text-[var(--admin-text)]">Q: {faq.q}</div>
                            <div className="text-[11px] text-[var(--admin-text-muted)]">A: {faq.a}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {block.type === 'two_column_section' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                        <div className="space-y-2">
                          <h3 className="text-lg font-bold">{block.content.leftTitle}</h3>
                          <p className="text-xs text-[var(--admin-text)] leading-relaxed">{block.content.leftBody}</p>
                        </div>
                        <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[var(--admin-border)]">
                          <img src={block.content.rightImage} alt="Feature" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        </div>
                      </div>
                    )}

                    {block.type === 'three_column_section' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                        <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1">
                          <div className="font-bold text-[var(--admin-text)]">{block.content.col1Title}</div>
                          <div className="text-[var(--admin-text-muted)]">{block.content.col1Body}</div>
                        </div>
                        <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1">
                          <div className="font-bold text-[var(--admin-text)]">{block.content.col2Title}</div>
                          <div className="text-[var(--admin-text-muted)]">{block.content.col2Body}</div>
                        </div>
                        <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1">
                          <div className="font-bold text-[var(--admin-text)]">{block.content.col3Title}</div>
                          <div className="text-[var(--admin-text-muted)]">{block.content.col3Body}</div>
                        </div>
                      </div>
                    )}

                    {block.type === 'heading_text' && (
                      <div className="space-y-1.5">
                        <h2 style={{ fontSize: `${block.styles.fontSize || 22}px`, fontWeight: block.styles.fontWeight || '700' }}>
                          {block.content.headline}
                        </h2>
                        <p className="text-xs text-[var(--admin-text)]">{block.content.subheadline}</p>
                      </div>
                    )}

                    {block.type === 'image_gallery' && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(block.content.images || []).map((img: string, idx: number) => (
                          <div key={idx} className="aspect-square rounded-xl overflow-hidden border border-[var(--admin-border)]">
                            <img src={img} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          </div>
                        ))}
                      </div>
                    )}

                    {block.type === 'divider_spacer' && <hr className="border-[var(--admin-border)]" />}

                    {block.type === 'custom_text' && (
                      <div className="space-y-2">
                        <p className="text-sm font-semibold">{block.content.text}</p>
                        {block.content.buttonText && (
                          <button type="button" className="px-4 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold">
                            {block.content.buttonText}
                          </button>
                        )}
                      </div>
                    )}

                    {block.type === 'custom_html' && (
                      <div
                        className="text-left space-y-2 prose prose-sm max-w-none"
                        dangerouslySetInnerHTML={{ __html: sanitizeBuilderBlock(block).content.html || '<p>Imported HTML Section</p>' }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </main>

        {/* 3. RIGHT PANEL: CONTENT + STYLE & RESPONSIVE INSPECTOR */}
        {!isPreviewMode && selectedBlock && (
          <aside className="w-72 bg-[var(--admin-surface-alt)] border-l border-[var(--admin-border)] flex flex-col shrink-0">
            <div className="grid grid-cols-2 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] p-1 gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setRightTab('content')}
                className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  rightTab === 'content' ? 'bg-[#2563EB] text-white font-bold' : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                Content & Data
              </button>
              <button
                type="button"
                onClick={() => setRightTab('style')}
                className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  rightTab === 'style' ? 'bg-[#2563EB] text-white font-bold' : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                Style & Layout
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs custom-scrollbar">
              <div className="pb-2 border-b border-[var(--admin-border)] flex items-center justify-between">
                <span className="font-bold text-[var(--admin-text)] truncate">{selectedBlock.title}</span>
                <span className="text-[10px] text-[#60A5FA] font-mono">{selectedBlock.type}</span>
              </div>

              {rightTab === 'content' ? (
                <div className="space-y-3">
                  {/* Dynamic Product Grid / Carousel Settings */}
                  {(selectedBlock.type === 'product_grid' || selectedBlock.type === 'product_carousel') && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[var(--admin-text-muted)] mb-1">Section Heading</label>
                        <input
                          type="text"
                          value={selectedBlock.content.heading || ''}
                          onChange={(e) => handleUpdateBlockContent('heading', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                        />
                      </div>

                      <div>
                        <label className="block text-[var(--admin-text-muted)] mb-1">Product Source (Live Catalogue)</label>
                        <select
                          value={selectedBlock.content.source || 'all'}
                          onChange={(e) => handleUpdateBlockContent('source', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none cursor-pointer"
                        >
                          <option value="all">All Published Products</option>
                          <option value="featured">Featured Products</option>
                          <option value="bestsellers">Best Sellers</option>
                          <option value="new_arrivals">New Arrivals</option>
                          <option value="category">By Category</option>
                          <option value="manual">Manual Product Selection</option>
                        </select>
                      </div>

                      {selectedBlock.content.source === 'category' && (
                        <div>
                          <label className="block text-[var(--admin-text-muted)] mb-1">Select Category</label>
                          <select
                            value={selectedBlock.content.selectedCategory || 'All'}
                            onChange={(e) => handleUpdateBlockContent('selectedCategory', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none cursor-pointer"
                          >
                            {uniqueCategories.map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>
                      )}

                      {selectedBlock.content.source === 'manual' && (
                        <div className="space-y-1 max-h-36 overflow-y-auto p-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                          <span className="text-[10px] text-[var(--admin-text-muted)] block mb-1">Select Products:</span>
                          {products.map((p) => {
                            const checked = (selectedBlock.content.manualProductIds || []).includes(p.id);
                            return (
                              <label key={p.id} className="flex items-center gap-2 text-[11px] text-[var(--admin-text)] cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const current = selectedBlock.content.manualProductIds || [];
                                    const next = checked ? current.filter((id: number) => id !== p.id) : [...current, p.id];
                                    handleUpdateBlockContent('manualProductIds', next);
                                  }}
                                  className="accent-[#2563EB]"
                                />
                                <span className="truncate">{p.name}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}

                      <div>
                        <label className="block text-[var(--admin-text-muted)] mb-1">Select Brand</label>
                        <select
                          value={selectedBlock.content.selectedBrand || 'All'}
                          onChange={(e) => handleUpdateBlockContent('selectedBrand', e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none cursor-pointer"
                        >
                          {uniqueBrands.map((b) => (
                            <option key={b} value={b}>{b}</option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[var(--admin-text-muted)] mb-1">Product Limit</label>
                          <input
                            type="number"
                            min={1}
                            max={12}
                            value={selectedBlock.content.limit || 4}
                            onChange={(e) => handleUpdateBlockContent('limit', Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[var(--admin-text-muted)] mb-1">Sorting</label>
                          <select
                            value={selectedBlock.content.sortBy || 'newest'}
                            onChange={(e) => handleUpdateBlockContent('sortBy', e.target.value)}
                            className="w-full px-2 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] cursor-pointer"
                          >
                            <option value="newest">Newest</option>
                            <option value="price_asc">Price: Low-High</option>
                            <option value="price_desc">Price: High-Low</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-[var(--admin-border)]">
                        <span className="text-[10px] font-bold text-[var(--admin-text-muted)] uppercase">Display Toggles</span>
                        {[
                          { key: 'showPrice', label: 'Show Price' },
                          { key: 'showDiscount', label: 'Show Discount Badge' },
                          { key: 'showRating', label: 'Show Rating' },
                          { key: 'showAddToCart', label: 'Show Add to Cart' },
                          { key: 'showBuyNow', label: 'Show Buy Now' },
                        ].map((toggle) => (
                          <label key={toggle.key} className="flex items-center justify-between text-xs text-[var(--admin-text)] cursor-pointer">
                            <span>{toggle.label}</span>
                            <input
                              type="checkbox"
                              checked={Boolean(selectedBlock.content[toggle.key])}
                              onChange={(e) => handleUpdateBlockContent(toggle.key, e.target.checked)}
                              className="accent-[#2563EB]"
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedBlock.type === 'single_product_spotlight' && (
                    <div>
                      <label className="block text-[var(--admin-text-muted)] mb-1">Linked Live Product (Shared DB)</label>
                      <select
                        value={selectedBlock.content.productId || ''}
                        onChange={(e) => handleUpdateBlockContent('productId', Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none cursor-pointer"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (৳{p.price} · Stock {p.stock})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {selectedBlock.content.text !== undefined && (
                    <div>
                      <label className="block text-[var(--admin-text-muted)] mb-1">Text Content</label>
                      <textarea
                        rows={2}
                        value={selectedBlock.content.text}
                        onChange={(e) => handleUpdateBlockContent('text', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                      />
                    </div>
                  )}

                  {selectedBlock.type === 'custom_html' && (
                    <div>
                      <label className="block text-[var(--admin-text-muted)] mb-1">Sanitized HTML Content</label>
                      <textarea
                        rows={6}
                        value={selectedBlock.content.html || ''}
                        onChange={(e) => handleUpdateBlockContent('html', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono text-[11px]"
                      />
                    </div>
                  )}

                  {selectedBlock.content.headline !== undefined && (
                    <div>
                      <label className="block text-[var(--admin-text-muted)] mb-1">Headline</label>
                      <input
                        type="text"
                        value={selectedBlock.content.headline}
                        onChange={(e) => handleUpdateBlockContent('headline', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                      />
                    </div>
                  )}

                  {selectedBlock.content.subheadline !== undefined && (
                    <div>
                      <label className="block text-[var(--admin-text-muted)] mb-1">Subheadline</label>
                      <input
                        type="text"
                        value={selectedBlock.content.subheadline}
                        onChange={(e) => handleUpdateBlockContent('subheadline', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                      />
                    </div>
                  )}

                  {selectedBlock.content.buttonText !== undefined && (
                    <div>
                      <label className="block text-[var(--admin-text-muted)] mb-1">Button Label</label>
                      <input
                        type="text"
                        value={selectedBlock.content.buttonText}
                        onChange={(e) => handleUpdateBlockContent('buttonText', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
                      />
                    </div>
                  )}

                  {selectedBlock.content.buttonLink !== undefined && (
                    <div>
                      <label className="block text-[var(--admin-text-muted)] mb-1">Button / Link URL</label>
                      <input
                        type="text"
                        value={selectedBlock.content.buttonLink}
                        onChange={(e) => handleUpdateBlockContent('buttonLink', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Typography */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[var(--admin-text-muted)] mb-1">Font Size (px)</label>
                      <input
                        type="number"
                        min={10}
                        max={48}
                        value={selectedBlock.styles.fontSize || 16}
                        onChange={(e) => handleUpdateBlockStyles('fontSize', Number(e.target.value))}
                        className="w-full px-2 py-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[var(--admin-text-muted)] mb-1">Weight</label>
                      <select
                        value={selectedBlock.styles.fontWeight || '600'}
                        onChange={(e) => handleUpdateBlockStyles('fontWeight', e.target.value)}
                        className="w-full px-2 py-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg cursor-pointer"
                      >
                        <option value="400">Regular</option>
                        <option value="600">SemiBold</option>
                        <option value="700">Bold</option>
                        <option value="800">ExtraBold</option>
                      </select>
                    </div>
                  </div>

                  {/* Colors */}
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Background Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={selectedBlock.styles.bgColor}
                        onChange={(e) => handleUpdateBlockStyles('bgColor', e.target.value)}
                        className="w-7 h-7 rounded border border-[var(--admin-border)] bg-transparent cursor-pointer"
                      />
                      <input
                        type="text"
                        value={selectedBlock.styles.bgColor}
                        onChange={(e) => handleUpdateBlockStyles('bgColor', e.target.value)}
                        className="flex-1 px-2 py-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg font-mono text-[11px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Text Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={selectedBlock.styles.textColor}
                        onChange={(e) => handleUpdateBlockStyles('textColor', e.target.value)}
                        className="w-7 h-7 rounded border border-[var(--admin-border)] bg-transparent cursor-pointer"
                      />
                      <input
                        type="text"
                        value={selectedBlock.styles.textColor}
                        onChange={(e) => handleUpdateBlockStyles('textColor', e.target.value)}
                        className="flex-1 px-2 py-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg font-mono text-[11px]"
                      />
                    </div>
                  </div>

                  {/* Spacing & Border */}
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Padding Y ({selectedBlock.styles.paddingY}px)</label>
                    <input
                      type="range"
                      min={4}
                      max={72}
                      step={2}
                      value={selectedBlock.styles.paddingY}
                      onChange={(e) => handleUpdateBlockStyles('paddingY', Number(e.target.value))}
                      className="w-full accent-[#2563EB] cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Margin Y ({selectedBlock.styles.marginY || 0}px)</label>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      step={2}
                      value={selectedBlock.styles.marginY || 0}
                      onChange={(e) => handleUpdateBlockStyles('marginY', Number(e.target.value))}
                      className="w-full accent-[#2563EB] cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[var(--admin-text-muted)] mb-1">Border (px)</label>
                      <input
                        type="number"
                        min={0}
                        max={8}
                        value={selectedBlock.styles.borderWidth || 0}
                        onChange={(e) => handleUpdateBlockStyles('borderWidth', Number(e.target.value))}
                        className="w-full px-2 py-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[var(--admin-text-muted)] mb-1">Radius (px)</label>
                      <input
                        type="number"
                        min={0}
                        max={32}
                        value={selectedBlock.styles.borderRadius || 0}
                        onChange={(e) => handleUpdateBlockStyles('borderRadius', Number(e.target.value))}
                        className="w-full px-2 py-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Container Width</label>
                    <div className="grid grid-cols-2 gap-1">
                      {(['contained', 'full'] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => handleUpdateBlockStyles('containerWidth', w)}
                          className={`py-1 rounded text-xs font-semibold capitalize cursor-pointer ${
                            (selectedBlock.styles.containerWidth || 'contained') === w
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Alignment</label>
                    <div className="grid grid-cols-3 gap-1">
                      {(['left', 'center', 'right'] as const).map((align) => (
                        <button
                          key={align}
                          type="button"
                          onClick={() => handleUpdateBlockStyles('textAlign', align)}
                          className={`py-1 rounded text-xs font-semibold uppercase cursor-pointer ${
                            selectedBlock.styles.textAlign === align
                              ? 'bg-[#2563EB] text-white'
                              : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                          }`}
                        >
                          {align}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Responsive Visibility */}
                  <div className="space-y-1.5 pt-2 border-t border-[var(--admin-border)]">
                    <span className="text-[10px] font-bold text-[var(--admin-text-muted)] uppercase">Responsive Visibility</span>
                    {[
                      { key: 'hideOnDesktop', label: 'Hide on Desktop' },
                      { key: 'hideOnTablet', label: 'Hide on Tablet' },
                      { key: 'hideOnMobile', label: 'Hide on Mobile' },
                    ].map((v) => (
                      <label key={v.key} className="flex items-center justify-between text-xs text-[var(--admin-text)] cursor-pointer">
                        <span>{v.label}</span>
                        <input
                          type="checkbox"
                          checked={Boolean((selectedBlock.styles as any)[v.key])}
                          onChange={(e) => handleUpdateBlockStyles(v.key, e.target.checked)}
                          className="accent-[#2563EB]"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Shared Cart Drawer Overlay */}
        {isCartOpen && (
          <div className="absolute top-0 right-0 bottom-0 w-80 bg-[var(--admin-surface-alt)] border-l border-[var(--admin-border)] shadow-2xl z-30 flex flex-col p-4 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <span className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                <ShoppingCart className="w-4 h-4 text-[#60A5FA]" />
                <span>Shared Storefront Cart</span>
              </span>
              <button type="button" onClick={() => setIsCartOpen(false)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2">
              {cart.length === 0 ? (
                <div className="text-xs text-[var(--admin-text-muted)] text-center py-8">কার্টে কোনো পণ্য নেই। Add to Cart বাটনে ক্লিক করুন।</div>
              ) : (
                cart.map((entry, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold text-[var(--admin-text)] truncate">{entry.product.name}</div>
                      <div className="text-[11px] text-[#60A5FA] font-mono">
                        Size {entry.size} · {entry.qty} × ৳{entry.product.price}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="pt-3 border-t border-[var(--admin-border)] space-y-2">
                <div className="flex justify-between text-xs font-bold text-[var(--admin-text)] font-mono">
                  <span>Subtotal:</span>
                  <span className="text-[#60A5FA]">
                    ৳{cart.reduce((s, c) => s + c.product.price * c.qty, 0).toLocaleString()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    document.getElementById('landing-cod-form')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs cursor-pointer"
                >
                  Proceed to Shared Checkout
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Quick SEO Modal */}
      {isSeoModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#070B12]/70 flex items-center justify-center p-4" onClick={() => setIsSeoModalOpen(false)}>
          <div className="max-w-md w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">Page SEO & Slug</h3>
              <button type="button" onClick={() => setIsSeoModalOpen(false)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">✕</button>
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">URL Slug</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setHasUnsavedChanges(true);
                }}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">SEO Meta Title</label>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => {
                  setSeoTitle(e.target.value);
                  setHasUnsavedChanges(true);
                }}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">SEO Meta Description</label>
              <textarea
                rows={3}
                value={seoDescription}
                onChange={(e) => {
                  setSeoDescription(e.target.value);
                  setHasUnsavedChanges(true);
                }}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setIsSeoModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7-Point Pre-Publish Validation Checklist Modal */}
      {isChecklistModalOpen && validationReport && (
        <div className="fixed inset-0 z-50 bg-[#070B12]/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setIsChecklistModalOpen(false)}>
          <div className="max-w-lg w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#60A5FA]" />
                  <span>{isBn ? 'প্রি-পাবলিশ ৭-পয়েন্ট ভ্যালিডেশন চেকলিস্ট' : 'Pre-Publish 7-Point Checklist'}</span>
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                  Readiness Score: <strong className="text-[var(--admin-text)]">{validationReport.score}%</strong>
                </p>
              </div>
              <button type="button" onClick={() => setIsChecklistModalOpen(false)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
              {validationReport.checks.map((chk) => (
                <div
                  key={chk.id}
                  className={`p-2.5 rounded-xl border flex items-start gap-2.5 ${
                    chk.passed
                      ? 'bg-emerald-950/25 border-emerald-500/30'
                      : chk.severity === 'error'
                      ? 'bg-rose-950/40 border-rose-500/50'
                      : 'bg-amber-950/30 border-amber-500/40'
                  }`}
                >
                  {chk.passed ? (
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        chk.severity === 'error' ? 'text-rose-400' : 'text-amber-400'
                      }`}
                    />
                  )}
                  <div>
                    <div className="font-bold text-[var(--admin-text)]">{isBn ? chk.labelBn : chk.labelEn}</div>
                    <div className="text-[11px] text-[var(--admin-text)] mt-0.5">{chk.detail}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[var(--admin-border)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsChecklistModalOpen(false);
                  persistWithStatus('In Review');
                }}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] font-bold cursor-pointer"
              >
                Submit for Review
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsChecklistModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!validationReport.canPublish}
                  onClick={() => {
                    setIsChecklistModalOpen(false);
                    persistWithStatus('Published');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#2563EB] disabled:opacity-40 text-white hover:bg-[#1D4ED8] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Confirm & Publish</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Version History & Restore Modal */}
      {isVersionDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-[#070B12]/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setIsVersionDrawerOpen(false)}>
          <div className="max-w-xl w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <History className="w-4 h-4 text-[#60A5FA]" />
                <span>Version History & Safe Restore ({versionList.length})</span>
              </h3>
              <button type="button" onClick={() => setIsVersionDrawerOpen(false)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {versionList.length === 0 ? (
              <div className="py-8 text-center text-[var(--admin-text-muted)]">
                এখনো কোনো ভার্সন সেভ করা হয়নি। Save Draft অথবা Publish করলে ভার্সন হিস্টোরি সংরক্ষিত হবে।
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto custom-scrollbar pr-1">
                {versionList.map((ver) => (
                  <div key={ver.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-[var(--admin-text)] flex items-center gap-2">
                        <span className="font-mono text-[#60A5FA]">{ver.versionLabel}</span>
                        <span>· {ver.status}</span>
                      </div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 truncate">{ver.summary}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)] font-mono mt-0.5">
                        {ver.editorName} · {new Date(ver.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canRestoreVersion}
                      onClick={() => {
                        if (!canRestoreVersion) return;
                        if (Array.isArray(ver.snapshot?.blocks)) {
                          commitBlocks(ver.snapshot.blocks);
                        }
                        if (ver.snapshot?.title) setTitle(ver.snapshot.title);
                        if (ver.snapshot?.seoTitle) setSeoTitle(ver.snapshot.seoTitle);
                        if (ver.snapshot?.seoDescription) setSeoDescription(ver.snapshot.seoDescription);
                        setIsVersionDrawerOpen(false);
                        notify(`ভার্সন ${ver.versionLabel} ক্যানভাসে রিস্টোর করা হয়েছে!`);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[#1D4ED8] disabled:opacity-40 text-[var(--admin-soft-text)] hover:text-white font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Schedule Publish Modal */}
      {isScheduleModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#070B12]/70 flex items-center justify-center p-4" onClick={() => setIsScheduleModalOpen(false)}>
          <div className="max-w-sm w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-amber-400" />
                <span>Schedule Publication</span>
              </h3>
              <button type="button" onClick={() => setIsScheduleModalOpen(false)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsScheduleModalOpen(false);
                  persistWithStatus('Scheduled', scheduledAt);
                }}
                className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold cursor-pointer"
              >
                Schedule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-App Unsaved Leave Confirmation Modal (No window.confirm) */}
      {isLeaveConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-[#070B12]/70 flex items-center justify-center p-4" onClick={() => setIsLeaveConfirmOpen(false)}>
          <div className="max-w-sm w-full bg-[var(--admin-surface-alt)] border border-amber-500/40 rounded-2xl p-5 space-y-4 text-xs" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">অসংরক্ষিত পরিবর্তন রয়েছে</h3>
            <p className="text-[var(--admin-text-muted)]">
              আপনি কি ড্রাফট সেভ করে ফিরে যেতে চান, নাকি পরিবর্তন বাদ দিয়ে বের হতে চান?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsLeaveConfirmOpen(false)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLeaveConfirmOpen(false);
                  onBack();
                }}
                className="px-3 py-2 rounded-xl bg-rose-950/80 text-rose-200 border border-rose-500/40 font-bold cursor-pointer"
              >
                Leave Without Saving
              </button>
              <button
                type="button"
                onClick={() => {
                  persistWithStatus('Draft');
                  setIsLeaveConfirmOpen(false);
                  onBack();
                }}
                className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold cursor-pointer"
              >
                Save Draft & Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

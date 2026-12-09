import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Product,
  ProductCategory,
  ProductGalleryItem,
  Supplier,
  Order,
  StockMovementRecord,
  ALL_SIZES,
  SystemConfig,
  DynamicCategory,
  OFFICIAL_CATEGORIES,
} from '../types';
import { ProductGalleryEditor } from '../components/media/ProductGalleryEditor';
import { processAndValidateMediaFile } from '../services/media/mediaService';
import { auditService } from '../services/audit/auditService';
import {
  Package,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  AlertTriangle,
  Sparkles,
  ListOrdered,
  LayoutGrid,
  RefreshCw,
  Clock,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Globe,
  Barcode,
  Upload,
  Download,
  Layers,
  Check,
  Wand2,
  Printer,
  Link2,
  MapPin,
} from 'lucide-react';
import { linkCentralLocationEntry } from '../services/api/productAnalysisService';

interface ProductsViewProps {
  products: Product[];
  dynamicCategories?: DynamicCategory[];
  suppliers?: Supplier[];
  stockMovements?: StockMovementRecord[];
  orders?: Order[];
  config?: SystemConfig;
  userRole?: string;
  initialAction?: 'list' | 'add';
  onSaveProduct: (product: Product) => Promise<boolean> | void;
  onSaveProductsBatch?: (next: Product[]) => void;
  onSaveConfig?: (cfg: SystemConfig) => void;
  onDeleteProduct: (productId: number) => Promise<boolean> | void;
  onNavigate?: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  isLoading?: boolean;
  dbError?: string | null;
  onRefresh?: () => void;
  onImportDemoProducts?: () => Promise<void>;
  lang?: 'en' | 'bn';
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  products,
  dynamicCategories = [],
  suppliers = [],
  stockMovements = [],
  orders = [],
  config,
  userRole = 'Admin',
  initialAction = 'list',
  onSaveProduct,
  onSaveProductsBatch,
  onSaveConfig,
  onDeleteProduct,
  onNavigate,
  onNotify,
  isLoading = false,
  dbError = null,
  onRefresh,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const canSeeBuyingPrice =
    userRole === 'Super Admin' || userRole === 'Admin' || userRole === 'Manager' || userRole === 'Accountant';
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [stitchingFilter, setStitchingFilter] = useState<'All' | 'Stitched' | 'Unstitched'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive' | 'Out of stock'>('All');
  const [viewLayout, setViewLayout] = useState<'serial' | 'grid'>('serial');
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [detailModalProduct, setDetailModalProduct] = useState<Product | null>(null);
  const [historyModalProduct, setHistoryModalProduct] = useState<Product | null>(null);
  const [barcodeModalOpen, setBarcodeModalOpen] = useState(false);
  const [bulkUpdateModalOpen, setBulkUpdateModalOpen] = useState(false);
  const [bulkCategory, setBulkCategory] = useState<string>('');
  const [bulkStatus, setBulkStatus] = useState<string>('');
  const [bulkWebsiteVisible, setBulkWebsiteVisible] = useState<'unchanged' | 'yes' | 'no'>('unchanged');
  const [variationGroupName, setVariationGroupName] = useState('');
  const [variationImageUrl, setVariationImageUrl] = useState('');
  const [variationModalOpen, setVariationModalOpen] = useState(false);
  const [importDiffPreview, setImportDiffPreview] = useState<{
    incoming: Product[];
    rows: Array<{ sku: string; name: string; status: 'New' | 'Update' | 'Unchanged'; existing?: Product; next: Product }>;
    errors: Array<{ row: number; sku: string; name: string; reason: string }>;
  } | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeletingId, setIsDeletingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [autoCodeUsedNextNum, setAutoCodeUsedNextNum] = useState<number | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>("Women's Clothing");
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [centralSearchQuery, setCentralSearchQuery] = useState('');
  const [selectedCentralProduct, setSelectedCentralProduct] = useState<Product | null>(null);
  const [linkLocationId, setLinkLocationId] = useState<'office' | 'showroom'>('showroom');
  const [linkStockQty, setLinkStockQty] = useState<number>(10);
  const [linkNotes, setLinkNotes] = useState('');
  const [isLinkingLocation, setIsLinkingLocation] = useState(false);
  const [variationGroup, setVariationGroup] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState<number | ''>('');
  const [offer, setOffer] = useState<number | ''>('');
  const [discountEnabled, setDiscountEnabled] = useState<boolean>(true);
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [discountValue, setDiscountValue] = useState<number | ''>('');
  const [discountStartAt, setDiscountStartAt] = useState<string>('');
  const [discountEndAt, setDiscountEndAt] = useState<string>('');
  const [buyingPrice, setBuyingPrice] = useState<number | ''>('');
  const [supplier, setSupplier] = useState('');
  const [showOnWebsite, setShowOnWebsite] = useState(true);
  const [stock, setStock] = useState<number>(30);
  const [stitching, setStitching] = useState<'Stitched' | 'Unstitched'>('Stitched');
  const [fabric, setFabric] = useState('Cotton');
  const [printType, setPrintType] = useState('Block-Print');
  const [selectedSizes, setSelectedSizes] = useState<string[]>(['38', '40', '42']);
  const [image, setImage] = useState('');
  const [hoverImage, setHoverImage] = useState('');
  const [galleryItems, setGalleryItems] = useState<ProductGalleryItem[]>([]);
  const [dualPreviewHovered, setDualPreviewHovered] = useState(false);
  const [status, setStatus] = useState<'Active' | 'Draft' | 'Out of stock' | 'Inactive'>('Active');

  const [designs, setDesigns] = useState<{ designName: string; quantity: number }[]>([
    { designName: 'Screen Print', quantity: 15 },
    { designName: 'Block Print', quantity: 15 },
  ]);

  // 8 Core Categories + Any User-Added Categories from Categories Management
  const categories = useMemo<string[]>(() => {
    if (dynamicCategories && dynamicCategories.length > 0) {
      const activeNames = [...dynamicCategories]
        .filter((c) => c.isActive !== false)
        .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
        .map((c) => c.name.trim())
        .filter(Boolean);
      if (activeNames.length > 0) {
        return Array.from(new Set(activeNames));
      }
    }
    return [...OFFICIAL_CATEGORIES];
  }, [dynamicCategories]);

  const formCategoryOptions = useMemo<string[]>(() => {
    if (editingId && category && !categories.includes(category)) {
      return [...categories, category];
    }
    return categories;
  }, [categories, editingId, category]);

  const handleToggleProductStatus = async (p: Product) => {
    const nextStatus = p.status === 'Active' ? 'Inactive' : 'Active';
    await onSaveProduct({
      ...p,
      status: nextStatus,
    });
  };

  const handleToggleWebsiteStatus = async (p: Product) => {
    const nextShow = p.showOnWebsite === false ? true : false;
    await onSaveProduct({
      ...p,
      showOnWebsite: nextShow,
    });
    onNotify?.('info', `${p.name} Website status: ${nextShow ? 'ON' : 'OFF'}`);
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
      const matchesStitching =
        stitchingFilter === 'All' || (p.stitching || 'Stitched') === stitchingFilter;
      const matchesStatus =
        statusFilter === 'All'
          ? true
          : statusFilter === 'Active'
          ? p.status === 'Active'
          : statusFilter === 'Inactive'
          ? p.status === 'Inactive' || p.status === 'Draft'
          : p.stock <= 0;
      return matchesSearch && matchesCat && matchesStitching && matchesStatus;
    });
  }, [products, searchTerm, categoryFilter, stitchingFilter, statusFilter]);

  useEffect(() => {
    setPageNumber(1);
  }, [searchTerm, categoryFilter, stitchingFilter, statusFilter, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePageNumber = Math.min(pageNumber, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePageNumber - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, safePageNumber, pageSize]);

  const handleAutoGenerateCode = () => {
    const rule = config?.idSeries?.productCode || { prefix: 'ALV-', padLength: 4, nextNumber: 1001 };
    let seq = Number(rule.nextNumber || 1001);
    const pad = Math.max(2, Number((rule as { padLength?: number; padding?: number }).padLength ?? (rule as { padding?: number }).padding ?? 4));
    const existingCodes = new Set(products.map((p) => (p.sku || '').toUpperCase()));
    let candidate = `${rule.prefix}${String(seq).padStart(pad, '0')}`;
    while (existingCodes.has(candidate.toUpperCase())) {
      seq += 1;
      candidate = `${rule.prefix}${String(seq).padStart(pad, '0')}`;
    }
    setSku(candidate);
    setAutoCodeUsedNextNum(seq + 1);
  };

  const openAddForm = () => {
    setFormError(null);
    setEditingId(null);
    setAutoCodeUsedNextNum(null);
    setName('');
    setCategory(categories[0] || "Women's Clothing");
    setSku('');
    setBarcode('');
    setCentralSearchQuery('');
    setSelectedCentralProduct(null);
    setLinkLocationId('showroom');
    setLinkStockQty(10);
    setLinkNotes('');
    setVariationGroup('');
    setDescription('');
    setPrice('');
    setOffer('');
    setDiscountEnabled(true);
    setDiscountType('fixed');
    setDiscountValue('');
    setDiscountStartAt('');
    setDiscountEndAt('');
    setBuyingPrice('');
    setSupplier(suppliers[0]?.companyName || '');
    setShowOnWebsite(true);
    setStock(0);
    setStitching('Stitched');
    setFabric('Cotton');
    setPrintType('Block-Print');
    setSelectedSizes(['38', '40', '42']);
    setDesigns([]);
    setImage('');
    setHoverImage('');
    setGalleryItems([]);
    setStatus('Active');
    setIsFormOpen(true);
  };

  useEffect(() => {
    if (initialAction === 'add') {
      openAddForm();
    } else {
      setIsFormOpen(false);
    }
  }, [initialAction]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (deleteTarget) {
          setDeleteTarget(null);
        } else if (detailModalProduct) {
          setDetailModalProduct(null);
        } else if (historyModalProduct) {
          setHistoryModalProduct(null);
        } else if (barcodeModalOpen) {
          setBarcodeModalOpen(false);
        } else if (bulkUpdateModalOpen) {
          setBulkUpdateModalOpen(false);
        } else if (variationModalOpen) {
          setVariationModalOpen(false);
        } else if (importDiffPreview) {
          setImportDiffPreview(null);
        } else if (isFormOpen && !isSaving) {
          setIsFormOpen(false);
          if (initialAction === 'add' && onNavigate) {
            onNavigate('product_catalogue');
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    deleteTarget,
    detailModalProduct,
    historyModalProduct,
    barcodeModalOpen,
    bulkUpdateModalOpen,
    variationModalOpen,
    importDiffPreview,
    isFormOpen,
    isSaving,
    initialAction,
    onNavigate,
  ]);

  const openViewDetails = (p: Product) => {
    setDetailModalProduct(p);
  };

  const openProductHistory = (p: Product) => {
    setHistoryModalProduct(p);
  };

  const handleBackNavigation = () => {
    if (isFormOpen) {
      setIsFormOpen(false);
      if (initialAction === 'add' && onNavigate) {
        onNavigate('product_catalogue');
      }
      return;
    }
    setDetailModalProduct(null);
    setHistoryModalProduct(null);
  };

  const openEditForm = (p: Product) => {
    setFormError(null);
    setEditingId(p.id);
    setAutoCodeUsedNextNum(null);
    setName(p.name);
    setCategory(p.category);
    setSku(p.sku);
    setVariationGroup(p.variationGroup || '');
    setDescription(p.description);
    setPrice(p.price);
    setOffer(p.offer);
    setDiscountEnabled(p.discountEnabled !== false);
    if (p.discountType && typeof p.discountValue === 'number' && p.discountValue > 0) {
      setDiscountType(p.discountType);
      setDiscountValue(p.discountValue);
    } else if (p.offer > 0 && p.price > p.offer) {
      setDiscountType('fixed');
      setDiscountValue(Math.round(p.price - p.offer));
    } else {
      setDiscountType('fixed');
      setDiscountValue('');
    }
    setDiscountStartAt(p.discountStartAt ? p.discountStartAt.slice(0, 10) : '');
    setDiscountEndAt(p.discountEndAt ? p.discountEndAt.slice(0, 10) : '');
    setBuyingPrice(p.buyingPrice ?? p.costPrice ?? '');
    setSupplier(p.supplier || '');
    setShowOnWebsite(p.showOnWebsite !== false);
    setStock(p.stock);
    setStitching(p.stitching || 'Stitched');
    setFabric(p.fabric || 'Cotton');
    setPrintType(p.printType || 'Block-Print');
    setImage(p.image);
    const derivedHover =
      p.hoverImage === ''
        ? ''
        : p.hoverImage ||
          (p.galleryImages || []).find((u) => u && u !== p.image) ||
          '';
    setHoverImage(derivedHover);
    if (p.galleryMeta && p.galleryMeta.length > 0) {
      setGalleryItems(p.galleryMeta);
    } else {
      const urls = Array.from(new Set([p.image, derivedHover, ...(p.galleryImages || [])].filter(Boolean)));
      setGalleryItems(
        urls.map((u, idx) => ({
          id: `pgi-${p.id}-${idx}`,
          url: u,
          altText: p.name,
          isMain: idx === 0,
        }))
      );
    }
    setStatus(p.status);
    if (p.sizes && p.sizes.length > 0) {
      setSelectedSizes(p.sizes);
    } else if (p.selectedSizes && p.selectedSizes.length > 0) {
      setSelectedSizes(p.selectedSizes);
    }
    if (p.designs && p.designs.length > 0) {
      setDesigns(p.designs);
    } else {
      setDesigns([
        { designName: 'Screen Print', quantity: Math.round(p.stock * 0.5) },
        { designName: 'Block Print', quantity: Math.round(p.stock * 0.5) },
      ]);
    }
    setIsFormOpen(true);
  };

  const handleAddDesignRow = () => {
    setDesigns([...designs, { designName: 'Floral Print', quantity: 10 }]);
  };

  const handleUpdateDesign = (idx: number, field: 'designName' | 'quantity', val: any) => {
    setDesigns(
      designs.map((d, i) =>
        i === idx ? { ...d, [field]: field === 'quantity' ? Math.max(0, Number(val)) : val } : d
      )
    );
  };

  const handleRemoveDesign = (idx: number) => {
    setDesigns(designs.filter((_, i) => i !== idx));
  };

  const toggleSize = (sz: string) => {
    setSelectedSizes((prev) =>
      prev.includes(sz) ? prev.filter((s) => s !== sz) : [...prev, sz]
    );
  };

  const toggleSelectProduct = (id: number) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleExportProducts = (format: 'json' | 'csv' | 'xlsx') => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const exportRows = products.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      category: p.category,
      fabric: p.fabric || 'Cotton',
      stitching: p.stitching || 'Stitched',
      stock: p.stock ?? 0,
      buyingPrice: p.buyingPrice ?? p.costPrice ?? '',
      price: p.price ?? 0,
      offer: p.offer ?? 0,
      status: p.status,
      showOnWebsite: p.showOnWebsite !== false,
      sizes: Array.isArray(p.sizes) ? p.sizes.join('|') : '38|40|42',
      image: p.image || '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
      description: p.description || '',
    }));

    if (format === 'json') {
      const blob = new Blob([JSON.stringify(products, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `alvina_products_${dateStamp}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } else if (format === 'xlsx') {
      const ws = XLSX.utils.json_to_sheet(exportRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Products');
      XLSX.writeFile(wb, `alvina_products_${dateStamp}.xlsx`);
    } else {
      const ws = XLSX.utils.json_to_sheet(exportRows);
      const csv = XLSX.utils.sheet_to_csv(ws);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `alvina_products_${dateStamp}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
    onNotify?.('success', isBn ? 'প্রোডাক্ট ক্যাটালগ এক্সপোর্ট সম্পন্ন।' : `Products exported as ${format.toUpperCase()}.`);
  };

  const handleImportProductsFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    const isExcel = lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls');
    const reader = new FileReader();

    reader.onload = (ev) => {
      try {
        let parsed: any[] = [];
        if (isExcel) {
          const data = new Uint8Array(ev.target?.result as ArrayBuffer);
          const wb = XLSX.read(data, { type: 'array' });
          const firstSheet = wb.SheetNames[0];
          if (!firstSheet) throw new Error('Empty workbook');
          parsed = XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { defval: '' });
        } else {
          const rawText = String(ev.target?.result || '').trim();
          if (lowerName.endsWith('.json') || rawText.startsWith('[') || rawText.startsWith('{')) {
            const json = JSON.parse(rawText);
            parsed = Array.isArray(json) ? json : json.products || [];
          } else {
            const wb = XLSX.read(rawText, { type: 'string' });
            const firstSheet = wb.SheetNames[0];
            parsed = firstSheet ? XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { defval: '' }) : [];
          }
        }

        if (!Array.isArray(parsed) || parsed.length === 0) {
          throw new Error('No product rows found in file.');
        }

        const errors: Array<{ row: number; sku: string; name: string; reason: string }> = [];
        const incoming: Product[] = [];
        const seenFileSkus = new Set<string>();

        parsed.forEach((item, idx) => {
          const rowNum = idx + 2;
          const rawSku = String(item.sku || item.SKU || item.productCode || item['Product Code'] || '').trim();
          const rawName = String(item.name || item.Name || item['Product Name'] || '').trim();
          const rawPrice = Number(item.price ?? item.Price ?? item['Regular Price'] ?? NaN);
          const rawOffer = Number(item.offer ?? item.Offer ?? item['Discount Price'] ?? 0);
          const rawStock = Number(item.stock ?? item.Stock ?? 0);

          if (!rawName) {
            errors.push({ row: rowNum, sku: rawSku || '—', name: '(Missing)', reason: 'Missing required Product Name' });
            return;
          }
          if (!rawSku) {
            errors.push({ row: rowNum, sku: '(Missing)', name: rawName, reason: 'Missing required SKU / Product Code' });
            return;
          }
          const skuKey = rawSku.toUpperCase();
          if (seenFileSkus.has(skuKey)) {
            errors.push({ row: rowNum, sku: rawSku, name: rawName, reason: 'Duplicate SKU inside uploaded file' });
            return;
          }
          seenFileSkus.add(skuKey);

          if (!Number.isFinite(rawPrice) || rawPrice < 0) {
            errors.push({ row: rowNum, sku: rawSku, name: rawName, reason: 'Invalid regular price (< 0 or non-numeric)' });
            return;
          }
          if (!Number.isFinite(rawStock) || rawStock < 0) {
            errors.push({ row: rowNum, sku: rawSku, name: rawName, reason: 'Invalid stock quantity (< 0 or non-numeric)' });
            return;
          }

          const rawSizes = item.sizes || item.Sizes;
          const parsedSizes = Array.isArray(rawSizes)
            ? rawSizes.map(String)
            : typeof rawSizes === 'string' && rawSizes.trim()
            ? rawSizes.split(/[|,;]+/).map((s) => s.trim()).filter(Boolean)
            : ['38', '40', '42'];

          const rawBuy = item.buyingPrice ?? item.costPrice ?? item['Buying Price'];
          const parsedBuy = rawBuy !== undefined && rawBuy !== '' && Number.isFinite(Number(rawBuy)) ? Number(rawBuy) : undefined;
          const showWebRaw = item.showOnWebsite ?? item['Website Status'];
          const showWeb =
            showWebRaw === false ||
            String(showWebRaw).toLowerCase() === 'false' ||
            String(showWebRaw).toLowerCase() === 'off' ||
            String(showWebRaw).toLowerCase() === 'hidden'
              ? false
              : true;

          incoming.push({
            id: Number(item.id) || Date.now() + idx,
            sku: rawSku,
            name: rawName,
            category: (item.category || item.Category || 'Uncategorized') as ProductCategory,
            description: String(item.description || item.Description || ''),
            price: rawPrice,
            offer: Number.isFinite(rawOffer) && rawOffer >= 0 ? rawOffer : 0,
            buyingPrice: parsedBuy,
            costPrice: parsedBuy,
            stock: rawStock,
            fabric: String(item.fabric || item.Fabric || 'Cotton'),
            stitching: (item.stitching || item.Stitching) === 'Unstitched' ? 'Unstitched' : 'Stitched',
            image: String(item.image || item.Image || '/src/assets/images/fashion_organza_dress_1791729125639.jpg'),
            status: (item.status || item.Status) === 'Inactive' ? 'Inactive' : 'Active',
            showOnWebsite: showWeb,
            sizes: parsedSizes,
          });
        });

        const rows = incoming.map((next) => {
          const existing = products.find(
            (p) => (next.sku && p.sku.toLowerCase() === next.sku.toLowerCase()) || p.id === next.id
          );
          if (!existing) {
            return { sku: next.sku, name: next.name, status: 'New' as const, next };
          }
          const changed =
            existing.name !== next.name ||
            existing.price !== next.price ||
            existing.offer !== next.offer ||
            existing.stock !== next.stock ||
            existing.status !== next.status ||
            existing.showOnWebsite !== next.showOnWebsite;
          return {
            sku: next.sku,
            name: next.name,
            status: changed ? ('Update' as const) : ('Unchanged' as const),
            existing,
            next: { ...existing, ...next, id: existing.id },
          };
        });
        setImportDiffPreview({ incoming, rows, errors });
      } catch {
        onNotify?.('error', isBn ? 'ফাইল পার্স করা যায়নি (সঠিক Excel, CSV বা JSON দিন)।' : 'Failed to parse import file. Use valid Excel (.xlsx), CSV, or JSON.');
      }
    };

    if (isExcel) {
      reader.readAsArrayBuffer(file);
    } else {
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  const confirmImportDiff = async () => {
    if (!importDiffPreview) return;
    const validUpdates = importDiffPreview.rows.filter((r) => r.status !== 'Unchanged');
    if (validUpdates.length === 0) {
      setImportDiffPreview(null);
      return;
    }
    const mergedMap = new Map<number, Product>(products.map((p) => [p.id, p]));
    for (const row of validUpdates) {
      mergedMap.set(row.next.id, row.next);
    }
    const nextList = Array.from(mergedMap.values());
    if (onSaveProductsBatch) {
      onSaveProductsBatch(nextList);
    } else {
      for (const row of validUpdates) {
        await onSaveProduct(row.next);
      }
    }
    onNotify?.('success', isBn ? 'ইমপোর্ট ডাটা সফলভাবে আপডেট হয়েছে।' : `Imported & synced ${validUpdates.length} product(s).`);
    setImportDiffPreview(null);
  };

  const handleBulkApplyUpdate = async () => {
    if (selectedProductIds.length === 0) return;
    const nextList = products.map((p) => {
      if (!selectedProductIds.includes(p.id)) return p;
      return {
        ...p,
        category: (bulkCategory || p.category) as ProductCategory,
        status: (bulkStatus || p.status) as Product['status'],
        showOnWebsite: bulkWebsiteVisible === 'unchanged' ? p.showOnWebsite : bulkWebsiteVisible === 'yes',
      };
    });
    if (onSaveProductsBatch) {
      onSaveProductsBatch(nextList);
    } else {
      for (const p of nextList.filter((x) => selectedProductIds.includes(x.id))) {
        await onSaveProduct(p);
      }
    }
    onNotify?.('success', `${selectedProductIds.length} product(s) updated.`);
    setBulkUpdateModalOpen(false);
    setSelectedProductIds([]);
  };

  const handleBulkAssignVariationImage = async () => {
    if (selectedProductIds.length === 0 || (!variationGroupName.trim() && !variationImageUrl.trim())) return;
    const nextList = products.map((p) => {
      if (!selectedProductIds.includes(p.id)) return p;
      const img = variationImageUrl.trim() || p.image;
      return {
        ...p,
        variationGroup: variationGroupName.trim() || p.variationGroup,
        image: img,
        galleryImages: img ? Array.from(new Set([img, ...(p.galleryImages || [])])) : p.galleryImages,
      };
    });
    if (onSaveProductsBatch) {
      onSaveProductsBatch(nextList);
    } else {
      for (const p of nextList.filter((x) => selectedProductIds.includes(x.id))) {
        await onSaveProduct(p);
      }
    }
    onNotify?.('success', `Variation group/image assigned to ${selectedProductIds.length} product(s).`);
    setVariationModalOpen(false);
    setVariationGroupName('');
    setVariationImageUrl('');
    setSelectedProductIds([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim() || price === '' || Number(price) < 0) {
      setFormError(isBn ? 'সঠিক প্রোডাক্ট নাম ও রেগুলার মূল্য আবশ্যক।' : 'Valid product name and website regular price are required.');
      return;
    }

    const totalDesignStock = designs.reduce((sum, d) => sum + d.quantity, 0);
    const finalStock = totalDesignStock > 0 ? totalDesignStock : Number(stock) || 0;

    const mainGalleryItem = galleryItems.find((g) => g.isMain) || galleryItems[0];
    const primaryImageUrl =
      image.trim() ||
      mainGalleryItem?.url ||
      '/src/assets/images/fashion_organza_dress_1791729125639.jpg';
    const galleryUrls = galleryItems.map((g) => g.url).filter(Boolean);
    const resolvedHoverUrl = hoverImage.trim();
    const mergedGalleryUrls = Array.from(
      new Set([primaryImageUrl, resolvedHoverUrl, ...galleryUrls].filter(Boolean))
    );

    const regPrice = Number(price);
    let finalOfferPrice = offer === '' ? 0 : Number(offer);
    if (discountEnabled && discountValue !== '' && Number(discountValue) > 0 && regPrice > 0) {
      if (discountType === 'percent') {
        const pct = Math.min(95, Math.max(0, Number(discountValue)));
        finalOfferPrice = Math.max(1, Math.round(regPrice - (regPrice * pct) / 100));
      } else {
        finalOfferPrice = Math.max(0, Math.round(regPrice - Number(discountValue)));
      }
    } else if (!discountEnabled) {
      finalOfferPrice = 0;
    }

    const parsedBuying = buyingPrice === '' ? undefined : Number(buyingPrice);

    const newProd: Product = {
      id: editingId ? editingId : Date.now(),
      name: name.trim(),
      slug: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      category,
      sku: sku.trim() || 'ALV-' + (editingId || Date.now()).toString().slice(-4),
      barcode: barcode.trim() || undefined,
      variationGroup: variationGroup.trim() || undefined,
      description:
        description.trim() ||
        `${fabric}, ${printType}. Sizes: ${selectedSizes.join(', ')}`,
      price: regPrice,
      offer: finalOfferPrice > 0 && finalOfferPrice < regPrice ? finalOfferPrice : 0,
      discountType: discountValue !== '' && Number(discountValue) > 0 ? discountType : undefined,
      discountValue: discountValue !== '' && Number(discountValue) > 0 ? Number(discountValue) : undefined,
      discountEnabled,
      discountStartAt: discountStartAt || undefined,
      discountEndAt: discountEndAt || undefined,
      buyingPrice: parsedBuying,
      costPrice: parsedBuying,
      supplier: supplier.trim() || undefined,
      showOnWebsite,
      stock: finalStock,
      image: primaryImageUrl,
      hoverImage: resolvedHoverUrl,
      galleryImages: mergedGalleryUrls.length > 0 ? mergedGalleryUrls : [primaryImageUrl],
      galleryMeta: galleryItems,
      status,
      stitching,
      fabric,
      printType,
      sizes: selectedSizes,
      selectedSizes,
      designs,
    };

    setIsSaving(true);
    try {
      const res = await onSaveProduct(newProd);
      if (res !== false) {
        if (autoCodeUsedNextNum && config?.idSeries && onSaveConfig) {
          onSaveConfig({
            ...config,
            idSeries: {
              ...config.idSeries,
              productCode: {
                ...config.idSeries.productCode,
                nextNumber: autoCodeUsedNextNum,
              },
            },
          });
        }
        setIsFormOpen(false);
        if (initialAction === 'add' && onNavigate) {
          onNavigate('product_catalogue');
        }
      }
    } catch (err) {
      console.error('Error saving product:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProductClick = (p: Product) => {
    setDeleteTarget(p);
  };

  const confirmDeleteProduct = async () => {
    if (!deleteTarget) return;
    setIsDeletingId(deleteTarget.id);
    try {
      await onDeleteProduct(deleteTarget.id);
      if (detailModalProduct?.id === deleteTarget.id) setDetailModalProduct(null);
      if (historyModalProduct?.id === deleteTarget.id) setHistoryModalProduct(null);
      setDeleteTarget(null);
    } finally {
      setIsDeletingId(null);
    }
  };

  const catalogStats = useMemo(() => {
    const totalStock = products.reduce((sum, p) => sum + Number(p.stock || 0), 0);
    const totalSellValue = products.reduce((sum, p) => {
      const unit = p.offer > 0 ? p.offer : p.price;
      return sum + Number(p.stock || 0) * Number(unit || 0);
    }, 0);
    return {
      count: products.length,
      totalStock,
      totalSellValue,
    };
  }, [products]);

  if (isFormOpen) {
    return (
      <div className="max-w-5xl mx-auto space-y-3.5 text-xs">
        {/* Compact Header Bar matching Screenshot 3 */}
        <div className="px-4 py-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={isSaving}
              onClick={handleBackNavigation}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:border-[#F9A8D4] active:bg-[#FBCFE8] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] transition-colors cursor-pointer disabled:opacity-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isBn ? 'ক্যাটালগে ফিরুন' : 'Back'}</span>
            </button>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[var(--admin-text)] flex items-center gap-2 leading-tight">
                <Package className="w-4 h-4 text-[#EC4899]" />
                <span>
                  {editingId
                    ? isBn ? 'প্রোডাক্ট তথ্য এডিট' : 'Edit Product'
                    : isBn ? 'নতুন প্রোডাক্ট ও স্টক এন্ট্রি' : 'Add Product'}
                </span>
              </h2>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                {isBn
                  ? 'সরাসরি এই পেজ থেকেই নতুন প্রোডাক্ট, সাইজ, ছবি ও স্টক যুক্ত করুন'
                  : 'Create a product to list in your store catalog and manage stock.'}
              </p>
            </div>
          </div>
        </div>

        {formError && (
          <div className="px-3.5 py-2.5 rounded-xl bg-[var(--admin-error-bg)] border border-[var(--admin-border)] text-[var(--admin-error-text)] text-xs font-semibold">
            {formError}
          </div>
        )}

        {/* Step 1: Smart Duplicate-Preventing Central Product Search (BOTH SYSTEM) */}
        {!editingId && (
          <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5 text-[#DB2777]" />
                  <span>
                    {isBn
                      ? 'ধাপ ১: ডুপ্লিকেট এড়াতে সেন্ট্রাল প্রোডাক্ট যাচাই করুন (BOTH SYSTEM)'
                      : 'Step 1: Search Central Products First (Avoid Duplicates)'}
                  </span>
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn
                    ? 'একই পণ্য অন্য লোকেশনে যুক্ত করতে চাইলে নতুন প্রোডাক্ট না বানিয়ে সরাসরি লোকেশন ও স্টক লিংক করুন।'
                    : 'If this product already exists in Dress, Skincare, or Showroom, link a new location stock entry instead of creating a duplicate.'}
                </p>
              </div>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('all_product_analysis')}
                  className="text-[11px] font-bold text-[#DB2777] dark:text-[#F9A8D4] hover:underline cursor-pointer"
                >
                  {isBn ? 'অল প্রোডাক্ট অ্যানালাইসিস দেখুন →' : 'Open All Product Analysis →'}
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={centralSearchQuery}
                onChange={(e) => {
                  setCentralSearchQuery(e.target.value);
                  setSelectedCentralProduct(null);
                }}
                placeholder={
                  isBn
                    ? 'বিদ্যমান নাম, SKU, বারকোড বা সেন্ট্রাল আইডি দিয়ে খুঁজুন...'
                    : 'Search existing Central Product by Name, SKU, Central ID, or Barcode...'
                }
                className="w-full pl-8 pr-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
              />
            </div>

            {centralSearchQuery.trim().length >= 2 && (() => {
              const q = centralSearchQuery.trim().toLowerCase();
              const matches = products
                .filter(
                  (p) =>
                    p.name.toLowerCase().includes(q) ||
                    (p.sku || '').toLowerCase().includes(q) ||
                    (p.centralProductId || '').toLowerCase().includes(q) ||
                    (p.barcode || '').toLowerCase().includes(q)
                )
                .slice(0, 4);
              if (matches.length === 0) {
                return (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                    {isBn
                      ? '✓ কোনো ডুপ্লিকেট মেলেনি — নিচে নতুন সেন্ট্রাল প্রোডাক্ট তৈরি করতে পারেন।'
                      : '✓ No existing Central Product match found — safe to create a new Central Product below.'}
                  </p>
                );
              }
              return (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {matches.map((m) => (
                      <div
                        key={m.id}
                        className="p-2.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[var(--admin-text)] truncate">{m.name}</div>
                          <div className="text-[10.5px] text-[var(--admin-text-muted)] font-mono tabular-nums">
                            {m.centralProductId || `ALV-CP-${m.id}`} · {m.sku} · Stock: {m.stock}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedCentralProduct(m)}
                          className="shrink-0 px-2.5 py-1 rounded-lg bg-[#0F2342] text-white keep-white text-[10.5px] font-bold hover:opacity-90 cursor-pointer"
                        >
                          {isBn ? 'এটি ব্যবহার করুন' : 'Use Existing'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {selectedCentralProduct && (
              <div className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[#F472B6]/50 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#DB2777]" />
                    <span>
                      Link Location Stock to: {selectedCentralProduct.name} ({selectedCentralProduct.sku})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCentralProduct(null)}
                    className="text-[11px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                  <div>
                    <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">
                      Destination Location
                    </label>
                    <select
                      value={linkLocationId}
                      onChange={(e) => setLinkLocationId(e.target.value === 'office' ? 'office' : 'showroom')}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
                    >
                      <option value="showroom">Flagship Showroom</option>
                      <option value="office">Central Office Warehouse</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">
                      Opening / Add Qty
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={linkStockQty}
                      onChange={(e) => setLinkStockQty(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-mono tabular-nums text-[var(--admin-text)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">
                      Notes (Optional)
                    </label>
                    <input
                      value={linkNotes}
                      onChange={(e) => setLinkNotes(e.target.value)}
                      placeholder="Location entry note..."
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={isLinkingLocation}
                    onClick={async () => {
                      setIsLinkingLocation(true);
                      const res = await linkCentralLocationEntry({
                        productId: selectedCentralProduct.id,
                        locationId: linkLocationId,
                        addStockQty: linkStockQty,
                        notes: linkNotes,
                      });
                      setIsLinkingLocation(false);
                      if (res.ok) {
                        onNotify?.(
                          'success',
                          `Linked ${selectedCentralProduct.name} to ${linkLocationId === 'showroom' ? 'Flagship Showroom' : 'Central Office'} (+${linkStockQty} units).`
                        );
                        setSelectedCentralProduct(null);
                        onRefresh?.();
                      } else {
                        onNotify?.('error', res.error || 'Failed to link location stock.');
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0F2342] text-white keep-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isLinkingLocation ? 'Linking...' : 'Link Location & Stock'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2-Column Add Product Form matching Screenshot 3 */}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
          {/* LEFT COLUMN (8 Cols): Product Basics, Pricing, Inventory & Sizes, Gallery */}
          <div className="lg:col-span-8 space-y-3.5">
            {/* Card 1: Product Basics */}
            <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
              <div className="pb-2 border-b border-[var(--admin-border)]">
                <h3 className="text-xs font-bold text-[var(--admin-text)]">
                  {isBn ? 'প্রোডাক্টের মূল তথ্য' : 'Product Basics'}
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn ? 'পণ্যের নাম, কোড ও বিবরণ দিন' : 'Provide essential details for this item.'}
                </p>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--admin-text)] mb-1 font-semibold">
                  {isBn ? 'প্রোডাক্টের নাম *' : 'Product Name *'}
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter product name"
                  className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] text-[var(--admin-text)] font-semibold">
                      {isBn ? 'প্রোডাক্ট কোড / SKU' : 'Product Code / SKU'}
                    </label>
                    <button
                      type="button"
                      onClick={handleAutoGenerateCode}
                      className="text-[11px] font-bold text-[#DB2777] dark:text-[#F9A8D4] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      title="Auto Generate Product Code"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>{isBn ? 'অটো জেনারেট' : 'Generate SKU'}</span>
                    </button>
                  </div>
                  <input
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="e.g. ALV-1001"
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] font-mono outline-none focus:border-[#F472B6]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--admin-text)] mb-1 font-semibold">
                    {isBn ? 'বারকোড / QR আইডি' : 'Barcode / QR ID (Optional)'}
                  </label>
                  <input
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="e.g. 8901234567890"
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] font-mono outline-none focus:border-[#F472B6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-[var(--admin-text)] mb-1 font-semibold">
                    {isBn ? 'ফেব্রিক' : 'Fabric'}
                  </label>
                  <select
                    value={fabric}
                    onChange={(e) => setFabric(e.target.value)}
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
                  >
                    <option value="Cotton">Cotton</option>
                    <option value="Lawn">Lawn</option>
                    <option value="Khadi-Cotton">Khadi Cotton</option>
                    <option value="Linen">Linen</option>
                    <option value="Muslin">Muslin</option>
                    <option value="Silk">Silk</option>
                    <option value="Georgette">Georgette</option>
                    <option value="Organza">Organza</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-[var(--admin-text)] mb-1 font-semibold">
                    {isBn ? 'প্রিন্ট টাইপ' : 'Print Type'}
                  </label>
                  <select
                    value={printType}
                    onChange={(e) => setPrintType(e.target.value)}
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
                  >
                    <option value="Block-Print">Block-Print</option>
                    <option value="Screen-Print">Screen-Print</option>
                    <option value="Digital-Print">Digital-Print</option>
                    <option value="Floral-Print">Floral-Print</option>
                    <option value="Embroidery">Embroidery</option>
                    <option value="Plain">Plain</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--admin-text)] mb-1 font-semibold">
                  {isBn ? 'বিবরণ' : 'Description'}
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={isBn ? 'প্রোডাক্টের বিস্তারিত বিবরণ লিখুন...' : 'Enter product details, care instructions, or specifications...'}
                  className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
                />
              </div>
            </div>

            {/* Card 2: Pricing & Automatic Discount */}
            <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
              <div className="pb-2 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-[var(--admin-text)]">
                    {isBn ? 'মূল্য ও অটো ডিসকাউন্ট ব্যাজ' : 'Pricing & Discount'}
                  </h3>
                  <p className="text-[11px] text-[var(--admin-text-muted)]">
                    {isBn ? 'ক্রয় মূল্য, বিক্রয় মূল্য এবং শতাংশ বা ফিক্সড ডিসকাউন্ট নির্ধারণ করুন' : 'Manage pricing, active discounts, and automatic website discount badges.'}
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--admin-text)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={discountEnabled}
                    onChange={(e) => setDiscountEnabled(e.target.checked)}
                    className="accent-[#EC4899] rounded"
                  />
                  <span>{isBn ? 'ডিসকাউন্ট সক্রিয়' : 'Discount Active'}</span>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-[var(--admin-text)] mb-1 font-semibold">
                    {isBn ? 'ক্রয় মূল্য (৳)' : 'Buying Price (৳)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={buyingPrice}
                    onChange={(e) => setBuyingPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="0.00"
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] font-mono outline-none focus:border-[#F472B6]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--admin-text)] mb-1 font-semibold">
                    {isBn ? 'রেগুলার মূল্য (৳) *' : 'Website Regular Price (৳) *'}
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={price}
                    onChange={(e) => {
                      const nextReg = e.target.value === '' ? '' : Number(e.target.value);
                      setPrice(nextReg);
                      if (typeof nextReg === 'number' && discountEnabled && discountValue !== '' && Number(discountValue) > 0) {
                        const computed =
                          discountType === 'percent'
                            ? Math.max(1, Math.round(nextReg - (nextReg * Math.min(95, Number(discountValue))) / 100))
                            : Math.max(0, Math.round(nextReg - Number(discountValue)));
                        setOffer(computed < nextReg ? computed : '');
                      }
                    }}
                    placeholder="0.00"
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] font-mono outline-none focus:border-[#F472B6]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--admin-text)] mb-1 font-semibold">
                    {isBn ? 'ডিসকাউন্ট মূল্য (৳)' : 'Website Discount Price (৳)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={!discountEnabled}
                    value={offer}
                    onChange={(e) => {
                      const nextOffer = e.target.value === '' ? '' : Number(e.target.value);
                      setOffer(nextOffer);
                      if (typeof price === 'number' && price > 0 && typeof nextOffer === 'number' && nextOffer > 0 && nextOffer < price) {
                        setDiscountType('fixed');
                        setDiscountValue(Math.round(price - nextOffer));
                      } else if (nextOffer === '' || nextOffer === 0) {
                        setDiscountValue('');
                      }
                    }}
                    placeholder="0.00"
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] font-mono outline-none focus:border-[#F472B6] disabled:opacity-50"
                  />
                </div>
              </div>

              {discountEnabled && (
                <div className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                    <div>
                      <label className="block text-[10.5px] text-[var(--admin-text)] mb-1 font-semibold">
                        {isBn ? 'ডিসকাউন্ট ধরন' : 'Discount Type'}
                      </label>
                      <select
                        value={discountType}
                        onChange={(e) => {
                          const nextType = e.target.value === 'percent' ? 'percent' : 'fixed';
                          setDiscountType(nextType);
                          if (typeof price === 'number' && price > 0 && discountValue !== '' && Number(discountValue) > 0) {
                            const computed =
                              nextType === 'percent'
                                ? Math.max(1, Math.round(price - (price * Math.min(95, Number(discountValue))) / 100))
                                : Math.max(0, Math.round(price - Number(discountValue)));
                            setOffer(computed < price ? computed : '');
                          }
                        }}
                        className="w-full px-2.5 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg text-[11px] text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
                      >
                        <option value="percent">{isBn ? 'শতাংশ (%)' : 'Percentage (%)'}</option>
                        <option value="fixed">{isBn ? 'ফিক্সড টাকা (৳)' : 'Fixed Amount (৳)'}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10.5px] text-[var(--admin-text)] mb-1 font-semibold">
                        {discountType === 'percent'
                          ? isBn ? 'ছাড়ের হার (%)' : 'Discount (%)'
                          : isBn ? 'ছাড়ের পরিমাণ (৳)' : 'Discount (৳)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={discountType === 'percent' ? 95 : undefined}
                        value={discountValue}
                        onChange={(e) => {
                          const nextVal = e.target.value === '' ? '' : Math.max(0, Number(e.target.value));
                          setDiscountValue(nextVal);
                          if (typeof price === 'number' && price > 0 && typeof nextVal === 'number' && nextVal > 0) {
                            const computed =
                              discountType === 'percent'
                                ? Math.max(1, Math.round(price - (price * Math.min(95, nextVal)) / 100))
                                : Math.max(0, Math.round(price - nextVal));
                            setOffer(computed < price ? computed : '');
                          } else {
                            setOffer('');
                          }
                        }}
                        placeholder={discountType === 'percent' ? 'e.g. 20' : 'e.g. 300'}
                        className="w-full px-2.5 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg text-[11px] text-[var(--admin-text)] font-mono outline-none focus:border-[#F472B6]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10.5px] text-[var(--admin-text)] mb-1 font-semibold">
                        {isBn ? 'শুরুর তারিখ (ঐচ্ছিক)' : 'Start Date (Optional)'}
                      </label>
                      <input
                        type="date"
                        value={discountStartAt}
                        onChange={(e) => setDiscountStartAt(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg text-[11px] text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10.5px] text-[var(--admin-text)] mb-1 font-semibold">
                        {isBn ? 'শেষের তারিখ (ঐচ্ছিক)' : 'End Date (Optional)'}
                      </label>
                      <input
                        type="date"
                        value={discountEndAt}
                        onChange={(e) => setDiscountEndAt(e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg text-[11px] text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
                      />
                    </div>
                  </div>
                  {typeof price === 'number' && price > 0 && typeof offer === 'number' && offer > 0 && offer < price && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1">
                      <span className="text-[var(--admin-text-muted)]">
                        {isBn ? 'ওয়েবসাইট কার্ড প্রিভিউ:' : 'Website Badge Preview:'}
                      </span>
                      <div className="flex items-center gap-2 font-mono tabular-nums">
                        <span className="px-2 py-0.5 rounded bg-[#C86D7E] text-white font-bold text-[10px]">
                          {discountType === 'fixed'
                            ? `৳${Math.round(price - offer).toLocaleString('en-US')} OFF`
                            : `${Math.round(((price - offer) / price) * 100)}% OFF`}
                        </span>
                        <span className="font-bold text-[var(--admin-text)]">৳{offer.toLocaleString('en-US')}</span>
                        <span className="line-through text-[var(--admin-text-muted)]">৳{price.toLocaleString('en-US')}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Card 3: Inventory & Sizes */}
            <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
              <div className="pb-2 border-b border-[var(--admin-border)]">
                <h3 className="text-xs font-bold text-[var(--admin-text)]">
                  {isBn ? 'ইনভেন্টরি ও সাইজ' : 'Inventory & Sizes'}
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn ? 'স্টক সংখ্যা, ডিজাইন ব্রেকডাউন ও সাইজ' : 'Configure stock counts, design pieces, and numeric sizes.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block text-[11px] text-[var(--admin-text)] mb-1 font-semibold">
                    {isBn ? 'মোট প্রোডাক্ট স্টক সংখ্যা *' : 'Stock Qty *'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      required
                      value={stock}
                      onChange={(e) => setStock(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      placeholder="50"
                      className="flex-1 px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-sm text-[var(--admin-text)] font-bold font-mono tabular-nums focus:border-[#F472B6] outline-none"
                    />
                    <span className="text-[11px] font-semibold text-[var(--admin-text-muted)] font-mono">
                      {isBn ? 'পিস' : 'pcs'}
                    </span>
                  </div>
                </div>

                <div className="text-right sm:text-left">
                  <span className="inline-flex items-center text-[10.5px] text-[#831843] dark:text-[#FCE7F3] font-semibold bg-[#FDF2F8] dark:bg-[#F472B6]/15 px-2.5 py-1 rounded-lg border border-[#F9A8D4] dark:border-[#F472B6]/40">
                    {isBn ? 'প্লাস সাইজ (৫০-৫৬): +৳১৫০' : 'Plus Size (50-56): +৳150'}
                  </span>
                </div>
              </div>

              {/* Numeric Sizes 36-56 */}
              <div>
                <label className="block text-[11px] text-[var(--admin-text)] mb-1.5 font-semibold">
                  {isBn ? 'সাইজ নির্বাচন (৩৬-৫৬) *' : 'Select Sizes (36-56) *'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_SIZES.map((sz) => {
                    const isSelected = selectedSizes.includes(sz);
                    const isPlus = parseInt(sz, 10) >= 50;
                    return (
                      <button
                        key={sz}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => toggleSize(sz)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold transition-all border cursor-pointer ${
                          isSelected
                            ? 'bg-[#0F2342] text-white keep-white border-[#0F2342] shadow-sm ring-2 ring-[#0F2342]/25'
                            : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-[var(--admin-border)] hover:border-[var(--admin-accent)] hover:text-[var(--admin-text)]'
                        }`}
                      >
                        {isSelected ? '✓ ' : ''}
                        {sz} {isPlus ? '(+৳150)' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Design Breakdown */}
              <div className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#EC4899]" />
                    <span>{isBn ? 'ডিজাইনভিত্তিক পিস হিসাব (ঐচ্ছিক)' : 'Design Breakdown (Optional)'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleAddDesignRow}
                    className="text-[11px] text-[#DB2777] dark:text-[#F9A8D4] hover:underline flex items-center gap-1 font-bold cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{isBn ? 'ডিজাইন রো যোগ' : 'Add Design Row'}</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  {designs.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        value={row.designName}
                        onChange={(e) => handleUpdateDesign(idx, 'designName', e.target.value)}
                        placeholder={isBn ? 'স্ক্রিন প্রিন্ট / ব্লক প্রিন্ট' : 'Screen Print / Block Print'}
                        className="flex-1 px-2.5 py-1 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] text-xs outline-none focus:border-[#F472B6]"
                      />
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          value={row.quantity}
                          onChange={(e) => handleUpdateDesign(idx, 'quantity', e.target.value)}
                          className="w-18 px-2 py-1 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] font-mono text-xs outline-none focus:border-[#F472B6]"
                        />
                        <span className="text-[var(--admin-text-muted)] text-[11px]">{isBn ? 'পিস' : 'pcs'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveDesign(idx)}
                        className="p-1 rounded text-[var(--admin-text-muted)] hover:text-[#EC4899] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Card 4: Primary, Secondary Hover & Additional Gallery Images */}
            <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
              <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-[var(--admin-text)]">
                      {isBn
                        ? 'প্রোডাক্ট ইমেজ (প্রাইমারি + সেকেন্ডারি / হোভার ২য় ছবি)'
                        : 'Product Images (Primary + Secondary / Hover Image)'}
                    </h4>
                    <p className="text-[11px] text-[var(--admin-text-muted)]">
                      {isBn
                        ? 'ওয়েবসাইটে কার্ডের উপর মাউস রাখলে বা মোবাইলে ট্যাপ/স্লাইড করলে ২য় ছবিটি প্রদর্শিত হবে।'
                        : 'Primary image displays by default. Secondary image reveals on desktop hover and mobile tap/swipe.'}
                    </p>
                  </div>
                  {(image || hoverImage) && (
                    <div
                      onMouseEnter={() => setDualPreviewHovered(true)}
                      onMouseLeave={() => setDualPreviewHovered(false)}
                      className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px] font-semibold text-[var(--admin-text)] cursor-pointer select-none"
                    >
                      <img
                        src={(dualPreviewHovered && hoverImage ? hoverImage : image || hoverImage) || '/src/assets/images/fashion_organza_dress_1791729125639.jpg'}
                        alt="Hover Preview"
                        className="w-7 h-7 rounded object-cover border border-[var(--admin-border)]"
                      />
                      <span>
                        {dualPreviewHovered && hoverImage
                          ? isBn ? 'হোভার ২য় ছবি' : 'Hover 2nd Active'
                          : isBn ? 'হোভার প্রিভিউ' : 'Hover to Test Swap'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Photo 1: Primary */}
                  <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[var(--admin-text)]">
                        {isBn ? '১. প্রাইমারি প্রোডাক্ট ছবি' : '1. Primary Product Image'}
                      </span>
                      <div className="flex items-center gap-2">
                        {image && (
                          <button
                            type="button"
                            onClick={() => {
                              const removedUrl = image;
                              setImage('');
                              setGalleryItems((prev) => prev.filter((it) => it.url !== removedUrl));
                            }}
                            className="text-[10px] font-bold text-red-500 hover:underline cursor-pointer"
                          >
                            {isBn ? 'মুছুন' : 'Remove'}
                          </button>
                        )}
                        <label className="text-[10px] font-bold text-[#DB2777] dark:text-[#F9A8D4] hover:underline cursor-pointer">
                          {image ? (isBn ? 'পরিবর্তন' : 'Replace') : (isBn ? 'আপলোড' : 'Upload File')}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/*"
                            className="hidden"
                            onChange={async (ev) => {
                              const f = ev.target.files?.[0];
                              if (!f) return;
                              const res = await processAndValidateMediaFile(f, 'Products', 'Alvina Admin', lang);
                              if (res.record) {
                                const url = res.record.storagePath;
                                setImage(url);
                                setGalleryItems((prev) => [
                                  { id: `pgi-${Date.now()}-1`, mediaId: res.record!.id, url, altText: name || 'Main Photo', isMain: true },
                                  ...prev.filter((it) => it.url !== url).map((it) => ({ ...it, isMain: false })),
                                ]);
                              } else if (res.error) {
                                onNotify?.('error', res.error);
                              }
                              ev.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {image ? (
                        <img src={image} alt="Primary" className="w-12 h-14 rounded-lg object-cover border border-[var(--admin-border)] shrink-0" />
                      ) : (
                        <div className="w-12 h-14 rounded-lg border border-dashed border-[var(--admin-border)] flex items-center justify-center text-[10px] text-[var(--admin-text-muted)] shrink-0">
                          1st
                        </div>
                      )}
                      <input
                        type="text"
                        value={image}
                        onChange={(e) => setImage(e.target.value)}
                        placeholder={isBn ? '১ম ছবির URL বা আপলোড করুন' : 'Primary image URL or upload file'}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
                      />
                    </div>
                  </div>

                  {/* Photo 2: Secondary / Hover Reveal (Optional) */}
                  <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[var(--admin-text)]">
                        {isBn ? '২. সেকেন্ডারি / হোভার ছবি (ঐচ্ছিক)' : '2. Secondary / Hover Image (Optional)'}
                      </span>
                      <div className="flex items-center gap-2">
                        {hoverImage && (
                          <button
                            type="button"
                            onClick={() => {
                              const removedUrl = hoverImage;
                              setHoverImage('');
                              setGalleryItems((prev) => prev.filter((it) => it.url !== removedUrl));
                            }}
                            className="text-[10px] font-bold text-red-500 hover:underline cursor-pointer"
                          >
                            {isBn ? 'মুছুন' : 'Remove'}
                          </button>
                        )}
                        <label className="text-[10px] font-bold text-[#DB2777] dark:text-[#F9A8D4] hover:underline cursor-pointer">
                          {hoverImage ? (isBn ? 'পরিবর্তন' : 'Replace') : (isBn ? 'আপলোড' : 'Upload File')}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/*"
                            className="hidden"
                            onChange={async (ev) => {
                              const f = ev.target.files?.[0];
                              if (!f) return;
                              const res = await processAndValidateMediaFile(f, 'Products', 'Alvina Admin', lang);
                              if (res.record) {
                                const url = res.record.storagePath;
                                setHoverImage(url);
                                setGalleryItems((prev) => {
                                  const exists = prev.some((it) => it.url === url);
                                  if (exists) return prev;
                                  return [
                                    ...prev,
                                    { id: `pgi-${Date.now()}-2`, mediaId: res.record!.id, url, altText: `${name || 'Product'} Hover`, isMain: prev.length === 0 && !image },
                                  ];
                                });
                              } else if (res.error) {
                                onNotify?.('error', res.error);
                              }
                              ev.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {hoverImage ? (
                        <img src={hoverImage} alt="Hover 2nd" className="w-12 h-14 rounded-lg object-cover border border-[var(--admin-border)] shrink-0" />
                      ) : (
                        <div className="w-12 h-14 rounded-lg border border-dashed border-[var(--admin-border)] flex items-center justify-center text-[10px] text-[var(--admin-text-muted)] shrink-0">
                          2nd
                        </div>
                      )}
                      <input
                        type="text"
                        value={hoverImage}
                        onChange={(e) => setHoverImage(e.target.value)}
                        placeholder={isBn ? '২য় ছবির URL বা আপলোড করুন' : 'Secondary hover image URL or upload file'}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-bold text-[var(--admin-text)] mb-1.5">
                  {isBn ? '৩. অতিরিক্ত প্রোডাক্ট গ্যালারি ছবি' : '3. Additional Product Gallery Images'}
                </p>
                <ProductGalleryEditor
                  items={galleryItems}
                  lang={lang}
                  onChange={(nextItems) => {
                    setGalleryItems(nextItems);
                    const main = nextItems.find((it) => it.isMain) || nextItems[0];
                    setImage(main ? main.url : '');
                  }}
                />
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (4 Cols): Product Mode, Status, Organization, Save Actions */}
          <div className="lg:col-span-4 space-y-3.5">
            {/* Right Card 1: Product Mode & Status */}
            <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
              <div className="pb-2 border-b border-[var(--admin-border)]">
                <h3 className="text-xs font-bold text-[var(--admin-text)]">
                  {isBn ? 'প্রোডাক্ট মোড ও স্ট্যাটাস' : 'Product Mode & Status'}
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn ? 'স্টিচিং মডেল ও স্ট্যাটাস নির্বাচন করুন' : 'Choose listing model & storefront availability.'}
                </p>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--admin-text)] font-semibold mb-1.5">
                  {isBn ? 'ড্রেস স্টিচিং ধরন *' : 'Stitching Type *'}
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <button
                    type="button"
                    aria-pressed={stitching === 'Stitched'}
                    onClick={() => setStitching('Stitched')}
                    className={`py-2 rounded-md text-[11px] font-bold transition-all border cursor-pointer ${
                      stitching === 'Stitched'
                        ? 'bg-[#0F2342] text-white keep-white border-[#0F2342] shadow-sm'
                        : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                    }`}
                  >
                    {stitching === 'Stitched' ? '✓ ' : ''}
                    {isBn ? 'স্টিচড' : 'Stitched'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={stitching === 'Unstitched'}
                    onClick={() => setStitching('Unstitched')}
                    className={`py-2 rounded-md text-[11px] font-bold transition-all border cursor-pointer ${
                      stitching === 'Unstitched'
                        ? 'bg-[#0F2342] text-white keep-white border-[#0F2342] shadow-sm'
                        : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                    }`}
                  >
                    {stitching === 'Unstitched' ? '✓ ' : ''}
                    {isBn ? 'আনস্টিচড' : 'Unstitched'}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--admin-text)] font-semibold mb-1.5">
                  {isBn ? 'প্রোডাক্ট স্ট্যাটাস *' : 'Product Status *'}
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <button
                    type="button"
                    aria-pressed={status === 'Active'}
                    onClick={() => setStatus('Active')}
                    className={`py-2 rounded-md text-[11px] font-bold transition-all border cursor-pointer ${
                      status === 'Active'
                        ? 'bg-emerald-700 text-white keep-white border-emerald-800 shadow-sm'
                        : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                    }`}
                  >
                    {status === 'Active' ? '✓ ' : ''}
                    {isBn ? 'সক্রিয়' : 'Active'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={status === 'Inactive' || status === 'Draft'}
                    onClick={() => setStatus('Inactive')}
                    className={`py-2 rounded-md text-[11px] font-bold transition-all border cursor-pointer ${
                      status === 'Inactive' || status === 'Draft'
                        ? 'bg-rose-700 text-white keep-white border-rose-800 shadow-sm'
                        : 'border-transparent text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                    }`}
                  >
                    {status === 'Inactive' || status === 'Draft' ? '✓ ' : ''}
                    {isBn ? 'নিষ্ক্রিয়' : 'Inactive'}
                  </button>
                </div>
              </div>

              <label className="w-full flex items-center justify-between px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg cursor-pointer hover:border-[#F9A8D4]">
                <span className="flex items-center gap-2 text-[11px] text-[var(--admin-text)] font-semibold">
                  <Globe className="w-3.5 h-3.5 text-[#EC4899]" />
                  <span>{isBn ? 'ওয়েবসাইটে প্রদর্শন করুন' : 'Show on Website'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={showOnWebsite}
                  onChange={(e) => setShowOnWebsite(e.target.checked)}
                  className="w-4 h-4 accent-[#EC4899]"
                />
              </label>
            </div>

            {/* Right Card 2: Organization */}
            <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
              <div className="pb-2 border-b border-[var(--admin-border)]">
                <h3 className="text-xs font-bold text-[var(--admin-text)]">
                  {isBn ? 'ক্যাটাগরি ও সাপ্লায়ার' : 'Organization'}
                </h3>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--admin-text)] mb-1 font-semibold">
                  {isBn ? 'ক্যাটাগরি' : 'Primary Category'}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
                >
                  {formCategoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[var(--admin-text)] mb-1 font-semibold">
                  {isBn ? 'সাপ্লায়ার' : 'Supplier'}
                </label>
                {suppliers.length > 0 ? (
                  <select
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
                  >
                    <option value="">{isBn ? 'ইন-হাউজ / সরাসরি' : 'In-house / Direct'}</option>
                    {suppliers.map((sup) => (
                      <option key={sup.id} value={sup.companyName}>
                        {sup.companyName}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    placeholder={isBn ? 'সাপ্লায়ার প্রতিষ্ঠানের নাম' : 'Supplier Company Name'}
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
                  />
                )}
              </div>
            </div>

            {/* Right Card 3: Save & Cancel Actions */}
            <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-2 px-4 rounded-lg bg-[#FBCFE8] text-[#831843] border border-[#F472B6] hover:bg-[#F9A8D4] active:bg-[#F472B6] active:text-white dark:bg-[#F472B6]/25 dark:text-[#FCE7F3] dark:hover:bg-[#F472B6]/40 font-bold transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isSaving && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {isSaving
                    ? isBn ? 'সংরক্ষণ করা হচ্ছে...' : 'Saving...'
                    : editingId
                    ? isBn ? 'আপডেট সেভ করুন' : 'Save Changes'
                    : isBn ? 'প্রোডাক্ট সংরক্ষণ করুন' : 'Save Product'}
                </span>
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleBackNavigation}
                className="w-full py-1.5 px-4 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)] hover:bg-[#FDF2F8] hover:border-[#F9A8D4] disabled:opacity-50 font-semibold cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Database Error Banner */}
      {dbError && (
        <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] flex items-start justify-between gap-3 text-xs animate-in fade-in">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#EC4899] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-xs text-[var(--admin-text)]">
                {isBn ? 'ডাটাবেজ কানেকশন বা পলিসি সমস্যা' : 'Database Connection Error'}
              </p>
              <p className="text-[11px] opacity-90 mt-0.5 leading-relaxed">{dbError}</p>
            </div>
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:border-[#F9A8D4] text-[var(--admin-text)] font-semibold text-[11px] transition-colors shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isBn ? 'পুনরায় চেষ্টা করুন' : 'Retry'}</span>
            </button>
          )}
        </div>
      )}

      {/* Compact Top Bar matching Screenshot 2 */}
      <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-[var(--admin-text)] flex items-center gap-2 leading-tight">
                <Package className="w-4 h-4 text-[#EC4899]" />
                <span>{isBn ? 'প্রোডাক্ট ক্যাটালগ ও ইনভেন্টরি' : 'Products'}</span>
              </h2>
              {isLoading && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FDF2F8] text-[#831843] border border-[#F9A8D4] flex items-center gap-1">
                  <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                  <span>{isBn ? 'সিঙ্ক হচ্ছে...' : 'Syncing...'}</span>
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              {isBn
                ? 'স্টিচড ও আনস্টিচড পোশাক, ৩৬-৫৬ সাইজ এবং স্টক ওয়েবসাইটের সাথে সরাসরি সংযুক্ত'
                : 'Manage your product catalog, stitching variants, sizes (36-56), and inventory'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-auto">
            <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:border-[#F9A8D4] active:bg-[#FBCFE8] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" />
              <span>{isBn ? 'ইমপোর্ট' : 'Import'}</span>
              <input type="file" accept=".xlsx,.xls,.csv,.json" onChange={handleImportProductsFile} className="hidden" />
            </label>
            <button
              type="button"
              onClick={() => handleExportProducts('xlsx')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:border-[#F9A8D4] active:bg-[#FBCFE8] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" />
              <span>{isBn ? 'Excel' : 'Export Excel'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportProducts('csv')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--admin-surface-alt)] hover:bg-[#FDF2F8] hover:border-[#F9A8D4] active:bg-[#FBCFE8] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" />
              <span>{isBn ? 'CSV' : 'Export CSV'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (onNavigate) {
                  onNavigate('add_product');
                }
                openAddForm();
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-[#FBCFE8] text-[#831843] border border-[#F472B6] hover:bg-[#F9A8D4] active:bg-[#F472B6] active:text-white dark:bg-[#F472B6]/25 dark:text-[#FCE7F3] dark:hover:bg-[#F472B6]/40 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 font-bold" />
              <span>{isBn ? 'নতুন প্রোডাক্ট' : 'Add Product'}</span>
            </button>
          </div>
        </div>

        {/* Compact Status & Stitching Filter Tabs matching Screenshot 2 */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { key: 'All', label: isBn ? 'সকল' : 'All', count: products.length },
              { key: 'Active', label: isBn ? 'সক্রিয়' : 'Active', count: products.filter((p) => p.status === 'Active').length },
              { key: 'Inactive', label: isBn ? 'নিষ্ক্রিয়' : 'Inactive', count: products.filter((p) => p.status === 'Inactive' || p.status === 'Draft').length },
              { key: 'Out of stock', label: isBn ? 'স্টক শেষ' : 'Out Of Stock', count: products.filter((p) => p.stock <= 0).length },
            ].map((tab) => {
              const isActive = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key as any)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3] dark:border-[#F472B6]'
                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-transparent hover:bg-[#FDF2F8] hover:text-[var(--admin-text)] hover:border-[#F9A8D4]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-[10px] opacity-85">{tab.count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 bg-[var(--admin-surface-alt)] p-0.5 rounded-lg border border-[var(--admin-border)]">
            {(['All', 'Stitched', 'Unstitched'] as const).map((st) => {
              const isActive = stitchingFilter === st;
              const cnt =
                st === 'All'
                  ? products.length
                  : st === 'Stitched'
                  ? products.filter((p) => p.stitching !== 'Unstitched').length
                  : products.filter((p) => p.stitching === 'Unstitched').length;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStitchingFilter(st)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#FBCFE8] text-[#831843] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3] font-bold'
                      : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[#FDF2F8]'
                  }`}
                >
                  {isBn
                    ? st === 'All'
                      ? 'সকল'
                      : st === 'Stitched'
                      ? 'স্টিচড'
                      : 'আনস্টিচড'
                    : st}{' '}
                  <span className="font-mono text-[10px] opacity-80">{cnt}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact 3-Card Summary Strip matching Screenshot 2 (Products | Stock | Sell Value) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="px-3.5 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] font-medium text-[var(--admin-text-muted)]">
            {isBn ? 'মোট প্রোডাক্ট' : 'Products'}
          </div>
          <div className="text-base font-bold font-mono tabular-nums text-[var(--admin-text)] mt-0.5">
            {catalogStats.count.toLocaleString()}
          </div>
        </div>
        <div className="px-3.5 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] font-medium text-[var(--admin-text-muted)]">
            {isBn ? 'মোট স্টক' : 'Stock'}
          </div>
          <div className="text-base font-bold font-mono tabular-nums text-[var(--admin-text)] mt-0.5">
            {catalogStats.totalStock.toLocaleString()}
          </div>
        </div>
        <div className="px-3.5 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] font-medium text-[var(--admin-text-muted)]">
            {isBn ? 'মোট বিক্রয় মূল্য' : 'Sell Value'}
          </div>
          <div className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
            ৳{catalogStats.totalSellValue.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Compact Search, Filter, Bulk Actions & Layout Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-[220px] max-w-md">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={isBn ? 'নাম বা প্রোডাক্ট কোড...' : 'Search products by SKU or name...'}
              className="w-full pl-8 pr-2.5 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg text-[11px] text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg text-[11px] text-[var(--admin-text)] outline-none focus:border-[#F472B6]"
          >
            <option value="All">{isBn ? 'সকল ক্যাটাগরি' : 'All Categories'}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {selectedProductIds.length > 0 && (
            <>
              <span className="text-[11px] font-bold text-[#831843] dark:text-[#FCE7F3] bg-[#FDF2F8] dark:bg-[#F472B6]/20 border border-[#F9A8D4] px-2 py-1 rounded-lg font-mono">
                {selectedProductIds.length} selected
              </span>
              <button
                type="button"
                onClick={() => setBarcodeModalOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-[#FBCFE8] text-[#831843] border border-[#F472B6] hover:bg-[#F9A8D4] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Barcode className="w-3.5 h-3.5" />
                <span>Print Barcode</span>
              </button>
              <button
                type="button"
                onClick={() => setBulkUpdateModalOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:border-[#F9A8D4] text-[var(--admin-text)] text-[11px] font-semibold cursor-pointer"
              >
                Bulk Update
              </button>
              <button
                type="button"
                onClick={() => setVariationModalOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:border-[#F9A8D4] text-[var(--admin-text)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Variation Image</span>
              </button>
            </>
          )}

          <div className="flex items-center gap-1 bg-[var(--admin-surface)] p-0.5 rounded-lg border border-[var(--admin-border)]">
            <button
              type="button"
              onClick={() => setViewLayout('serial')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                viewLayout === 'serial'
                  ? 'bg-[#FBCFE8] text-[#831843] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[#FDF2F8]'
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" />
              <span>{isBn ? 'তালিকা' : 'Table'}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewLayout('grid')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                viewLayout === 'grid'
                  ? 'bg-[#FBCFE8] text-[#831843] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[#FDF2F8]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{isBn ? 'কার্ড' : 'Cards'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* OPTION 1: Sequential Table View */}
      {viewLayout === 'serial' && (
        <div className="rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-[var(--admin-border)] flex items-center justify-between bg-[var(--admin-surface-alt)]">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[var(--admin-text)] text-xs flex items-center gap-1.5">
                <ListOrdered className="w-3.5 h-3.5 text-[#EC4899]" />
                <span>{isBn ? 'সিরিয়াল প্রোডাক্ট ক্যাটালগ' : 'Product Catalogue'}</span>
              </span>
              <span className="hidden sm:inline text-[11px] text-[var(--admin-text-muted)]">
                · {isBn ? 'প্রোডাক্ট নামে ক্লিক করে বিস্তারিত দেখুন' : 'Click product name for details'}
              </span>
            </div>
            <span className="text-[11px] font-mono text-[var(--admin-text-muted)]">{filteredProducts.length} Items</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)] text-[11px] font-semibold">
                  <th className="py-2 px-2.5 w-14">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={
                          paginatedProducts.length > 0 &&
                          paginatedProducts.every((p) => selectedProductIds.includes(p.id))
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedProductIds(Array.from(new Set([...selectedProductIds, ...paginatedProducts.map((p) => p.id)])));
                          } else {
                            setSelectedProductIds((prev) => prev.filter((id) => !paginatedProducts.some((p) => p.id === id)));
                          }
                        }}
                        className="w-3.5 h-3.5 rounded accent-[#EC4899] cursor-pointer"
                      />
                      <span>{isBn ? 'নং' : 'SL'}</span>
                    </label>
                  </th>
                  <th className="py-2 px-2.5">{isBn ? 'ছবি' : 'Image'}</th>
                  <th className="py-2 px-2.5">{isBn ? 'পণ্যের নাম' : 'Product Name'}</th>
                  <th className="py-2 px-2.5">{isBn ? 'কোড' : 'Code'}</th>
                  <th className="py-2 px-2.5">{isBn ? 'ক্যাটাগরি' : 'Category'}</th>
                  <th className="py-2 px-2.5">{isBn ? 'ফেব্রিক' : 'Fabric'}</th>
                  <th className="py-2 px-2.5 text-center">{isBn ? 'স্টক' : 'Stock'}</th>
                  {canSeeBuyingPrice && <th className="py-2 px-2.5 text-right">{isBn ? 'ক্রয় মূল্য' : 'Buying'}</th>}
                  <th className="py-2 px-2.5 text-right">{isBn ? 'রেগুলার' : 'Regular'}</th>
                  <th className="py-2 px-2.5 text-right">{isBn ? 'বিক্রয়' : 'Selling'}</th>
                  <th className="py-2 px-2.5 text-center">{isBn ? 'সক্রিয়' : 'Active'}</th>
                  <th className="py-2 px-2.5 text-center">{isBn ? 'ওয়েবসাইট' : 'Website'}</th>
                  <th className="py-2 px-2.5 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {paginatedProducts.length === 0 ? (
                  <tr>
                    <td colSpan={canSeeBuyingPrice ? 13 : 12} className="py-8 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো প্রোডাক্ট খুঁজে পাওয়া যায়নি।' : 'No matching products found.'}
                    </td>
                  </tr>
                ) : (
                  paginatedProducts.map((p, index) => {
                    const sellingPrice = p.offer > 0 ? p.offer : p.price;
                    const serialNumber = (safePageNumber - 1) * pageSize + index + 1;
                    const buyPrice = p.buyingPrice ?? p.costPrice ?? 0;
                    const isChecked = selectedProductIds.includes(p.id);
                    const isWebOn = p.showOnWebsite !== false;
                    return (
                      <tr
                        key={p.id}
                        className={`transition-colors hover:bg-[#FDF2F8] dark:hover:bg-[#F472B6]/10 ${
                          isChecked ? 'bg-[#FDF2F8] dark:bg-[#F472B6]/15' : ''
                        }`}
                      >
                        <td className="py-2 px-2.5 font-mono font-bold text-[var(--admin-text)] text-[11px]">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleSelectProduct(p.id)}
                              className="w-3.5 h-3.5 rounded accent-[#EC4899] cursor-pointer"
                            />
                            <span>{serialNumber}</span>
                          </label>
                        </td>

                        <td className="py-2 px-2.5">
                          <div className="w-8 h-8 rounded-lg overflow-hidden bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shrink-0">
                            {p.image ? (
                              <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Package className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" />
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="py-2 px-2.5 max-w-xs">
                          <button
                            type="button"
                            onClick={() => openViewDetails(p)}
                            className="text-left font-bold text-[var(--admin-text)] hover:underline text-xs cursor-pointer transition-colors"
                          >
                            {p.name}
                          </button>
                          {p.variationGroup && (
                            <div className="text-[10px] text-[var(--admin-text-muted)] font-medium">{p.variationGroup}</div>
                          )}
                        </td>

                        <td className="py-2 px-2.5 font-mono text-[11px] text-[var(--admin-soft-text)]">
                          {p.sku}
                        </td>

                        <td className="py-2 px-2.5">
                          <div className="font-semibold text-[var(--admin-text)] text-[11.5px]">{p.category}</div>
                          <div className="text-[10px] text-[var(--admin-text-muted)]">{p.stitching || 'Stitched'}</div>
                        </td>

                        <td className="py-2 px-2.5 max-w-[155px]">
                          <div className="text-[11px] text-[var(--admin-text)]">{p.fabric || 'Cotton'}</div>
                          {p.designs && p.designs.length > 0 && (
                            <div className="text-[10px] text-[var(--admin-text-muted)] truncate">
                              {p.designs.map((d) => `${d.designName}: ${d.quantity}`).join(', ')}
                            </div>
                          )}
                        </td>

                        <td className="py-2 px-2.5 text-center">
                          <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded-full tabular-nums bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                            {p.stock}
                          </span>
                        </td>

                        {canSeeBuyingPrice && (
                          <td className="py-2 px-2.5 text-right font-mono text-[11px] text-[var(--admin-text-muted)] tabular-nums">
                            {buyPrice > 0 ? `৳${buyPrice.toLocaleString()}` : '—'}
                          </td>
                        )}

                        <td className="py-2 px-2.5 text-right font-mono text-[11.5px] text-[var(--admin-text)] tabular-nums">
                          ৳{p.price.toLocaleString()}
                        </td>

                        <td className="py-2 px-2.5 text-right font-mono text-xs font-bold text-[var(--admin-text)] tabular-nums">
                          ৳{sellingPrice.toLocaleString()}
                        </td>

                        <td className="py-2 px-2.5 text-center">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={p.status === 'Active'}
                            onClick={() => handleToggleProductStatus(p)}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                              p.status === 'Active' ? 'bg-[#F472B6]' : 'bg-[var(--admin-border)]'
                            }`}
                            title={p.status === 'Active' ? 'Active' : 'Inactive'}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                p.status === 'Active' ? 'translate-x-4' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </td>

                        <td className="py-2 px-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleWebsiteStatus(p)}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                              isWebOn
                                ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                                : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)]'
                            }`}
                            title={isWebOn ? 'Visible on Public Storefront' : 'Hidden from Public Storefront'}
                          >
                            {isWebOn ? 'ON' : 'OFF'}
                          </button>
                        </td>

                        <td className="py-2 px-2.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openProductHistory(p)}
                              className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-info-text)] hover:text-[#831843] hover:bg-[#FDF2F8] transition-colors cursor-pointer"
                              title="Product History"
                            >
                              <Clock className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditForm(p)}
                              className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-soft-text)] hover:bg-[#FBCFE8] hover:text-[#831843] transition-colors cursor-pointer"
                              title="Edit"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProductClick(p)}
                              disabled={isDeletingId === p.id}
                              className="p-1.5 rounded-lg text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)] transition-colors disabled:opacity-50 cursor-pointer"
                              title="Delete"
                            >
                              {isDeletingId === p.id ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* OPTION 2: Card Grid View */}
      {viewLayout === 'grid' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {paginatedProducts.map((p) => {
            const activePrice = p.offer > 0 ? p.offer : p.price;
            return (
              <div
                key={p.id}
                className="rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[#F472B6] overflow-hidden flex flex-col justify-between transition-all group shadow-sm"
              >
                <div>
                  <div className="aspect-[4/3] bg-[var(--admin-surface-alt)] relative overflow-hidden flex items-center justify-center">
                    {p.image ? (
                      <img
                        src={p.image}
                        alt={p.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <Package className="w-9 h-9 text-[var(--admin-text-muted)]" />
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleProductStatus(p);
                      }}
                      className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-bold transition-all border shadow-sm cursor-pointer ${
                        p.status === 'Active'
                          ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border-[var(--admin-success-border)]'
                          : 'bg-[var(--admin-soft-bg)] text-[var(--admin-text)] border-[var(--admin-border)]'
                      }`}
                    >
                      {isBn
                        ? p.status === 'Active' ? 'সক্রিয়' : 'নিষ্ক্রিয়'
                        : p.status === 'Active' ? 'Active' : 'Inactive'}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleWebsiteStatus(p);
                      }}
                      className={`absolute bottom-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer ${
                        p.showOnWebsite !== false
                          ? 'bg-[#FBCFE8] text-[#831843] border-[#F472B6] dark:bg-[#F472B6]/25 dark:text-[#FCE7F3]'
                          : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-[var(--admin-border)]'
                      }`}
                    >
                      Web: {p.showOnWebsite !== false ? 'ON' : 'OFF'}
                    </button>
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-bold bg-[var(--admin-surface)] text-[var(--admin-soft-text)] border border-[var(--admin-border)]">
                      {p.stitching === 'Unstitched' ? 'Unstitched' : 'Stitched'}
                    </span>
                  </div>

                  <div className="p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[var(--admin-text-muted)]">
                      <span className="font-mono">{p.sku}</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#FDF2F8] dark:bg-[#F472B6]/15 text-[#831843] dark:text-[#FCE7F3] font-semibold">
                        {p.category}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openViewDetails(p)}
                      className="text-left font-bold text-[var(--admin-text)] hover:text-[#DB2777] text-xs line-clamp-2 cursor-pointer"
                    >
                      {p.name}
                    </button>

                    <div className="flex items-baseline gap-2 pt-0.5">
                      <span className="text-sm font-bold text-[var(--admin-text)] font-mono tabular-nums">
                        ৳{activePrice.toLocaleString()}
                      </span>
                      {p.offer > 0 && (
                        <span className="text-[11px] text-[var(--admin-text-muted)] line-through font-mono tabular-nums">
                          ৳{p.price.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-3 py-2 bg-[var(--admin-surface-alt)] border-t border-[var(--admin-border)] flex items-center justify-between">
                  <span className="text-[11px] font-mono text-[var(--admin-text-muted)] tabular-nums">
                    Stock: <b className="text-[var(--admin-text)]">{p.stock} pcs</b>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openProductHistory(p)}
                      className="p-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-info-text)] hover:bg-[#FDF2F8] hover:text-[#831843] transition-colors cursor-pointer"
                      title="History"
                    >
                      <Clock className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(p)}
                      className="p-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[#FBCFE8] hover:text-[#831843] transition-colors cursor-pointer"
                      title="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProductClick(p)}
                      disabled={isDeletingId === p.id}
                      className="p-1.5 rounded-lg text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)] transition-colors disabled:opacity-50 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Bar (15, 30, 50, 100, 150) */}
      {filteredProducts.length > 0 && (
        <div className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 text-[var(--admin-text-muted)]">
            <span>
              Showing{' '}
              <strong className="text-[var(--admin-text)] font-mono">
                {(safePageNumber - 1) * pageSize + 1}–{Math.min(safePageNumber * pageSize, filteredProducts.length)}
              </strong>{' '}
              of <strong className="text-[var(--admin-text)] font-mono">{filteredProducts.length}</strong> products
            </span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value={15}>15 / page</option>
              <option value={30}>30 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
              <option value={150}>150 / page</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePageNumber <= 1}
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] disabled:opacity-35 hover:bg-[#FDF2F8] hover:border-[#F9A8D4] flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <span className="px-2.5 py-1 font-mono text-[var(--admin-soft-text)]">
              Page {safePageNumber} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePageNumber >= totalPages}
              onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
              className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] disabled:opacity-35 hover:bg-[#FDF2F8] hover:border-[#F9A8D4] flex items-center gap-1 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Compact Product Details Popup Modal (.alvina-modal-backdrop) */}
      {detailModalProduct && (
        <div
          onClick={() => setDetailModalProduct(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 alvina-modal-backdrop"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <div>
                <div className="text-[11px] font-mono text-[#DB2777] dark:text-[#F9A8D4]">
                  {detailModalProduct.sku} · {detailModalProduct.category}
                </div>
                <h3 className="text-base font-bold text-[var(--admin-text)]">{detailModalProduct.name}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const p = detailModalProduct;
                    setDetailModalProduct(null);
                    openEditForm(p);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#FBCFE8] text-[#831843] border border-[#F472B6] hover:bg-[#F9A8D4] font-bold cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDetailModalProduct(null)}
                  className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="aspect-[4/5] rounded-xl overflow-hidden bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <img src={detailModalProduct.image} alt={detailModalProduct.name} className="w-full h-full object-cover" />
              </div>
              <div className="sm:col-span-2 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {canSeeBuyingPrice && (
                    <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                      <div className="text-[var(--admin-text-muted)]">Buying Price</div>
                      <div className="font-mono font-bold text-sm mt-0.5">
                        {detailModalProduct.buyingPrice ? `৳${detailModalProduct.buyingPrice.toLocaleString()}` : '—'}
                      </div>
                    </div>
                  )}
                  <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                    <div className="text-[var(--admin-text-muted)]">Regular Price</div>
                    <div className="font-mono font-bold text-sm mt-0.5">৳{detailModalProduct.price.toLocaleString()}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                    <div className="text-[var(--admin-text-muted)]">Selling Price</div>
                    <div className="font-mono font-bold text-sm text-[var(--admin-text)] mt-0.5">
                      ৳{(detailModalProduct.offer > 0 ? detailModalProduct.offer : detailModalProduct.price).toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                  <div><strong>Stock:</strong> {detailModalProduct.stock} pcs · <strong>Status:</strong> {detailModalProduct.status}</div>
                  <div><strong>Fabric:</strong> {detailModalProduct.fabric || 'Cotton'} · <strong>Type:</strong> {detailModalProduct.stitching || 'Stitched'}</div>
                  <div><strong>Website:</strong> {detailModalProduct.showOnWebsite !== false ? 'Visible' : 'Hidden'}</div>
                  <p className="text-[var(--admin-text-muted)] pt-1">{detailModalProduct.description}</p>
                </div>
                {detailModalProduct.sizes && detailModalProduct.sizes.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {detailModalProduct.sizes.map((s) => (
                      <span key={s} className="px-2 py-0.5 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-bold">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compact History Popup Modal (.alvina-modal-backdrop) */}
      {historyModalProduct && (
        <div
          onClick={() => setHistoryModalProduct(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 alvina-modal-backdrop"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-3 text-xs max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[var(--admin-border)]">
              <div>
                <h3 className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#EC4899]" />
                  <span>History — {historyModalProduct.name}</span>
                </h3>
                <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{historyModalProduct.sku}</div>
              </div>
              <button type="button" onClick={() => setHistoryModalProduct(null)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-[var(--admin-border)]">
              {(() => {
                const logs = auditService
                  .getLogs(200)
                  .filter((l) => l.entityType === 'product' && l.entityId === String(historyModalProduct.id));
                const moves = stockMovements.filter((m) => m.productId === historyModalProduct.id);
                if (logs.length === 0 && moves.length === 0) {
                  return (
                    <div className="py-6 text-center text-[var(--admin-text-muted)]">
                      Current Stock: {historyModalProduct.stock} pcs · Price: ৳{historyModalProduct.price} · No recorded audit logs yet.
                    </div>
                  );
                }
                return (
                  <>
                    {moves.slice(0, 15).map((mv) => (
                      <div key={mv.id} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-[#DB2777] dark:text-[#F9A8D4]">{mv.type}</span>{' '}
                          <span className="font-mono">({mv.previousStock} → {mv.newStock})</span>
                        </div>
                        <span className="font-mono text-[11px] text-[var(--admin-text-muted)]">{mv.date}</span>
                      </div>
                    ))}
                    {logs.slice(0, 15).map((lg) => (
                      <div key={lg.id} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-bold">{lg.action}</span>: {lg.details}
                        </div>
                        <span className="font-mono text-[11px] text-[var(--admin-text-muted)]">
                          {new Date(lg.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Bulk Barcode Print Modal (.alvina-modal-backdrop) */}
      {barcodeModalOpen && (
        <div
          onClick={() => setBarcodeModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 alvina-modal-backdrop"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[var(--admin-border)]">
                <h3 className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
                  <Barcode className="w-4 h-4 text-[#EC4899]" />
                  <span>Barcode Label Print Sheet ({selectedProductIds.length})</span>
                </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl bg-[#FBCFE8] text-[#831843] border border-[#F472B6] hover:bg-[#F9A8D4] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Sheet</span>
                </button>
                <button type="button" onClick={() => setBarcodeModalOpen(false)} className="text-[var(--admin-text-muted)] cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {products
                .filter((p) => selectedProductIds.includes(p.id))
                .map((p) => (
                  <div key={p.id} className="p-3 rounded-xl bg-white text-[#0B0F17] border border-[var(--admin-border)] text-center space-y-1">
                    <div className="font-bold text-[11px] truncate">{p.name}</div>
                    <div className="h-8 flex items-center justify-center gap-[2px] py-1">
                      {Array.from(p.sku || 'ALV000').map((ch, i) => (
                        <span
                          key={i}
                          className="inline-block bg-[#0B0F17]"
                          style={{ width: (ch.charCodeAt(0) % 2) + 1.5, height: '100%' }}
                        />
                      ))}
                    </div>
                    <div className="font-mono text-[10px] font-bold tracking-widest">{p.sku}</div>
                    <div className="font-mono text-xs font-extrabold">
                      ৳{(p.offer > 0 ? p.offer : p.price).toLocaleString()}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Bulk Update Modal (.alvina-modal-backdrop) */}
      {bulkUpdateModalOpen && (
        <div
          onClick={() => setBulkUpdateModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 alvina-modal-backdrop"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-sm text-[var(--admin-text)]">Bulk Update ({selectedProductIds.length} products)</h3>
              <button type="button" onClick={() => setBulkUpdateModalOpen(false)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Category (Optional)</label>
                <select value={bulkCategory} onChange={(e) => setBulkCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="">Keep Existing</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Status (Optional)</label>
                <select value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="">Keep Existing</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Show on Website</label>
                <select value={bulkWebsiteVisible} onChange={(e) => setBulkWebsiteVisible(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="unchanged">Keep Existing</option>
                  <option value="yes">Visible on Website</option>
                  <option value="no">Hidden on Website</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setBulkUpdateModalOpen(false)} className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={handleBulkApplyUpdate} className="px-4 py-1.5 rounded-xl bg-[#FBCFE8] text-[#831843] border border-[#F472B6] hover:bg-[#F9A8D4] font-bold cursor-pointer">
                Apply Update
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Image to Variation Group Modal (.alvina-modal-backdrop) */}
      {variationModalOpen && (
        <div
          onClick={() => setVariationModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 alvina-modal-backdrop"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-sm text-[var(--admin-text)]">Assign Image to Variation Group</h3>
              <button type="button" onClick={() => setVariationModalOpen(false)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Variation Group Name</label>
                <input
                  value={variationGroupName}
                  onChange={(e) => setVariationGroupName(e.target.value)}
                  placeholder="e.g., Festive Anarkali Set"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Shared Image URL</label>
                <input
                  value={variationImageUrl}
                  onChange={(e) => setVariationImageUrl(e.target.value)}
                  placeholder="/src/assets/images/..."
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setVariationModalOpen(false)} className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={handleBulkAssignVariationImage} className="px-4 py-1.5 rounded-xl bg-[#FBCFE8] text-[#831843] border border-[#F472B6] hover:bg-[#F9A8D4] font-bold cursor-pointer">
                Assign to {selectedProductIds.length} Item(s)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Diff Preview Modal (.alvina-modal-backdrop) */}
      {importDiffPreview && (
        <div
          onClick={() => setImportDiffPreview(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 alvina-modal-backdrop"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <div>
                <h3 className="font-bold text-sm text-[var(--admin-text)]">
                  Import Diff & Validation Preview ({importDiffPreview.rows.length} valid · {importDiffPreview.errors.length} error)
                </h3>
              </div>
              <button type="button" onClick={() => setImportDiffPreview(null)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {importDiffPreview.errors.length > 0 && (
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Import Error Report ({importDiffPreview.errors.length} skipped row(s))</span>
                </div>
                <div className="max-h-32 overflow-y-auto space-y-1 text-[11px] text-[var(--admin-text-muted)] font-mono">
                  {importDiffPreview.errors.map((err, i) => (
                    <div key={i}>
                      Row {err.row} · SKU: {err.sku} · {err.name} — {err.reason}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2 px-2">Product Code</th>
                  <th className="py-2 px-2">Name</th>
                  <th className="py-2 px-2">Existing</th>
                  <th className="py-2 px-2">Incoming</th>
                  <th className="py-2 px-2 text-right">Match</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {importDiffPreview.rows.map((r, idx) => (
                  <tr key={idx}>
                    <td className="py-2 px-2 font-mono">{r.sku}</td>
                    <td className="py-2 px-2 font-semibold">{r.name}</td>
                    <td className="py-2 px-2 font-mono text-[var(--admin-text-muted)]">
                      {r.existing ? `৳${r.existing.price} · ${r.existing.stock} pcs` : '—'}
                    </td>
                    <td className="py-2 px-2 font-mono">
                      ৳{r.next.price} · {r.next.stock} pcs
                    </td>
                    <td className="py-2 px-2 text-right font-bold">
                      <span className="text-[var(--admin-text)]">
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setImportDiffPreview(null)} className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                disabled={importDiffPreview.rows.filter((r) => r.status !== 'Unchanged').length === 0}
                onClick={confirmImportDiff}
                className="px-4 py-2 rounded-xl bg-[#FBCFE8] text-[#831843] border border-[#F472B6] font-bold inline-flex items-center gap-1.5 hover:bg-[#F9A8D4] disabled:opacity-40 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Confirm Import ({importDiffPreview.rows.filter((r) => r.status !== 'Unchanged').length})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          onClick={() => setDeleteTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 alvina-modal-backdrop"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs"
          >
            <div className="flex items-center gap-2 text-[var(--admin-text)] font-bold text-sm">
              <AlertTriangle className="w-5 h-5" />
              <span>{isBn ? 'প্রোডাক্ট ডিলিট নিশ্চিতকরণ' : 'Confirm Product Deletion'}</span>
            </div>
            <p className="text-[var(--admin-text)] leading-relaxed">
              {isBn
                ? `আপনি কি নিশ্চিত যে "${deleteTarget.name}" (SKU: ${deleteTarget.sku}) ডাটাবেজ থেকে স্থায়ীভাবে মুছে ফেলতে চান?`
                : `Are you sure you want to permanently remove "${deleteTarget.name}" (SKU: ${deleteTarget.sku}) from the database?`}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={confirmDeleteProduct}
                disabled={isDeletingId === deleteTarget.id}
                className="px-4 py-2 rounded-xl bg-[#FBCFE8] hover:bg-[#F9A8D4] border border-[#F472B6] text-[#831843] font-bold cursor-pointer"
              >
                {isDeletingId === deleteTarget.id ? (isBn ? 'মুছে ফেলা হচ্ছে...' : 'Deleting...') : isBn ? 'ডিলিট করুন' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

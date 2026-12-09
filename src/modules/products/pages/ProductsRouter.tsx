/**
 * ALVINA ERP - PRODUCTS & INVENTORY MODULE ROUTER
 * Handles Product Catalog, Categories, Brands, Website Sync, Variants/Bundles,
 * Inventory Overview, Low Stock Alerts (<=2), Stock Ledger, Transfers (Office <-> Showroom),
 * Stock Adjustment with visual product cards, Stock Audit, Price History, Suppliers, POs, GRN, and Media.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { resolveCanonicalPageId } from '../../../app/navigation';
import { ProductsView } from '../../../views/ProductsView';
import { CategoriesManagementView } from '../../../views/CategoriesManagementView';
import { VariantsBundlesView } from '../../../views/VariantsBundlesView';
import { StockAuditView } from '../../../views/StockAuditView';
import { SuppliersWarehousesView } from '../../../views/SuppliersWarehousesView';
import { MediaLibraryView } from '../../../views/MediaLibraryView';
import { AllProductAnalysisView } from '../components/AllProductAnalysisView';
import {
  Product,
  DynamicCategory,
  Brand,
  Supplier,
  PurchaseOrder,
  Warehouse,
  ProductVariant,
  ProductBundle,
  StockAuditRecord,
  StockMovementRecord,
  StockTransferRecord,
  Order,
  Store,
  PriceChangeRecord,
  ReturnedInspectionRecord,
  ReturnInventoryHistoryRecord,
  SystemConfig,
  SizeGuideEntry,
  ProductAttributeGroup,
} from '../../../types';
import {
  getWebsiteCmsState,
  saveWebsiteCmsState,
} from '../../../services/website/websiteCmsService';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  Award,
  Globe,
  Boxes,
  AlertTriangle,
  ArrowLeftRight,
  SlidersHorizontal,
  ClipboardList,
  Plus,
  Trash2,
  Edit2,
  Check,
  Search,
  Package,
  RefreshCw,
  Ruler,
  Save,
  ShieldCheck,
  PackageCheck,
  Layers,
} from 'lucide-react';

interface ProductsRouterProps {
  pageId: string;
  products: Product[];
  categories?: DynamicCategory[];
  brands?: Brand[];
  suppliers?: Supplier[];
  purchases?: PurchaseOrder[];
  warehouses?: Warehouse[];
  variants?: ProductVariant[];
  bundles?: ProductBundle[];
  stockAudits?: StockAuditRecord[];
  stockMovements?: StockMovementRecord[];
  stockTransfers?: StockTransferRecord[];
  returnInventoryHistory?: ReturnInventoryHistoryRecord[];
  orders?: Order[];
  stores?: Store[];
  priceHistory?: PriceChangeRecord[];
  inspections?: ReturnedInspectionRecord[];
  onInspectReturnedProduct?: (payload: {
    inspectionId: string;
    condition: ReturnedInspectionRecord['condition'];
    approveStockReentry: boolean;
    productId?: number | null;
    note?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onSavePriceHistory?: (rec: PriceChangeRecord) => void;
  onSaveProduct: (product: Product) => Promise<{ success: boolean; error?: string }>;
  onSaveProductsBatch?: (next: Product[]) => void;
  onDeleteProduct: (id: number) => Promise<{ success: boolean; error?: string }>;
  onSaveCategory?: (category: DynamicCategory) => void;
  onDeleteCategory?: (id: string) => void;
  onSaveBrands?: (next: Brand[]) => void;
  onSaveSuppliers?: (next: Supplier[]) => void;
  onSavePurchases?: (next: PurchaseOrder[]) => void;
  onSaveWarehouses?: (next: Warehouse[]) => void;
  onSaveVariants?: (next: ProductVariant[]) => void;
  onSaveBundles?: (next: ProductBundle[]) => void;
  onSaveStockAudits?: (next: StockAuditRecord[]) => void;
  onAddStockMovement?: (mv: StockMovementRecord) => void;
  onSaveStockTransfers?: (next: StockTransferRecord[]) => void;
  onTransferStock?: (payload: {
    fromLocation: string;
    toLocation: string;
    items: { productId: number; productName: string; sku: string; qty: number }[];
    note?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onBatchStockAdjust?: (
    entries: { productId: number; adjustType: 'Add' | 'Deduct' | 'Set Exact'; qty: number; location: string; reason: string; note?: string }[]
  ) => Promise<{ ok: boolean; error?: string }>;
  config?: SystemConfig;
  onSaveConfig?: (cfg: SystemConfig) => void;
  sizeGuides?: SizeGuideEntry[];
  onSaveSizeGuides?: (next: SizeGuideEntry[]) => void;
  productAttributes?: ProductAttributeGroup[];
  onSaveProductAttributes?: (next: ProductAttributeGroup[]) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang?: 'en' | 'bn';
}

const DEFAULT_ATTRIBUTE_GROUPS: ProductAttributeGroup[] = [
  { id: 'attr-fabric', name: 'Fabric Material', code: 'FABRIC', values: ['Organza', 'Pure Silk', 'Swiss Voile', 'Muslin', 'Georgette', 'Cotton'], usageCount: 42 },
  { id: 'attr-stitch', name: 'Stitching & Work', code: 'WORK', values: ['Aari Embroidery', 'Zardosi Handwork', 'Block Print', 'Digital Print', 'Mirror Work'], usageCount: 38 },
  { id: 'attr-size', name: 'Boutique Size Range', code: 'SIZE', values: ['36', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56', 'Unstitched'], usageCount: 64 },
  { id: 'attr-care', name: 'Garment Care', code: 'CARE', values: ['Dry Clean Only', 'Gentle Hand Wash', 'Steam Iron Low'], usageCount: 29 },
];

interface SizeGuideRow {
  size: string;
  chest: string;
  waist: string;
  hip: string;
  kamizLength: string;
  sleeveLength: string;
  bottomLength: string;
  fitNote: string;
}

const DEFAULT_SIZE_GUIDE: SizeGuideRow[] = [
  { size: '34', chest: '34"', waist: '30"', hip: '36"', kamizLength: '41"', sleeveLength: '17"', bottomLength: '37"', fitNote: 'XS / Petite Fit' },
  { size: '36', chest: '36"', waist: '32"', hip: '38"', kamizLength: '42"', sleeveLength: '17.5"', bottomLength: '38"', fitNote: 'Small Regular' },
  { size: '38', chest: '38"', waist: '34"', hip: '40"', kamizLength: '43"', sleeveLength: '18"', bottomLength: '38.5"', fitNote: 'Medium Standard' },
  { size: '40', chest: '40"', waist: '36"', hip: '42"', kamizLength: '43.5"', sleeveLength: '18.5"', bottomLength: '39"', fitNote: 'Large Relaxed' },
  { size: '42', chest: '42"', waist: '38"', hip: '44"', kamizLength: '44"', sleeveLength: '19"', bottomLength: '39"', fitNote: 'XL Tailored' },
  { size: '44', chest: '44"', waist: '40"', hip: '46"', kamizLength: '44.5"', sleeveLength: '19.5"', bottomLength: '39.5"', fitNote: 'XXL Plus Comfort' },
  { size: '46', chest: '46"', waist: '42"', hip: '48"', kamizLength: '45"', sleeveLength: '20"', bottomLength: '40"', fitNote: '3XL Modest Cut' },
  { size: '48', chest: '48"', waist: '44"', hip: '50"', kamizLength: '45"', sleeveLength: '20"', bottomLength: '40"', fitNote: '4XL Executive Cut' },
  { size: '50', chest: '50"', waist: '46"', hip: '52"', kamizLength: '45.5"', sleeveLength: '20.5"', bottomLength: '40"', fitNote: 'Boutique Extended 50' },
  { size: '52', chest: '52"', waist: '48"', hip: '54"', kamizLength: '46"', sleeveLength: '20.5"', bottomLength: '40.5"', fitNote: 'Boutique Extended 52' },
  { size: '54', chest: '54"', waist: '50"', hip: '56"', kamizLength: '46"', sleeveLength: '21"', bottomLength: '40.5"', fitNote: 'Boutique Extended 54' },
  { size: '56', chest: '56"', waist: '52"', hip: '58"', kamizLength: '46.5"', sleeveLength: '21"', bottomLength: '41"', fitNote: 'Boutique Extended 56' },
];

export const ProductsRouter: React.FC<ProductsRouterProps> = ({
  pageId,
  products,
  categories = [],
  brands = [],
  suppliers = [],
  purchases = [],
  warehouses = [],
  variants = [],
  bundles = [],
  stockAudits = [],
  stockMovements = [],
  stockTransfers = [],
  returnInventoryHistory = [],
  orders = [],
  stores = [],
  priceHistory: externalPriceHistory,
  inspections = [],
  onInspectReturnedProduct,
  onSavePriceHistory,
  onSaveProduct,
  onSaveProductsBatch,
  onDeleteProduct,
  onSaveCategory = () => {},
  onDeleteCategory = () => {},
  onSaveBrands = () => {},
  onSaveSuppliers = () => {},
  onSavePurchases = () => {},
  onSaveWarehouses = () => {},
  onSaveVariants = () => {},
  onSaveBundles = () => {},
  onSaveStockAudits = () => {},
  onAddStockMovement = () => {},
  onSaveStockTransfers = () => {},
  onTransferStock,
  onBatchStockAdjust,
  config,
  onSaveConfig,
  sizeGuides: externalSizeGuides,
  onSaveSizeGuides,
  productAttributes: externalProductAttributes,
  onSaveProductAttributes,
  onNotify,
  onNavigate,
  userRole = 'Admin',
  userName,
  staffGrantedPermissions: _staffGrantedPermissions = [],
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const effectivePageId = resolveCanonicalPageId(pageId);
  const actorName = userName || config?.user || userRole;
  const [priceHistoryLocal, setPriceHistoryLocal] = useState<PriceChangeRecord[]>([]);
  const activePriceHistory = externalPriceHistory && externalPriceHistory.length > 0 ? externalPriceHistory : priceHistoryLocal;

  const [catBrandTab, setCatBrandTab] = useState<'categories' | 'brands'>(() =>
    pageId === 'brands' ? 'brands' : 'categories'
  );
  const [variantsSubTab, setVariantsSubTab] = useState<'variants' | 'attributes' | 'size_guides'>(() =>
    pageId === 'product_attributes'
      ? 'attributes'
      : pageId === 'size_guide_management' || pageId === 'products.size_guides'
      ? 'size_guides'
      : 'variants'
  );
  const [overviewSubTab, setOverviewSubTab] = useState<'summary' | 'audit'>(() =>
    pageId === 'stock_audit' || pageId === 'stockAudit' ? 'audit' : 'summary'
  );

  useEffect(() => {
    if (pageId === 'brands') setCatBrandTab('brands');
    else if (pageId === 'categories' || pageId === 'collections' || pageId === 'categories_brands') {
      setCatBrandTab('categories');
    }
  }, [pageId]);

  useEffect(() => {
    if (pageId === 'product_attributes') setVariantsSubTab('attributes');
    else if (pageId === 'size_guide_management' || pageId === 'products.size_guides') {
      setVariantsSubTab('size_guides');
    } else if (pageId === 'product_variants' || pageId === 'variants' || pageId === 'bundles') {
      setVariantsSubTab('variants');
    }
  }, [pageId]);

  useEffect(() => {
    if (pageId === 'stock_audit' || pageId === 'stockAudit') setOverviewSubTab('audit');
    else if (pageId === 'inventory_overview') setOverviewSubTab('summary');
  }, [pageId]);

  const [localSizeGuides, setLocalSizeGuides] = useState<SizeGuideEntry[]>(() => [
    {
      id: 'SG-DEFAULT-1',
      title: 'Standard Women Ethnic & Three Piece Size Chart',
      name: 'Standard Women Ethnic & Three Piece Size Chart',
      category: 'Three Piece',
      unit: 'inches',
      showOnWebsite: true,
      internalNotes: 'Standard ALVINA boutique pattern tolerance +/- 0.5 inch.',
      rows: [
        { size: '36', chest: '36"', waist: '32"', hip: '38"', length: '42"', note: 'Small Regular' },
        { size: '38', chest: '38"', waist: '34"', hip: '40"', length: '43"', note: 'Medium Standard' },
        { size: '40', chest: '40"', waist: '36"', hip: '42"', length: '44"', note: 'Large Relaxed' },
        { size: '42', chest: '42"', waist: '38"', hip: '44"', length: '44"', note: 'XL Tailored' },
        { size: '44', chest: '44"', waist: '40"', hip: '46"', length: '45"', note: 'XXL Comfort' },
        { size: '46', chest: '46"', waist: '42"', hip: '48"', length: '45"', note: '3XL Modest Cut' },
      ],
    },
  ]);
  const activeSizeGuides = externalSizeGuides && externalSizeGuides.length > 0 ? externalSizeGuides : localSizeGuides;
  const [selectedGuideId, setSelectedGuideId] = useState<string>(activeSizeGuides[0]?.id || 'SG-DEFAULT-1');

  // Brand management local state
  const [brandName, setBrandName] = useState('');
  const [brandOrigin, setBrandOrigin] = useState('Bangladesh');
  const [brandDesc, setBrandDesc] = useState('');
  const [editingBrandId, setEditingBrandId] = useState<string | null>(null);

  // Stock adjustment local state
  const [adjProductId, setAdjProductId] = useState<number>(products[0]?.id || 0);
  const [adjMode, setAdjMode] = useState<'add' | 'deduct' | 'set'>('add');
  const [adjQty, setAdjQty] = useState<number>(5);
  const [adjWarehouse, setAdjWarehouse] = useState<string>(warehouses[0]?.name || 'Central Office Warehouse');
  const [adjReason, setAdjReason] = useState<string>('Physical Count Recount');
  const [adjNote, setAdjNote] = useState('');
  const [adjSearch, setAdjSearch] = useState('');
  const [adjBusy, setAdjBusy] = useState(false);
  const [adjQueue, setAdjQueue] = useState<Array<{ productId: number; mode: 'add' | 'deduct' | 'set'; qty: number; reason?: string }>>([]);

  // Stock transfer local state (strictly From Location & To Location — no Transfer Mode in UI)
  const locationOptions = useMemo(() => {
    const names = [
      'Central Office Warehouse',
      ...warehouses.map((w) => w.name),
      ...stores.map((s) => s.name),
    ];
    return Array.from(new Set(names.filter(Boolean)));
  }, [warehouses, stores]);

  const [trFrom, setTrFrom] = useState<string>(locationOptions[0] || 'Central Office Warehouse');
  const [trTo, setTrTo] = useState<string>(locationOptions[1] || locationOptions[0] || 'Showroom Outlet');
  const [trProductId, setTrProductId] = useState<number>(products[0]?.id || 0);
  const [trQty, setTrQty] = useState<number>(5);
  const [trNote, setTrNote] = useState('');
  const [trSearch, setTrSearch] = useState('');
  const [trBusy, setTrBusy] = useState(false);
  const [trCart, setTrCart] = useState<Array<{ productId: number; productName: string; sku: string; qty: number }>>([]);

  // Stock ledger filter
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerType, setLedgerType] = useState<string>('All');

  // Low stock restock quick input map
  const [restockInputs, setRestockInputs] = useState<Record<number, number>>({});

  // Product Attributes manager state
  const [localAttrGroups, setLocalAttrGroups] = useState<ProductAttributeGroup[]>(() => {
    try {
      const saved = localStorage.getItem('alvina_product_attributes_v1');
      return saved ? JSON.parse(saved) : DEFAULT_ATTRIBUTE_GROUPS;
    } catch {
      return DEFAULT_ATTRIBUTE_GROUPS;
    }
  });
  const attrGroups =
    externalProductAttributes && externalProductAttributes.length > 0
      ? externalProductAttributes
      : localAttrGroups;
  const [attrName, setAttrName] = useState('');
  const [attrCode, setAttrCode] = useState('');
  const [attrValuesInput, setAttrValuesInput] = useState('');

  // Quarantine / Returned Inspection state
  const [inspConditionMap, setInspConditionMap] = useState<Record<string, ReturnedInspectionRecord['condition']>>({});
  const [inspNoteMap, setInspNoteMap] = useState<Record<string, string>>({});
  const [inspBusyId, setInspBusyId] = useState<string | null>(null);
  const [inspFilter, setInspFilter] = useState<'pending' | 'all'>('pending');

  // Categories & Brands (Combined Page with Separate Categories & Brands Tabs)
  if (effectivePageId === 'categories_brands') {
    const handleSaveBrand = (e: React.FormEvent) => {
      e.preventDefault();
      if (!brandName.trim()) return;
      if (editingBrandId) {
        onSaveBrands(
          brands.map((b) =>
            b.id === editingBrandId
              ? { ...b, name: brandName.trim(), origin: brandOrigin.trim(), description: brandDesc.trim() }
              : b
          )
        );
        onNotify?.('success', isBn ? 'ব্র্যান্ড তথ্য আপডেট হয়েছে।' : 'Brand updated.');
      } else {
        const nextBrand: Brand = {
          id: `brd-${Date.now()}`,
          name: brandName.trim(),
          origin: brandOrigin.trim() || 'Bangladesh',
          description: brandDesc.trim(),
          status: 'Active',
          createdAt: new Date().toISOString().slice(0, 10),
        };
        onSaveBrands([nextBrand, ...brands]);
        onNotify?.('success', isBn ? 'নতুন ব্র্যান্ড যোগ হয়েছে।' : 'Brand created.');
      }
      setBrandName('');
      setBrandDesc('');
      setEditingBrandId(null);
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="flex items-center gap-1.5 bg-[var(--admin-surface)] p-1 rounded-xl border border-[var(--admin-border)] text-xs">
            <button
              type="button"
              onClick={() => setCatBrandTab('categories')}
              className={`px-4 py-2 rounded-lg font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                catBrandTab === 'categories'
                  ? 'bg-[#0F2342] text-white shadow-sm'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{isBn ? 'ক্যাটাগরি' : 'Categories'} ({categories.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setCatBrandTab('brands')}
              className={`px-4 py-2 rounded-lg font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                catBrandTab === 'brands'
                  ? 'bg-[#0F2342] text-white shadow-sm'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>{isBn ? 'ব্র্যান্ড' : 'Brands'} ({brands.length})</span>
            </button>
          </div>
          <span className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'ক্যাটাগরি ও ব্র্যান্ড আলাদা ডেটা স্ট্রাকচারে সংরক্ষিত থাকে'
              : 'Categories & Brands remain independently managed'}
          </span>
        </div>

        {catBrandTab === 'categories' ? (
          <CategoriesManagementView
            categories={categories}
            onSaveCategory={onSaveCategory}
            onDeleteCategory={onDeleteCategory}
            lang={lang}
          />
        ) : (
          <div className="space-y-6">
            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#2563EB]" />
                  <span>{isBn ? 'ব্র্যান্ড ও ডিজাইন হাউস ম্যানেজমেন্ট' : 'Brands Management'}</span>
                </h2>
                <p className="text-xs text-[var(--admin-text-muted)]">
                  {isBn ? 'প্রোডাক্ট ব্র্যান্ড তালিকা তৈরি ও পরিচালনা করুন' : 'Create and manage in-house lines and partner boutique brands'}
                </p>
              </div>
              <span className="text-xs font-mono text-[var(--admin-soft-text)] bg-[var(--admin-surface)] px-3 py-1.5 rounded-xl border border-[var(--admin-border)] tabular-nums">
                {brands.length} {isBn ? 'টি ব্র্যান্ড' : 'Brands'}
              </span>
            </div>

            <form onSubmit={handleSaveBrand} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ব্র্যান্ডের নাম *' : 'Brand Name *'}</label>
                <input
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="ALVINA Signature"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'উৎপত্তি / অরিজিন' : 'Origin'}</label>
                <input
                  value={brandOrigin}
                  onChange={(e) => setBrandOrigin(e.target.value)}
                  placeholder="Bangladesh"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'বিবরণ' : 'Description'}</label>
                <input
                  value={brandDesc}
                  onChange={(e) => setBrandDesc(e.target.value)}
                  placeholder={isBn ? 'হ্যান্ডলুম ও ব্লক প্রিন্ট' : 'Boutique apparel line'}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>
              <div className="flex items-end gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2 px-4 rounded-xl bg-[#0F2342] text-white font-bold hover:bg-[#173461] cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingBrandId ? (isBn ? 'আপডেট' : 'Update') : (isBn ? 'যোগ করুন' : 'Add Brand')}</span>
                </button>
                {editingBrandId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBrandId(null);
                      setBrandName('');
                      setBrandDesc('');
                    }}
                    className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
                  >
                    {isBn ? 'বাতিল' : 'Cancel'}
                  </button>
                )}
              </div>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {brands.map((b) => (
                <div key={b.id} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-[var(--admin-text)] text-sm">{b.name}</h3>
                      <div className="text-[11px] text-[#2563EB]">{b.origin || 'Bangladesh'}</div>
                      {b.description && <p className="text-xs text-[var(--admin-text-muted)] mt-1">{b.description}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveBrands(
                          brands.map((item) =>
                            item.id === b.id
                              ? { ...item, status: item.status === 'Active' ? 'Inactive' : 'Active' }
                              : item
                          )
                        )
                      }
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                        b.status === 'Active' ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]' : 'bg-[var(--admin-soft-bg)] text-[var(--admin-text)]'
                      }`}
                    >
                      {b.status}
                    </button>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--admin-border)] text-xs">
                    <span className="font-mono text-[var(--admin-text-muted)]">
                      {products.filter((p) => p.brand === b.name).length} {isBn ? 'টি পণ্য' : 'Products'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBrandId(b.id);
                          setBrandName(b.name);
                          setBrandOrigin(b.origin || 'Bangladesh');
                          setBrandDesc(b.description || '');
                        }}
                        className="p-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[var(--admin-soft-bg)] cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSaveBrands(brands.filter((item) => item.id !== b.id));
                          onNotify?.('info', isBn ? 'ব্র্যান্ড মুছে ফেলা হয়েছে।' : 'Brand removed.');
                        }}
                        className="p-1.5 rounded-lg text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Variants & Sizes (Includes Variants/Bundles + Sizes & Attributes + Embedded Size Guides)
  if (effectivePageId === 'product_variants' || effectivePageId === 'size_guide_management') {
    const saveAttrs = (next: ProductAttributeGroup[]) => {
      setLocalAttrGroups(next);
      if (onSaveProductAttributes) {
        onSaveProductAttributes(next);
      } else {
        try {
          localStorage.setItem('alvina_product_attributes_v1', JSON.stringify(next));
        } catch {}
      }
    };

    const handleAddAttr = (e: React.FormEvent) => {
      e.preventDefault();
      if (!attrName.trim() || !attrValuesInput.trim()) return;
      const values = attrValuesInput.split(',').map((v) => v.trim()).filter(Boolean);
      const next: ProductAttributeGroup = {
        id: `attr-${Date.now()}`,
        name: attrName.trim(),
        code: (attrCode.trim() || attrName.trim().slice(0, 6)).toUpperCase(),
        values,
        usageCount: 0,
      };
      saveAttrs([next, ...attrGroups]);
      setAttrName('');
      setAttrCode('');
      setAttrValuesInput('');
      onNotify?.('success', isBn ? 'নতুন অ্যাট্রিবিউট গ্রুপ যোগ হয়েছে।' : 'Product attribute group added.');
    };

    const saveGuides = (next: SizeGuideEntry[]) => {
      if (onSaveSizeGuides) {
        onSaveSizeGuides(next);
      } else {
        setLocalSizeGuides(next);
      }
    };

    const currentGuide =
      activeSizeGuides.find((g) => g.id === selectedGuideId) || activeSizeGuides[0];
    const currentRows = currentGuide?.rows || currentGuide?.measurements || [];

    const updateCurrentGuide = (patch: Partial<SizeGuideEntry>) => {
      if (!currentGuide) return;
      const updated: SizeGuideEntry = {
        ...currentGuide,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      if (patch.title !== undefined && patch.name === undefined) updated.name = patch.title;
      if (patch.rows !== undefined && patch.measurements === undefined) updated.measurements = patch.rows;
      saveGuides(activeSizeGuides.map((g) => (g.id === currentGuide.id ? updated : g)));
    };

    const updateMeasurementCell = (
      idx: number,
      field: 'size' | 'chest' | 'waist' | 'hip' | 'length' | 'note',
      val: string
    ) => {
      const nextRows = currentRows.map((r, i) => (i === idx ? { ...r, [field]: val } : r));
      updateCurrentGuide({ rows: nextRows, measurements: nextRows });
    };

    const handleCreateGuide = () => {
      const id = `SG-${Date.now().toString().slice(-5)}`;
      const newGuide: SizeGuideEntry = {
        id,
        title: `Boutique Size Chart ${activeSizeGuides.length + 1}`,
        name: `Boutique Size Chart ${activeSizeGuides.length + 1}`,
        category: 'Anarkali',
        unit: 'inches',
        showOnWebsite: true,
        internalNotes: '',
        rows: [
          { size: '36', chest: '36"', waist: '32"', hip: '38"', length: '42"', note: 'Small' },
          { size: '38', chest: '38"', waist: '34"', hip: '40"', length: '43"', note: 'Medium' },
          { size: '40', chest: '40"', waist: '36"', hip: '42"', length: '44"', note: 'Large' },
        ],
        measurements: [
          { size: '36', chest: '36"', waist: '32"', hip: '38"', length: '42"', note: 'Small' },
          { size: '38', chest: '38"', waist: '34"', hip: '40"', length: '43"', note: 'Medium' },
          { size: '40', chest: '40"', waist: '36"', hip: '42"', length: '44"', note: 'Large' },
        ],
        updatedAt: new Date().toISOString(),
      };
      saveGuides([...activeSizeGuides, newGuide]);
      setSelectedGuideId(id);
      onNotify?.('success', isBn ? 'নতুন সাইজ গাইড তৈরি হয়েছে।' : 'New Size Guide created.');
    };

    const handleSaveAndSyncGuides = (syncCms = false) => {
      saveGuides([...activeSizeGuides]);
      if (syncCms && currentGuide) {
        const cms = getWebsiteCmsState();
        const visibleGuides = activeSizeGuides.filter((g) => g.showOnWebsite);
        const markdownTable = visibleGuides
          .map((g) => {
            const gRows = g.rows || g.measurements || [];
            return [
              `${g.title || g.name || 'Size Chart'} (${g.category} · ${g.unit || 'inches'})`,
              'Size | Chest | Waist | Hip | Length | Fit Note',
              ...gRows.map((r) => `${r.size} | ${r.chest} | ${r.waist} | ${r.hip} | ${r.length} | ${r.note || ''}`),
            ].join('\n');
          })
          .join('\n\n');
        const nextPages = (cms.pages || []).map((pg) =>
          pg.type === 'Size Guide'
            ? { ...pg, contentEn: markdownTable, contentBn: markdownTable, updatedAt: new Date().toISOString().slice(0, 10) }
            : pg
        );
        saveWebsiteCmsState({ ...cms, pages: nextPages });
      }
      onNotify?.(
        'success',
        syncCms
          ? isBn ? 'সাইজ গাইড সেভ ও ওয়েবসাইটে সিঙ্ক হয়েছে।' : 'Size Guides saved & synced to Website (internal notes excluded).'
          : isBn ? 'সাইজ গাইড সেভ করা হয়েছে।' : 'Size Guides saved.'
      );
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="flex flex-wrap items-center gap-1.5 bg-[var(--admin-surface)] p-1 rounded-xl border border-[var(--admin-border)] text-xs">
            <button
              type="button"
              onClick={() => setVariantsSubTab('variants')}
              className={`px-4 py-2 rounded-lg font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                variantsSubTab === 'variants'
                  ? 'bg-[#0F2342] text-white shadow-sm'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{isBn ? 'ভ্যারিয়েন্ট ও বান্ডেল' : 'Variants & Bundles'}</span>
            </button>
            <button
              type="button"
              onClick={() => setVariantsSubTab('attributes')}
              className={`px-4 py-2 rounded-lg font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                variantsSubTab === 'attributes'
                  ? 'bg-[#0F2342] text-white shadow-sm'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>{isBn ? 'সাইজ সিস্টেম ও অ্যাট্রিবিউট' : 'Sizes & Attributes'} ({attrGroups.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setVariantsSubTab('size_guides')}
              className={`px-4 py-2 rounded-lg font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                variantsSubTab === 'size_guides'
                  ? 'bg-[#0F2342] text-white shadow-sm'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>{isBn ? 'সাইজ গাইড' : 'Size Guides'} ({activeSizeGuides.length})</span>
            </button>
          </div>
        </div>

        {variantsSubTab === 'variants' ? (
          <VariantsBundlesView
            products={products}
            variants={variants}
            bundles={bundles}
            onSaveVariant={(v) => {
              const exists = variants.some((item) => item.id === v.id);
              onSaveVariants(exists ? variants.map((item) => (item.id === v.id ? v : item)) : [v, ...variants]);
            }}
            onDeleteVariant={(id) => onSaveVariants(variants.filter((item) => item.id !== id))}
            onSaveBundle={(b) => {
              const exists = bundles.some((item) => item.id === b.id);
              onSaveBundles(exists ? bundles.map((item) => (item.id === b.id ? b : item)) : [b, ...bundles]);
            }}
            onDeleteBundle={(id) => onSaveBundles(bundles.filter((item) => item.id !== id))}
            onNotify={onNotify}
            initialTab={pageId === 'bundles' ? 'bundles' : 'variants'}
            lang={lang}
          />
        ) : variantsSubTab === 'attributes' ? (
          <div className="space-y-6">
            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <Layers className="w-5 h-5 text-[#2563EB]" />
                  <span>{isBn ? 'সাইজ সিস্টেম ও প্রোডাক্ট অ্যাট্রিবিউট' : 'Sizes & Product Attributes Taxonomy'}</span>
                </h2>
                <p className="text-xs text-[var(--admin-text-muted)]">
                  {isBn
                    ? 'ফ্যাব্রিক, এমব্রয়ডারি কাজের ধরন, সাইজ সিস্টেম ও ওয়াশ কেয়ার অ্যাট্রিবিউট পরিচালনা করুন'
                    : 'Manage reusable boutique size systems, fabric, craft/embroidery, and garment care attributes'}
                </p>
              </div>
            </div>

            <form onSubmit={handleAddAttr} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <input
                required
                value={attrName}
                onChange={(e) => setAttrName(e.target.value)}
                placeholder={isBn ? 'অ্যাট্রিবিউট নাম (যেমন: Color Family)' : 'Attribute Name (e.g. Color Family)'}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
              <input
                value={attrCode}
                onChange={(e) => setAttrCode(e.target.value)}
                placeholder={isBn ? 'কোড (COLOR)' : 'Code (COLOR)'}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
              <input
                required
                value={attrValuesInput}
                onChange={(e) => setAttrValuesInput(e.target.value)}
                placeholder={isBn ? 'কমা দিয়ে মান লিখুন (Rose, Emerald, Ivory)' : 'Comma values (Rose, Emerald, Ivory)'}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
              <button type="submit" className="py-2 px-4 rounded-xl bg-[#0F2342] text-white font-bold cursor-pointer">
                {isBn ? '+ অ্যাট্রিবিউট যোগ' : '+ Add Attribute'}
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {attrGroups.map((grp) => (
                <div key={grp.id} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-[var(--admin-text)]">{grp.name}</h3>
                      <div className="text-[11px] font-mono text-[#2563EB]">{grp.code} · {grp.values.length} terms</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => saveAttrs(attrGroups.filter((a) => a.id !== grp.id))}
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-[var(--admin-soft-bg)] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {grp.values.map((val) => (
                      <span key={val} className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-soft-text)]">
                        {val}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {variantsSubTab === 'size_guides' && (
          <div className="space-y-6">
            <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <Ruler className="w-5 h-5 text-[#2563EB]" />
                  <span>{isBn ? 'বুটিক সাইজ গাইড ম্যানেজমেন্ট' : 'Size Guide Management'}</span>
                </h2>
                <p className="text-xs text-[var(--admin-text-muted)]">
                  {isBn
                    ? 'মাপ এডিট করুন, ওয়েবসাইটে দৃশ্যমানতা নিয়ন্ত্রণ করুন এবং অভ্যন্তরীণ নোট আলাদাভাবে রাখুন'
                    : 'Manage size charts, toggle Website visibility, and keep Admin-only internal notes separate'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCreateGuide}
                  className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isBn ? 'নতুন গাইড' : 'New Guide'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveAndSyncGuides(false)}
                  className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isBn ? 'সেভ করুন' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveAndSyncGuides(true)}
                  className="px-4 py-2 rounded-xl bg-[#0F2342] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#173461] cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{isBn ? 'ওয়েবসাইটে সিঙ্ক' : 'Sync to Website'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeSizeGuides.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGuideId(g.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-2 ${
                    currentGuide?.id === g.id
                      ? 'bg-[#0F2342] text-white border-[#2563EB]'
                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)]'
                  }`}
                >
                  <span>{g.title || g.name}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${g.showOnWebsite ? 'bg-emerald-500/20 text-emerald-200' : 'bg-black/20 opacity-75'}`}>
                    {g.showOnWebsite ? 'Web ON' : 'Hidden'}
                  </span>
                </button>
              ))}
            </div>

            {currentGuide && (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                  <div className="md:col-span-2">
                    <label className="block font-semibold text-[var(--admin-text)] mb-1">{isBn ? 'গাইড শিরোনাম' : 'Guide Title'}</label>
                    <input
                      value={currentGuide.title || currentGuide.name || ''}
                      onChange={(e) => updateCurrentGuide({ title: e.target.value, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--admin-text)] mb-1">{isBn ? 'ক্যাটাগরি' : 'Category'}</label>
                    <input
                      value={currentGuide.category}
                      onChange={(e) => updateCurrentGuide({ category: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--admin-text)] mb-1">{isBn ? 'একক (Unit)' : 'Unit'}</label>
                    <select
                      value={currentGuide.unit || 'inches'}
                      onChange={(e) => updateCurrentGuide({ unit: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                    >
                      <option value="inches">Inches (in)</option>
                      <option value="cm">Centimeters (cm)</option>
                    </select>
                  </div>

                  <div className="md:col-span-2 flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <div>
                      <div className="font-bold text-[var(--admin-text)]">{isBn ? 'ওয়েবসাইটে দেখান' : 'Show on Website'}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">
                        {isBn ? 'চালু থাকলে কাস্টমার প্রোডাক্ট পেজে এই চার্ট দেখবে' : 'Controls public visibility on storefront product & size guide pages'}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={currentGuide.showOnWebsite}
                      onClick={() => updateCurrentGuide({ showOnWebsite: !currentGuide.showOnWebsite })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                        currentGuide.showOnWebsite ? 'bg-[#2563EB]' : 'bg-[var(--admin-border)]'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          currentGuide.showOnWebsite ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block font-semibold text-[var(--admin-text)] mb-1">
                      {isBn ? 'অভ্যন্তরীণ নোট (শুধুমাত্র অ্যাডমিন — ওয়েবসাইটে দেখাবে না)' : 'Internal Notes (Admin-Only — Hidden from Storefront)'}
                    </label>
                    <textarea
                      rows={2}
                      value={currentGuide.internalNotes ?? currentGuide.note ?? ''}
                      onChange={(e) => updateCurrentGuide({ internalNotes: e.target.value })}
                      placeholder={isBn ? 'টেলর বা প্যাটার্ন টলারেন্স নোট...' : 'Internal tailoring / pattern notes...'}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none resize-none"
                    />
                  </div>
                </div>

                <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
                  <div className="px-4 py-3 border-b border-[var(--admin-border)] flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--admin-text)]">
                      {isBn ? 'মেজারমেন্ট সারণি' : 'Measurements Table'} ({currentRows.length} {isBn ? 'সাইজ' : 'sizes'})
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const nextRows = [...currentRows, { size: '48', chest: '48"', waist: '44"', hip: '50"', length: '45"', note: '4XL' }];
                          updateCurrentGuide({ rows: nextRows, measurements: nextRows });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#0F2342] text-white font-bold cursor-pointer inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isBn ? 'রো যোগ' : 'Add Row'}</span>
                      </button>
                      {activeSizeGuides.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const remaining = activeSizeGuides.filter((g) => g.id !== currentGuide.id);
                            saveGuides(remaining);
                            setSelectedGuideId(remaining[0]?.id || '');
                            onNotify?.('info', isBn ? 'সাইজ গাইড মুছে ফেলা হয়েছে।' : 'Size guide deleted.');
                          }}
                          className="px-2.5 py-1 rounded-lg text-rose-400 hover:bg-[var(--admin-error-bg)] font-bold cursor-pointer"
                        >
                          {isBn ? 'গাইড মুছুন' : 'Delete Guide'}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[var(--admin-surface)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                          <th className="p-3">{isBn ? 'সাইজ' : 'Size'}</th>
                          <th className="p-3">{isBn ? 'বুক (Chest)' : 'Chest'}</th>
                          <th className="p-3">{isBn ? 'কোমর (Waist)' : 'Waist'}</th>
                          <th className="p-3">{isBn ? 'হিপ (Hip)' : 'Hip'}</th>
                          <th className="p-3">{isBn ? 'লং (Length)' : 'Length'}</th>
                          <th className="p-3">{isBn ? 'ফিট নোট' : 'Fit Note'}</th>
                          <th className="p-3 text-right">{isBn ? 'অপসারণ' : 'Remove'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--admin-border)]">
                        {currentRows.map((row, idx) => (
                          <tr key={idx} className="hover:bg-[var(--admin-soft-bg)]">
                            {(['size', 'chest', 'waist', 'hip', 'length', 'note'] as const).map((field) => (
                              <td key={field} className="p-2">
                                <input
                                  value={row[field] || ''}
                                  onChange={(e) => updateMeasurementCell(idx, field, e.target.value)}
                                  className={`px-2 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none focus:border-[#2563EB] ${
                                    field === 'note' ? 'w-full min-w-[140px]' : 'w-20 font-mono tabular-nums'
                                  }`}
                                />
                              </td>
                            ))}
                            <td className="p-2 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextRows = currentRows.filter((_, i) => i !== idx);
                                  updateCurrentGuide({ rows: nextRows, measurements: nextRows });
                                }}
                                className="p-1.5 rounded-lg text-rose-400 hover:bg-[var(--admin-error-bg)] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // Website Catalogue Sync Control
  if (effectivePageId === 'website_catalogue') {
    return (
      <div className="space-y-6">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'লাইভ ওয়েবসাইট প্রোডাক্ট ক্যাটালগ' : 'Website Synced Catalogue'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn
                ? 'কোন প্রোডাক্টগুলো পাবলিক ওয়েবসাইটে দেখাবে এবং হোমপেজ ব্যাজ এখান থেকে নিয়ন্ত্রণ করুন'
                : 'Control storefront visibility, Featured, Best Seller, and New Arrival badges in real time'}
            </p>
          </div>
          <div className="text-xs font-mono text-[var(--admin-success-text)] bg-[var(--admin-success-bg)] px-3 py-1.5 rounded-xl border border-[var(--admin-success-border)] tabular-nums">
            {products.filter((p) => p.status === 'Active' && p.showOnWebsite !== false).length} / {products.length} {isBn ? 'লাইভ' : 'Live on Site'}
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-3 px-3">{isBn ? 'পণ্য ও SKU' : 'Product & SKU'}</th>
                  <th className="py-3 px-3">{isBn ? 'মূল্য / অফার' : 'Price'}</th>
                  <th className="py-3 px-3">{isBn ? 'স্টক' : 'Stock'}</th>
                  <th className="py-3 px-3">{isBn ? 'ওয়েবসাইটে দেখান' : 'Website Visible'}</th>
                  <th className="py-3 px-3">Featured</th>
                  <th className="py-3 px-3">Best Seller</th>
                  <th className="py-3 px-3">New Arrival</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {products.map((p) => {
                  const isVisible = p.status === 'Active' && p.showOnWebsite !== false;
                  return (
                    <tr key={p.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <img src={p.image} alt={p.name} className="w-9 h-9 rounded-lg object-cover border border-[var(--admin-border)]" />
                          <div>
                            <div className="font-bold text-[var(--admin-text)]">{p.name}</div>
                            <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{p.sku} · {p.category}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-[var(--admin-text)]">
                        ৳{(p.offer > 0 ? p.offer : p.price).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-[var(--admin-soft-text)]">{p.stock} pcs</td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={async () => {
                            await onSaveProduct({ ...p, showOnWebsite: p.showOnWebsite === false ? true : false });
                            onNotify?.('success', `${p.name} website visibility updated.`);
                          }}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                            isVisible ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]' : 'bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)]'
                          }`}
                        >
                          {isVisible ? (isBn ? 'দৃশ্যমান' : 'Visible') : (isBn ? 'লুকানো' : 'Hidden')}
                        </button>
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => onSaveProduct({ ...p, isFeatured: !p.isFeatured })}
                          className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                            p.isFeatured ? 'bg-[#0F2342] text-white' : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                          }`}
                        >
                          {p.isFeatured ? 'ON' : 'OFF'}
                        </button>
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => onSaveProduct({ ...p, isBestSeller: !p.isBestSeller })}
                          className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                            p.isBestSeller ? 'bg-[#0F2342] text-white' : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                          }`}
                        >
                          {p.isBestSeller ? 'ON' : 'OFF'}
                        </button>
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => onSaveProduct({ ...p, isNewArrival: !p.isNewArrival })}
                          className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                            p.isNewArrival ? 'bg-[#0F2342] text-white' : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                          }`}
                        >
                          {p.isNewArrival ? 'ON' : 'OFF'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // All Product Analysis (BOTH SYSTEM + Unified 20-Section Analytics & Operations Hub)
  if (
    effectivePageId === 'all_product_analysis' ||
    pageId === 'all_product_analysis' ||
    pageId === 'products.all_analysis'
  ) {
    return (
      <AllProductAnalysisView
        userRole={userRole}
        onNotify={onNotify}
        onNavigate={onNavigate}
        lang={lang}
      />
    );
  }

  // Inventory Overview (includes embedded Stock Audit & Price History tab for zero regression)
  if (effectivePageId === 'inventory_overview') {
    const totalUnits = products.reduce((s, p) => s + (p.stock || 0), 0);
    const totalSellVal = products.reduce((s, p) => s + (p.stock || 0) * (p.offer > 0 ? p.offer : p.price), 0);
    const lowStockItems = products.filter((p) => p.stock > 0 && p.stock <= 2);
    const outOfStockItems = products.filter((p) => p.stock <= 0);
    const pendingQuarantine = inspections.filter((i) => !i.inspectedAt && i.condition === 'Pending Inspection');

    return (
      <div className="space-y-6">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Boxes className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'ইনভেন্টরি ও স্টক সামারি' : 'Inventory Overview'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'মোট স্টক, ওয়্যারহাউজ ডিস্ট্রিবিউশন এবং লো-স্টক সারসংক্ষেপ' : 'Real-time catalog stock units, valuation, and warehouse breakdown'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-[var(--admin-surface)] p-1 rounded-xl border border-[var(--admin-border)] text-xs">
              <button
                type="button"
                onClick={() => setOverviewSubTab('summary')}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  overviewSubTab === 'summary' ? 'bg-[#0F2342] text-white' : 'text-[var(--admin-text-muted)]'
                }`}
              >
                {isBn ? 'সামারি' : 'Overview'}
              </button>
              <button
                type="button"
                onClick={() => setOverviewSubTab('audit')}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  overviewSubTab === 'audit' ? 'bg-[#0F2342] text-white' : 'text-[var(--admin-text-muted)]'
                }`}
              >
                {isBn ? 'স্টক অডিট ও মূল্য ইতিহাস' : 'Stock Audit'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('goods_received')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] cursor-pointer inline-flex items-center gap-1.5"
            >
              <PackageCheck className="w-3.5 h-3.5" />
              <span>{isBn ? 'কোয়ারেন্টাইন ইনস্পেকশন' : 'Return Quarantine'} ({pendingQuarantine.length})</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('stock_adjustment')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#0F2342] text-white cursor-pointer"
            >
              {isBn ? 'স্টক অ্যাডজাস্ট' : 'Adjust Stock'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('low_stock_alerts')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
            >
              {isBn ? 'লো স্টক এলার্ট' : 'Low Stock'} ({lowStockItems.length + outOfStockItems.length})
            </button>
          </div>
        </div>

        {overviewSubTab === 'audit' ? (
          <StockAuditView
            products={products}
            audits={stockAudits}
            priceHistory={activePriceHistory}
            onSaveAudit={(rec) => {
              onSaveStockAudits([rec, ...stockAudits]);
              onNotify?.('success', isBn ? 'স্টক অডিট রেকর্ড সেভ হয়েছে।' : 'Stock audit entry saved.');
            }}
            onSavePriceChange={async (rec) => {
              if (onSavePriceHistory) {
                onSavePriceHistory(rec);
              } else {
                setPriceHistoryLocal((prev) => [rec, ...prev]);
              }
              const prod = products.find((p) => p.id === rec.productId);
              if (prod) {
                await onSaveProduct({ ...prod, price: rec.newPrice });
              }
              onNotify?.('success', isBn ? 'পণ্যের মূল্য আপডেট হয়েছে।' : 'Product price updated and logged.');
            }}
            onSyncProductStock={async (productId, physicalStock, auditId) => {
              const prod = products.find((p) => p.id === productId);
              if (!prod) return;
              const prevStock = prod.stock;
              await onSaveProduct({ ...prod, stock: physicalStock });
              onSaveStockAudits(
                stockAudits.map((a) => (a.id === auditId ? { ...a, status: 'Adjusted', difference: 0 } : a))
              );
              onAddStockMovement({
                id: `mv-audit-${Date.now()}`,
                date: new Date().toISOString().slice(0, 10),
                productId: prod.id,
                productName: prod.name,
                sku: prod.sku,
                type: 'Stock Adjustment',
                quantityChange: physicalStock - prevStock,
                previousStock: prevStock,
                newStock: physicalStock,
                warehouseName: warehouses[0]?.name || 'Central Office Warehouse',
                note: `Audit count sync #${auditId}`,
                performedBy: userRole,
              });
              onNotify?.('success', isBn ? 'সিস্টেম স্টক সিঙ্ক সম্পন্ন।' : 'System stock synced with audit count.');
            }}
            initialTab="stockAudit"
            lang={lang}
          />
        ) : (
        <>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'মোট SKU' : 'Total SKUs'}</div>
            <div className="text-2xl font-bold text-[var(--admin-text)] font-mono tabular-nums mt-1">{products.length}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'মোট মজুদ (পিস)' : 'Total Stock Units'}</div>
            <div className="text-2xl font-bold text-[var(--admin-soft-text)] font-mono tabular-nums mt-1">{totalUnits.toLocaleString()} pcs</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'ইনভেন্টরি বিক্রয় মূল্য' : 'Stock Valuation'}</div>
            <div className="text-2xl font-bold text-emerald-400 font-mono tabular-nums mt-1">৳{totalSellVal.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-rose-500/30">
            <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'জরুরি লো/আউট স্টক' : 'Critical (<=2 or 0)'}</div>
            <div className="text-2xl font-bold text-rose-400 font-mono tabular-nums mt-1">
              {lowStockItems.length + outOfStockItems.length}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('goods_received')}
            className="text-left p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-amber-500/35 hover:border-[#2563EB] transition-colors cursor-pointer"
          >
            <div className="text-xs text-amber-300 font-semibold">{isBn ? 'রিটার্ন কোয়ারেন্টাইন (অপেক্ষমাণ)' : 'Quarantine Inspection Queue'}</div>
            <div className="text-2xl font-bold text-amber-300 font-mono tabular-nums mt-1">
              {pendingQuarantine.length} pcs
            </div>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <h3 className="font-bold text-[var(--admin-text)] text-sm">{isBn ? 'ওয়্যারহাউজ ও আউটলেট' : 'Warehouses & Locations'}</h3>
            <div className="space-y-2 text-xs">
              {warehouses.map((w) => (
                <div key={w.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
                  <div>
                    <div className="font-bold text-[var(--admin-text)]">{w.name}</div>
                    <div className="text-[var(--admin-text-muted)]">{w.type} · {w.location}</div>
                  </div>
                  <span className="font-mono font-bold text-[var(--admin-soft-text)] tabular-nums">{w.totalItemStock} pcs</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <h3 className="font-bold text-[var(--admin-text)] text-sm">{isBn ? 'সাম্প্রতিক স্টক মুভমেন্ট' : 'Recent Stock Movements'}</h3>
            <div className="space-y-2 text-xs">
              {stockMovements.length === 0 ? (
                <p className="text-[var(--admin-text-muted)] py-6 text-center">{isBn ? 'কোনো মুভমেন্ট এখনো নেই।' : 'No recent stock movements.'}</p>
              ) : (
                stockMovements.slice(0, 6).map((m) => (
                  <div key={m.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-[var(--admin-text)]">{m.productName}</div>
                      <div className="text-[var(--admin-text-muted)]">{m.type} · {m.date}</div>
                    </div>
                    <span className={`font-mono font-bold tabular-nums ${m.quantityChange >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {m.quantityChange >= 0 ? `+${m.quantityChange}` : m.quantityChange} ({m.newStock})
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        </>
        )}
      </div>
    );
  }

  // Low Stock Alerts (<= 2 pcs threshold highlighted)
  if (effectivePageId === 'low_stock_alerts') {
    const lowProducts = products
      .filter((p) => p.stock <= 2)
      .sort((a, b) => a.stock - b.stock);

    return (
      <div className="space-y-6">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-amber-500/30 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              <span>{isBn ? 'লো-স্টক এলার্ট (২ পিস বা তার কম)' : 'Low Stock Alerts (2 pcs or fewer)'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'রিস্টক করতে পরিমাণ লিখে সাথে সাথে স্টক যোগ করুন' : 'Quickly restock critical SKUs with automatic ledger tracking'}
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-mono font-bold tabular-nums">
            {lowProducts.length} {isBn ? 'টি পণ্য জরুরি' : 'SKUs Alerted'}
          </span>
        </div>

        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-3 px-3">{isBn ? 'পণ্য' : 'Product'}</th>
                  <th className="py-3 px-3">SKU</th>
                  <th className="py-3 px-3">{isBn ? 'বর্তমান স্টক' : 'Current Stock'}</th>
                  <th className="py-3 px-3 text-right">{isBn ? 'দ্রুত রিস্টক' : 'Quick Restock'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {lowProducts.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-emerald-300 font-semibold">
                      {isBn ? 'সব পণ্যের স্টক ২ পিসের বেশি আছে।' : 'All products currently have more than 2 units in stock.'}
                    </td>
                  </tr>
                ) : (
                  lowProducts.map((p) => {
                    const addQty = restockInputs[p.id] ?? 10;
                    return (
                      <tr key={p.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <img src={p.image} alt={p.name} className="w-9 h-9 rounded-lg object-cover border border-[var(--admin-border)]" />
                            <div>
                              <div className="font-bold text-[var(--admin-text)]">{p.name}</div>
                              <div className="text-[11px] text-[var(--admin-text-muted)]">{p.category}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono text-[var(--admin-soft-text)]">{p.sku}</td>
                        <td className="py-3 px-3">
                          <span className={`px-2.5 py-1 rounded-full font-mono font-bold tabular-nums ${p.stock <= 0 ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'}`}>
                            {p.stock} pcs
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <input
                              type="number"
                              min={1}
                              value={addQty}
                              onChange={(e) =>
                                setRestockInputs((prev) => ({
                                  ...prev,
                                  [p.id]: Math.max(1, Number(e.target.value)),
                                }))
                              }
                              className="w-16 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono text-center outline-none"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                const nextStock = p.stock + addQty;
                                await onSaveProduct({
                                  ...p,
                                  stock: nextStock,
                                  status: p.status === 'Out of stock' ? 'Active' : p.status,
                                });
                                onAddStockMovement({
                                  id: `mv-${Date.now()}`,
                                  date: new Date().toISOString().slice(0, 10),
                                  productId: p.id,
                                  productName: p.name,
                                  sku: p.sku,
                                  type: 'Stock Adjustment',
                                  quantityChange: addQty,
                                  previousStock: p.stock,
                                  newStock: nextStock,
                                  warehouseName: warehouses[0]?.name || 'Central Office Warehouse',
                                  note: 'Low stock quick restock',
                                  performedBy: userRole,
                                });
                                onNotify?.('success', `${p.name} +${addQty} pcs restocked.`);
                              }}
                              className="px-3 py-1 rounded-lg bg-[#0F2342] text-white font-bold hover:bg-[#173461] cursor-pointer"
                            >
                              {isBn ? 'স্টক যোগ' : 'Add Stock'}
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
      </div>
    );
  }

  // Stock Ledger
  if (effectivePageId === 'stock_ledger') {
    const filteredMovements = stockMovements.filter((m) => {
      const matchType = ledgerType === 'All' || m.type === ledgerType;
      const q = ledgerSearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        m.productName.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        (m.referenceId || '').toLowerCase().includes(q);
      return matchType && matchSearch;
    });

    return (
      <div className="space-y-6">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'স্টক লেজার ও মুভমেন্ট হিস্ট্রি' : 'Stock Ledger & Movements'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'প্রতিটি অর্ডার ডিডাকশন, অ্যাডজাস্টমেন্ট, GRN এবং ট্রান্সফার রেকর্ড' : 'Complete chronological audit trail of all stock additions and deductions'}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <input
              value={ledgerSearch}
              onChange={(e) => setLedgerSearch(e.target.value)}
              placeholder={isBn ? 'পণ্য বা SKU খুঁজুন...' : 'Search product or SKU...'}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none"
            />
            <select
              value={ledgerType}
              onChange={(e) => setLedgerType(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none"
            >
              <option value="All">{isBn ? 'সকল ধরন' : 'All Types'}</option>
              <option value="Order Deduction">Order Deduction</option>
              <option value="Stock Adjustment">Stock Adjustment</option>
              <option value="Purchase Received">Purchase Received</option>
              <option value="Transfer Out">Transfer Out</option>
              <option value="Transfer In">Transfer In</option>
              <option value="Return Restock">Return Restock</option>
            </select>
          </div>
        </div>

        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-3 px-3">{isBn ? 'তারিখ' : 'Date'}</th>
                  <th className="py-3 px-3">{isBn ? 'পণ্য ও SKU' : 'Product'}</th>
                  <th className="py-3 px-3">{isBn ? 'ধরন' : 'Movement Type'}</th>
                  <th className="py-3 px-3">{isBn ? 'পরিবর্তন' : 'Qty Change'}</th>
                  <th className="py-3 px-3">{isBn ? 'পূর্ব → নতুন স্টক' : 'Balance'}</th>
                  <th className="py-3 px-3">{isBn ? 'ওয়্যারহাউজ / নোট' : 'Location / Note'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredMovements.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো স্টক মুভমেন্ট পাওয়া যায়নি।' : 'No stock movements recorded yet.'}
                    </td>
                  </tr>
                ) : (
                  filteredMovements.map((m) => {
                    const matchedProd = products.find((p) => p.id === m.productId || (m.sku && p.sku === m.sku));
                    return (
                    <tr key={m.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="py-3 px-3 font-mono text-[var(--admin-text-muted)]">{m.date}</td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          {matchedProd?.image ? (
                            <img src={matchedProd.image} alt={m.productName} className="w-8 h-8 rounded-lg object-cover border border-[var(--admin-border)] shrink-0" />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-center shrink-0">
                              <Package className="w-4 h-4 text-[var(--admin-text-muted)]" />
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-[var(--admin-text)]">{m.productName}</div>
                            <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{m.sku}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)] text-[10px] font-bold">
                          {m.type}
                        </span>
                      </td>
                      <td className={`py-3 px-3 font-mono font-bold tabular-nums ${m.quantityChange >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {m.quantityChange >= 0 ? `+${m.quantityChange}` : m.quantityChange} pcs
                      </td>
                      <td className="py-3 px-3 font-mono text-[var(--admin-text)] tabular-nums">
                        {m.previousStock} → {m.newStock} pcs
                      </td>
                      <td className="py-3 px-3 text-[var(--admin-text-muted)]">
                        <div>{m.warehouseName || '—'}</div>
                        {m.note && <div className="text-[11px] opacity-80">{m.note}</div>}
                      </td>
                    </tr>
                  );})
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Return Inventory History Section (Dress / Skincare / Beauty Parlour Isolation) */}
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#2563EB]" />
                <span>{isBn ? 'রিটার্ন ইনভেন্টরি হিস্ট্রি (Dress / Skincare / Beauty Parlour)' : 'Return Inventory Update History (Category-Isolated)'}</span>
              </h3>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                {isBn
                  ? 'Accept Return হওয়ার পর প্রতিটি রিটার্ন আইটেমের স্টক পূর্ব, যোগ ও পরবর্তী ব্যালেন্স রেকর্ড'
                  : 'Complete audit log of returned Dress, Skincare, and Beauty Parlour items upon Admin acceptance'}
              </p>
            </div>
            <span className="text-xs text-[var(--admin-text-muted)] tabular-nums">
              {returnInventoryHistory.length} {isBn ? 'টি এন্ট্রি' : 'entries'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2.5 px-3">Date & Time</th>
                  <th className="py-2.5 px-3">Return Ref ID</th>
                  <th className="py-2.5 px-3">Order ID</th>
                  <th className="py-2.5 px-3">Product Name</th>
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Inventory Type</th>
                  <th className="py-2.5 px-3">Condition</th>
                  <th className="py-2.5 px-3 text-right">Return Qty</th>
                  <th className="py-2.5 px-3 text-right">Before</th>
                  <th className="py-2.5 px-3 text-right">Added</th>
                  <th className="py-2.5 px-3 text-right">After</th>
                  <th className="py-2.5 px-3">Accepted By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {returnInventoryHistory.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="py-8 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো রিটার্ন ইনভেন্টরি আপডেট এখনো রেকর্ড হয়নি।' : 'No return inventory updates recorded yet.'}
                    </td>
                  </tr>
                ) : (
                  returnInventoryHistory
                    .filter((h) => {
                      const q = ledgerSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        h.productName.toLowerCase().includes(q) ||
                        h.productCode.toLowerCase().includes(q) ||
                        h.returnRefId.toLowerCase().includes(q) ||
                        h.orderId.toLowerCase().includes(q)
                      );
                    })
                    .map((h) => (
                      <tr key={h.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--admin-text-muted)] whitespace-nowrap">
                          {new Date(h.acceptedAt).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-[#2563EB] whitespace-nowrap">{h.returnRefId}</td>
                        <td className="py-2.5 px-3 font-mono text-[var(--admin-text)] whitespace-nowrap">#{h.orderId}</td>
                        <td className="py-2.5 px-3 font-semibold text-[var(--admin-text)]">{h.productName}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--admin-text-muted)]">{h.productCode}</td>
                        <td className="py-2.5 px-3 text-[var(--admin-text)]">{h.category}</td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[10px] font-bold">
                            {h.inventoryType}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[10px] font-bold">
                            {h.productCondition}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">{h.returnQuantity}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">{h.stockBefore}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-emerald-400">
                          {h.stockAdded > 0 ? `+${h.stockAdded}` : '0'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">{h.stockAfter}</td>
                        <td className="py-2.5 px-3 text-[var(--admin-text)] whitespace-nowrap">{h.acceptedBy}</td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Stock Transfers (Strictly From Location -> To Location, Multi-Product Batch)
  if (effectivePageId === 'stock_transfers') {
    const trSearchMatches = products.filter((p) => {
      const q = trSearch.trim().toLowerCase();
      return !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || String(p.id).includes(q);
    }).slice(0, 8);

    const addToTransferCart = (prod: Product, qty = Math.max(1, trQty)) => {
      if (prod.stock <= 0) {
        onNotify?.('error', `${prod.name} has 0 stock available to transfer.`);
        return;
      }
      setTrCart((prev) => {
        const exists = prev.find((i) => i.productId === prod.id);
        if (exists) {
          const nextQty = exists.qty + qty;
          if (nextQty > prod.stock) {
            onNotify?.('warning', `Maximum available stock for ${prod.name} is ${prod.stock} pcs.`);
            return prev.map((i) => (i.productId === prod.id ? { ...i, qty: prod.stock } : i));
          }
          return prev.map((i) => (i.productId === prod.id ? { ...i, qty: nextQty } : i));
        }
        return [...prev, { productId: prod.id, productName: prod.name, sku: prod.sku, qty: Math.min(qty, prod.stock) }];
      });
    };

    const handleCreateTransfer = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!trFrom || !trTo || trFrom === trTo) {
        onNotify?.('error', isBn ? 'উৎস এবং গন্তব্য একই হতে পারবে না।' : 'From Location and To Location must be different.');
        return;
      }
      const fallbackProd = products.find((p) => p.id === trProductId) || products[0];
      const itemsToTransfer =
        trCart.length > 0
          ? trCart
          : fallbackProd
          ? [{ productId: fallbackProd.id, productName: fallbackProd.name, sku: fallbackProd.sku, qty: Math.max(1, trQty) }]
          : [];
      if (itemsToTransfer.length === 0) {
        onNotify?.('error', 'Select at least one product to transfer.');
        return;
      }

      for (const item of itemsToTransfer) {
        if (!Number.isFinite(item.qty) || item.qty <= 0) {
          onNotify?.('error', `Transfer quantity for ${item.productName} must be positive.`);
          return;
        }
        const prod = products.find((p) => p.id === item.productId);
        if (!prod) {
          onNotify?.('error', `Product ${item.productName} no longer exists.`);
          return;
        }
        if (prod.stock < item.qty) {
          onNotify?.('error', `Insufficient stock for ${prod.name}: available ${prod.stock}, requested ${item.qty}.`);
          return;
        }
      }

      setTrBusy(true);
      try {
        if (onTransferStock) {
          const res = await onTransferStock({
            fromLocation: trFrom,
            toLocation: trTo,
            items: itemsToTransfer,
            note: trNote.trim() || undefined,
          });
          if (res.ok) {
            setTrNote('');
            setTrCart([]);
          }
          return;
        }

        const inferredMode: StockTransferRecord['transferMode'] =
          trFrom.toLowerCase().includes('office') && !trTo.toLowerCase().includes('office')
            ? 'Office to Showroom'
            : !trFrom.toLowerCase().includes('office') && trTo.toLowerCase().includes('office')
            ? 'Showroom to Office'
            : 'Warehouse Transfer';
        const nextTransfer: StockTransferRecord = {
          id: `TRF-${Date.now().toString().slice(-5)}`,
          date: new Date().toISOString().slice(0, 10),
          transferMode: inferredMode,
          fromLocation: trFrom,
          toLocation: trTo,
          items: itemsToTransfer,
          status: 'Pending',
          note: trNote.trim() || undefined,
          createdBy: actorName,
        };
        onSaveStockTransfers([nextTransfer, ...stockTransfers]);
        setTrNote('');
        setTrCart([]);
        onNotify?.('success', isBn ? `${itemsToTransfer.length} টি পণ্যের স্টক ট্রান্সফার তৈরি হয়েছে।` : `Batch stock transfer (${itemsToTransfer.length} items) created.`);
      } finally {
        setTrBusy(false);
      }
    };

    const handleCompleteTransfer = async (tr: StockTransferRecord) => {
      onSaveStockTransfers(
        stockTransfers.map((item) => (item.id === tr.id ? { ...item, status: 'Completed' } : item))
      );
      const updatedMap = new Map<number, Product>();
      tr.items.forEach((it) => {
        const prod = products.find((p) => p.id === it.productId);
        if (!prod) return;
        const curStock = prod.stock ?? 0;
        const prevWh = prod.warehouseStocks || { office: curStock, showroom: 0 };
        const isFromOffice = tr.fromLocation.toLowerCase().includes('office') || tr.fromLocation.toLowerCase().includes('central');
        const isToOffice = tr.toLocation.toLowerCase().includes('office') || tr.toLocation.toLowerCase().includes('central');
        const nextWh = { ...prevWh };
        if (isFromOffice) nextWh.office = Math.max(0, (nextWh.office ?? curStock) - it.qty);
        else nextWh.showroom = Math.max(0, (nextWh.showroom ?? 0) - it.qty);
        if (isToOffice) nextWh.office = (nextWh.office ?? 0) + it.qty;
        else nextWh.showroom = (nextWh.showroom ?? 0) + it.qty;
        nextWh[tr.fromLocation] = Math.max(0, (nextWh[tr.fromLocation] ?? (isFromOffice ? prevWh.office : prevWh.showroom) ?? 0) - it.qty);
        nextWh[tr.toLocation] = (nextWh[tr.toLocation] ?? 0) + it.qty;

        updatedMap.set(prod.id, { ...prod, warehouseStocks: nextWh });

        onAddStockMovement({
          id: `mv-trf-out-${Date.now()}-${it.productId}`,
          date: new Date().toISOString().slice(0, 10),
          productId: it.productId,
          productName: it.productName,
          sku: it.sku,
          type: 'Transfer Out',
          quantityChange: -it.qty,
          previousStock: curStock,
          newStock: curStock,
          referenceId: tr.id,
          warehouseName: tr.fromLocation,
          note: `${tr.fromLocation} → ${tr.toLocation}${tr.note ? ` · ${tr.note}` : ''}`,
          performedBy: actorName,
        });
        onAddStockMovement({
          id: `mv-trf-in-${Date.now() + 1}-${it.productId}`,
          date: new Date().toISOString().slice(0, 10),
          productId: it.productId,
          productName: it.productName,
          sku: it.sku,
          type: 'Transfer In',
          quantityChange: it.qty,
          previousStock: curStock,
          newStock: curStock,
          referenceId: tr.id,
          warehouseName: tr.toLocation,
          note: `Received from ${tr.fromLocation} at ${tr.toLocation}`,
          performedBy: actorName,
        });
      });

      if (updatedMap.size > 0) {
        if (onSaveProductsBatch) {
          onSaveProductsBatch(products.map((p) => updatedMap.get(p.id) || p));
        } else {
          for (const updatedProd of updatedMap.values()) {
            await onSaveProduct(updatedProd);
          }
        }
      }
      onNotify?.('success', isBn ? `${tr.id} ট্রান্সফার ও ওয়্যারহাউজ ব্যালেন্স সম্পন্ন হয়েছে।` : `${tr.id} completed & warehouse stocks updated.`);
    };

    return (
      <div className="space-y-6">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-[#2563EB]" />
            <span>{isBn ? 'স্টক ট্রান্সফার' : 'Stock Transfers'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'From Location এবং To Location নির্বাচন করে একাধিক পণ্যের স্টক ট্রান্সফার করুন'
              : 'Transfer single or multiple products cleanly between From Location and To Location'}
          </p>
        </div>

        <form onSubmit={handleCreateTransfer} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[var(--admin-text)] font-semibold mb-1">{isBn ? 'কোথা থেকে (From Location)' : 'From Location *'}</label>
              <select
                value={trFrom}
                onChange={(e) => setTrFrom(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
              >
                {locationOptions.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[var(--admin-text)] font-semibold mb-1">{isBn ? 'কোথায় (To Location)' : 'To Location *'}</label>
              <select
                value={trTo}
                onChange={(e) => setTrTo(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
              >
                {locationOptions.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Multi-product search & batch picker */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-[var(--admin-border)]">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={trSearch}
                    onChange={(e) => setTrSearch(e.target.value)}
                    placeholder={isBn ? 'পণ্য বা কোড লিখে ট্রান্সফার কার্টে যোগ করুন...' : 'Search by Dress Name, SKU, or ALV-... code...'}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                  />
                </div>
                <input
                  type="number"
                  min={1}
                  value={trQty}
                  onChange={(e) => setTrQty(Math.max(1, Number(e.target.value)))}
                  className="w-20 px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono text-center outline-none"
                  title="Default qty"
                />
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {trSearchMatches.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <div className="flex items-center gap-2 min-w-0">
                      {p.image && <img src={p.image} alt={p.name} className="w-8 h-8 rounded-lg object-cover shrink-0" />}
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--admin-text)] truncate">{p.name}</div>
                        <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{p.sku} · Stock: {p.stock}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={p.stock <= 0}
                      onClick={() => { setTrProductId(p.id); addToTransferCart(p, trQty); }}
                      className="px-2.5 py-1 rounded-lg bg-[#0F2342] text-white font-bold hover:bg-[#173461] disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      + {isBn ? 'যোগ' : 'Add'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--admin-text)]">
                  {isBn ? 'ট্রান্সফার ব্যাচ কার্ট' : 'Transfer Batch Queue'} ({trCart.length})
                </span>
                {trCart.length > 0 && (
                  <button type="button" onClick={() => setTrCart([])} className="text-[11px] text-rose-400 cursor-pointer">
                    {isBn ? 'সব খালি করুন' : 'Clear'}
                  </button>
                )}
              </div>
              {trCart.length === 0 ? (
                <div className="py-8 text-center text-[var(--admin-text-muted)]">
                  {isBn ? 'বাম পাশ থেকে একাধিক পণ্য কার্টে যোগ করুন।' : 'Click "+ Add" on one or more products to queue batch transfer.'}
                </div>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {trCart.map((it) => (
                    <div key={it.productId} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--admin-text)] truncate">{it.productName}</div>
                        <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{it.sku}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="number"
                          min={1}
                          value={it.qty}
                          onChange={(e) =>
                            setTrCart((prev) =>
                              prev.map((row) =>
                                row.productId === it.productId ? { ...row, qty: Math.max(1, Number(e.target.value)) } : row
                              )
                            )
                          }
                          className="w-14 px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center font-mono text-[var(--admin-text)]"
                        />
                        <button
                          type="button"
                          onClick={() => setTrCart((prev) => prev.filter((row) => row.productId !== it.productId))}
                          className="p-1 text-rose-400 hover:bg-[var(--admin-error-bg)] rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2 pt-2">
                <input
                  value={trNote}
                  onChange={(e) => setTrNote(e.target.value)}
                  placeholder={isBn ? 'চালান নম্বর বা নোট...' : 'Chalan / dispatch note...'}
                  className="flex-1 px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
                <button
                  type="submit"
                  disabled={trBusy}
                  className="px-4 py-2 rounded-xl bg-[#0F2342] text-white font-bold hover:bg-[#173461] disabled:opacity-40 cursor-pointer shrink-0"
                >
                  {trBusy ? 'Processing...' : isBn ? 'ট্রান্সফার সম্পন্ন করুন' : 'Submit Transfer'}
                </button>
              </div>
            </div>
          </div>
        </form>

        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-3 px-3">ID & Date</th>
                  <th className="py-3 px-3">{isBn ? 'রুট' : 'From → To'}</th>
                  <th className="py-3 px-3">{isBn ? 'পণ্য ও পরিমাণ' : 'Items'}</th>
                  <th className="py-3 px-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                  <th className="py-3 px-3 text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {stockTransfers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো স্টক ট্রান্সফার রেকর্ড নেই।' : 'No stock transfers recorded yet.'}
                    </td>
                  </tr>
                ) : (
                  stockTransfers.map((tr) => (
                    <tr key={tr.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="py-3 px-3 font-mono">
                        <div className="font-bold text-[var(--admin-text)]">{tr.id}</div>
                        <div className="text-[11px] text-[var(--admin-text-muted)]">{tr.date}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-[var(--admin-text)] font-semibold">{tr.fromLocation} → {tr.toLocation}</div>
                        {tr.note && <div className="text-[11px] text-[var(--admin-text-muted)]">{tr.note}</div>}
                      </td>
                      <td className="py-3 px-3">
                        {tr.items.map((it, idx) => (
                          <div key={idx} className="text-[var(--admin-text)]">
                            {it.productName} <span className="font-mono text-[#2563EB]">x{it.qty}</span>
                          </div>
                        ))}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            tr.status === 'Completed'
                              ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                              : tr.status === 'In Transit'
                              ? 'bg-sky-500/20 text-sky-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {tr.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {tr.status !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => handleCompleteTransfer(tr)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border border-[var(--admin-success-border)] font-bold cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{isBn ? 'সম্পন্ন করুন' : 'Complete'}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Stock Adjustment with Product Code Search, Reason Selector & Multi-Product Queue
  if (effectivePageId === 'stock_adjustment') {
    const selectedProduct = products.find((p) => p.id === adjProductId) || products[0];
    const filteredCards = products.filter((p) => {
      const q = adjSearch.trim().toLowerCase();
      return (
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        String(p.id).includes(q)
      );
    });

    const addToAdjQueue = (prodId: number) => {
      setAdjQueue((prev) => {
        const exists = prev.find((q) => q.productId === prodId);
        if (exists) {
          return prev.map((q) => (q.productId === prodId ? { ...q, mode: adjMode, qty: Math.max(0, Number(adjQty)), reason: adjReason } : q));
        }
        return [...prev, { productId: prodId, mode: adjMode, qty: Math.max(0, Number(adjQty)), reason: adjReason }];
      });
    };

    const handleApplyAdjustment = async (e: React.FormEvent) => {
      e.preventDefault();
      const targets =
        adjQueue.length > 0
          ? adjQueue
          : selectedProduct
          ? [{ productId: selectedProduct.id, mode: adjMode, qty: Math.max(0, Number(adjQty)), reason: adjReason }]
          : [];
      if (targets.length === 0) return;

      setAdjBusy(true);
      try {
        if (onBatchStockAdjust) {
          const entries = targets.map((t) => ({
            productId: t.productId,
            adjustType: (t.mode === 'add' ? 'Add' : t.mode === 'deduct' ? 'Deduct' : 'Set Exact') as 'Add' | 'Deduct' | 'Set Exact',
            qty: Math.max(0, Number(t.qty)),
            location: adjWarehouse,
            reason: t.reason || adjReason || 'Stock Adjustment',
            note: adjNote.trim() || undefined,
          }));
          const res = await onBatchStockAdjust(entries);
          if (res.ok) {
            setAdjQueue([]);
            setAdjNote('');
          }
          return;
        }

        const updatedMap = new Map<number, Product>();
        targets.forEach((t, idx) => {
          const prod = products.find((p) => p.id === t.productId);
          if (!prod) return;
          const qtyVal = Math.max(0, Number(t.qty));
          const nextStock =
            t.mode === 'add'
              ? prod.stock + qtyVal
              : t.mode === 'deduct'
              ? Math.max(0, prod.stock - qtyVal)
              : qtyVal;
          const delta = nextStock - prod.stock;
          updatedMap.set(prod.id, {
            ...prod,
            stock: nextStock,
            status: nextStock > 0 && prod.status === 'Out of stock' ? 'Active' : nextStock <= 0 ? 'Out of stock' : prod.status,
          });
          onAddStockMovement({
            id: `mv-adj-${Date.now()}-${idx}-${prod.id}`,
            date: new Date().toISOString().slice(0, 10),
            productId: prod.id,
            productName: prod.name,
            sku: prod.sku,
            type: 'Stock Adjustment',
            quantityChange: delta,
            previousStock: prod.stock,
            newStock: nextStock,
            warehouseName: adjWarehouse,
            note: `${t.reason || adjReason}${adjNote.trim() ? ` · ${adjNote.trim()}` : ''}`,
            performedBy: actorName,
          });
        });

        if (updatedMap.size > 0) {
          if (onSaveProductsBatch) {
            onSaveProductsBatch(products.map((p) => updatedMap.get(p.id) || p));
          } else {
            for (const up of updatedMap.values()) {
              await onSaveProduct(up);
            }
          }
        }

        onNotify?.(
          'success',
          isBn
            ? `${updatedMap.size} টি পণ্যের স্টক অ্যাডজাস্টমেন্ট সম্পন্ন হয়েছে।`
            : `Adjusted stock for ${updatedMap.size} product(s).`
        );
        setAdjQueue([]);
        setAdjNote('');
      } finally {
        setAdjBusy(false);
      }
    };

    return (
      <div className="space-y-6">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-[#2563EB]" />
                <span>{isBn ? 'স্টক অ্যাডজাস্টমেন্ট ও ব্যাচ পিক-বোর্ড' : 'Stock Adjustment (Single & Batch)'}</span>
              </h2>
              <p className="text-xs text-[var(--admin-text-muted)]">
                {isBn
                  ? 'সরাসরি একটি পণ্য আপডেট করুন অথবা একাধিক পণ্য ব্যাচ কিউ-তে যোগ করে একসাথে অ্যাডজাস্ট করুন'
                  : 'Search by Dress Name or Product Code (ALV-...), choose adjustment type & reason, or queue a multi-product batch'}
              </p>
            </div>
            {selectedProduct && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs">
                {selectedProduct.image && <img src={selectedProduct.image} alt={selectedProduct.name} className="w-6 h-6 rounded object-cover" />}
                <span className="text-[var(--admin-text-muted)] font-mono">{selectedProduct.sku}</span>
                <span className="font-bold text-[var(--admin-text)]">{selectedProduct.name}</span>
                <span className="font-mono font-bold text-[var(--admin-soft-text)] tabular-nums">{selectedProduct.stock} pcs</span>
              </div>
            )}
          </div>

          <form onSubmit={handleApplyAdjustment} className="space-y-3 text-xs pt-3 border-t border-[var(--admin-border)]">
            <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'পণ্য বা কোড খুঁজুন' : 'Search Product / Code (ALV-...)'}</label>
                <div className="relative mb-1.5">
                  <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={adjSearch}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAdjSearch(val);
                      const exact = products.find((p) => p.sku.toLowerCase() === val.trim().toLowerCase());
                      if (exact) setAdjProductId(exact.id);
                    }}
                    placeholder="Type Dress Name or ALV-... code..."
                    className="w-full pl-8 pr-3 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                  />
                </div>
                <select
                  value={selectedProduct?.id || 0}
                  onChange={(e) => setAdjProductId(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                >
                  {filteredCards.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku} · {p.stock} pcs)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'অপারেশন' : 'Adjustment Type'}</label>
                <select
                  value={adjMode}
                  onChange={(e) => setAdjMode(e.target.value as 'add' | 'deduct' | 'set')}
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                >
                  <option value="add">{isBn ? 'যোগ (+ Add)' : '+ Add Stock'}</option>
                  <option value="deduct">{isBn ? 'বিয়োগ (- Deduct)' : '- Deduct Stock'}</option>
                  <option value="set">{isBn ? 'নতুন সেট (= Set)' : '= Set Exact Qty'}</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'পরিমাণ' : 'Quantity'}</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={adjQty}
                  onChange={(e) => setAdjQty(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ওয়্যারহাউজ / লোকেশন' : 'Location'}</label>
                <select
                  value={adjWarehouse}
                  onChange={(e) => setAdjWarehouse(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                >
                  {locationOptions.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end gap-1.5">
                {selectedProduct && (
                  <button
                    type="button"
                    onClick={() => addToAdjQueue(selectedProduct.id)}
                    className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold cursor-pointer shrink-0"
                  >
                    + {isBn ? 'কিউ' : 'Queue'}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={adjBusy}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#0F2342] text-white font-bold hover:bg-[#173461] disabled:opacity-40 cursor-pointer"
                >
                  {adjBusy
                    ? 'Saving...'
                    : adjQueue.length > 0
                    ? isBn ? `ব্যাচ আপডেট (${adjQueue.length})` : `Apply Batch (${adjQueue.length})`
                    : isBn ? 'স্টক আপডেট' : 'Apply Update'}
                </button>
              </div>
            </div>

            {adjQueue.length > 0 && (
              <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[#2563EB]/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--admin-text)]">
                    {isBn ? 'ব্যাচ অ্যাডজাস্টমেন্ট কিউ' : 'Queued Batch Adjustments'} ({adjQueue.length})
                  </span>
                  <button type="button" onClick={() => setAdjQueue([])} className="text-[11px] text-rose-400 cursor-pointer">
                    {isBn ? 'সব মুছুন' : 'Clear Queue'}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {adjQueue.map((item) => {
                    const p = products.find((prod) => prod.id === item.productId);
                    if (!p) return null;
                    return (
                      <div key={item.productId} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                        <div className="flex items-center gap-2 min-w-0">
                          {p.image && <img src={p.image} alt={p.name} className="w-9 h-9 rounded-lg object-cover shrink-0" />}
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--admin-text)] truncate">{p.name}</div>
                            <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                              {p.sku} · Now: {p.stock} · {adjWarehouse}
                            </div>
                            <div className="text-[10px] text-[var(--admin-soft-text)] truncate">{item.reason || adjReason}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <select
                            value={item.mode}
                            onChange={(e) =>
                              setAdjQueue((prev) =>
                                prev.map((q) => (q.productId === item.productId ? { ...q, mode: e.target.value as 'add' | 'deduct' | 'set' } : q))
                              )
                            }
                            className="px-1.5 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px] font-bold text-[var(--admin-text)]"
                          >
                            <option value="add">+</option>
                            <option value="deduct">-</option>
                            <option value="set">=</option>
                          </select>
                          <input
                            type="number"
                            min={0}
                            value={item.qty}
                            onChange={(e) =>
                              setAdjQueue((prev) =>
                                prev.map((q) => (q.productId === item.productId ? { ...q, qty: Math.max(0, Number(e.target.value)) } : q))
                              )
                            }
                            className="w-12 px-1.5 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center font-mono text-[var(--admin-text)]"
                          />
                          <button
                            type="button"
                            onClick={() => setAdjQueue((prev) => prev.filter((q) => q.productId !== item.productId))}
                            className="p-1 text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'কারণ *' : 'Adjustment Reason *'}</label>
                <select
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                >
                  <option value="Physical Count Recount">Physical Count Recount</option>
                  <option value="Showroom Display Correction">Showroom Display Correction</option>
                  <option value="Damaged / Defective Write-off">Damaged / Defective Write-off</option>
                  <option value="Supplier Return / Short Supply">Supplier Return / Short Supply</option>
                  <option value="Opening Stock Correction">Opening Stock Correction</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'বিস্তারিত নোট' : 'Reference Notes'}</label>
                <input
                  value={adjNote}
                  onChange={(e) => setAdjNote(e.target.value)}
                  placeholder={isBn ? 'অ্যাডজাস্টমেন্টের বিস্তারিত নোট লিখুন...' : 'Optional reference notes (e.g., shelf recount batch, damaged pieces)...'}
                  className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>
            </div>
          </form>
        </div>

        {/* Visual Product Selector Cards right below form */}
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'দ্রুত পণ্য নির্বাচন বোর্ড (ছবি, সিরিয়াল ও SKU)' : 'Visual Product Selector (Click to Select or Add to Batch)'}
            </h3>
            <div className="relative w-64">
              <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={adjSearch}
                onChange={(e) => setAdjSearch(e.target.value)}
                placeholder={isBn ? 'নাম বা কোড খুঁজুন...' : 'Filter product, SKU or code...'}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {filteredCards.map((p, idx) => {
              const isSelected = selectedProduct?.id === p.id;
              const isQueued = adjQueue.some((q) => q.productId === p.id);
              return (
                <div
                  key={p.id}
                  onClick={() => setAdjProductId(p.id)}
                  className={`text-left rounded-xl overflow-hidden border transition-all cursor-pointer ${
                    isSelected || isQueued
                      ? 'bg-[var(--admin-surface)] border-[#2563EB] ring-1 ring-[#2563EB]'
                      : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'
                  }`}
                >
                  <div className="h-24 bg-[var(--admin-surface-alt)] relative">
                    {p.image ? (
                      <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="w-5 h-5 text-[var(--admin-text-muted)]" />
                      </div>
                    )}
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#0B0F17]/75 text-white font-mono font-bold text-[10px]">
                      {idx + 1}
                    </span>
                    <span className={`absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold tabular-nums ${p.stock <= 2 ? 'bg-rose-950/90 text-rose-300' : 'bg-[var(--admin-success-bg)]/95 text-[var(--admin-success-text)]'}`}>
                      {p.stock} pcs
                    </span>
                  </div>
                  <div className="p-2.5 space-y-1">
                    <div className="text-[10px] font-mono text-[#2563EB] truncate">{p.sku}</div>
                    <div className="text-xs font-semibold text-[var(--admin-text)] truncate">{p.name}</div>
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setAdjProductId(p.id);
                        addToAdjQueue(p.id);
                      }}
                      className="w-full py-1 rounded-lg bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] text-[10px] font-bold hover:bg-[#0F2342] hover:text-white cursor-pointer"
                    >
                      {isQueued ? (isBn ? 'কিউ-তে যুক্ত ✓' : 'Queued ✓') : (isBn ? '+ ব্যাচে যোগ' : '+ Queue')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Stock Audit & Price History
  if (pageId === 'stock_audit' || pageId === 'stockAudit' || pageId === 'price_history' || pageId === 'priceHistory') {
    return (
      <StockAuditView
        products={products}
        audits={stockAudits}
        priceHistory={activePriceHistory}
        onSaveAudit={(rec) => {
          onSaveStockAudits([rec, ...stockAudits]);
          onNotify?.('success', isBn ? 'স্টক অডিট রেকর্ড সেভ হয়েছে।' : 'Stock audit entry saved.');
        }}
        onSavePriceChange={async (rec) => {
          if (onSavePriceHistory) {
            onSavePriceHistory(rec);
          } else {
            setPriceHistoryLocal((prev) => [rec, ...prev]);
          }
          const prod = products.find((p) => p.id === rec.productId);
          if (prod) {
            await onSaveProduct({ ...prod, price: rec.newPrice });
          }
          onNotify?.('success', isBn ? 'পণ্যের মূল্য আপডেট হয়েছে।' : 'Product price updated and logged.');
        }}
        onSyncProductStock={async (productId, physicalStock, auditId) => {
          const prod = products.find((p) => p.id === productId);
          if (!prod) return;
          const prevStock = prod.stock;
          await onSaveProduct({ ...prod, stock: physicalStock });
          onSaveStockAudits(
            stockAudits.map((a) => (a.id === auditId ? { ...a, status: 'Adjusted', difference: 0 } : a))
          );
          onAddStockMovement({
            id: `mv-audit-${Date.now()}`,
            date: new Date().toISOString().slice(0, 10),
            productId: prod.id,
            productName: prod.name,
            sku: prod.sku,
            type: 'Stock Adjustment',
            quantityChange: physicalStock - prevStock,
            previousStock: prevStock,
            newStock: physicalStock,
            warehouseName: warehouses[0]?.name || 'Central Office Warehouse',
            note: `Audit count sync #${auditId}`,
            performedBy: userRole,
          });
          onNotify?.('success', isBn ? 'সিস্টেম স্টক সিঙ্ক সম্পন্ন।' : 'System stock synced with audit count.');
        }}
        initialTab={pageId === 'price_history' || pageId === 'priceHistory' ? 'priceHistory' : 'stockAudit'}
        lang={lang}
      />
    );
  }

  // Warehouses, Suppliers, Purchase Orders, Purchase List & GRN + Returned Exchange Quarantine Inspection
  if (
    effectivePageId === 'warehouses' ||
    effectivePageId === 'suppliers' ||
    effectivePageId === 'purchase_orders' ||
    effectivePageId === 'purchase_list' ||
    effectivePageId === 'goods_received'
  ) {
    const canInspect = permissionService.hasExchangePermission(userRole, 'exchange.inspect_returned_product');
    const canApproveReentry = permissionService.hasExchangePermission(userRole, 'exchange.approve_stock_reentry');
    const visibleInspections =
      inspFilter === 'pending'
        ? inspections.filter((i) => !i.inspectedAt && !i.stockReentered)
        : inspections;

    const handleSubmitInspection = async (insp: ReturnedInspectionRecord, condition: ReturnedInspectionRecord['condition']) => {
      if (!onInspectReturnedProduct) return;
      if (!canInspect) {
        onNotify?.('error', isBn ? 'ইনস্পেকশন করার অনুমতি নেই' : 'Permission denied: exchange.inspect_returned_product required');
        return;
      }
      const approveRestock = condition === 'Good / Resellable';
      if (approveRestock && !canApproveReentry) {
        onNotify?.('error', isBn ? 'স্টকে ফেরত পাঠানোর অনুমোদন নেই' : 'Permission denied: exchange.approve_stock_reentry required');
        return;
      }
      setInspBusyId(insp.id);
      const matchedProduct =
        insp.productId
          ? products.find((p) => p.id === insp.productId)
          : products.find((p) => insp.productName.toLowerCase().includes(p.name.toLowerCase()));
      const res = await onInspectReturnedProduct({
        inspectionId: insp.id,
        condition,
        approveStockReentry: approveRestock,
        productId: matchedProduct?.id ?? insp.productId ?? null,
        note: inspNoteMap[insp.id] || insp.note || `Graded as ${condition}`,
      });
      setInspBusyId(null);
      if (!res.ok) {
        onNotify?.('error', res.error || 'Failed to save inspection');
      }
    };

    return (
      <div className="space-y-6">
        {effectivePageId === 'goods_received' && (
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--admin-border)] pb-3">
              <div>
                <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#2563EB]" />
                  <span>
                    {isBn
                      ? 'এক্সচেঞ্জ রিটার্ন কোয়ারেন্টাইন ও কোয়ালিটি ইনস্পেকশন'
                      : 'Returned Exchange Product Quarantine & Quality Inspection'}
                  </span>
                </h2>
                <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                  {isBn
                    ? 'ফেরত পাওয়া মূল পণ্য সরাসরি সেলযোগ্য স্টকে যাবে না — Good / Resellable হিসেবে অনুমোদন করলে তবেই ইনভেন্টরিতে যুক্ত হবে।'
                    : 'Returned items enter Quarantine first. Inventory increments only after staff marks Good / Resellable & approves stock re-entry.'}
                </p>
              </div>
              <div className="flex items-center gap-1.5 bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)] text-xs">
                <button
                  type="button"
                  onClick={() => setInspFilter('pending')}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    inspFilter === 'pending' ? 'bg-[#0F2342] text-white font-bold' : 'text-[var(--admin-text-muted)]'
                  }`}
                >
                  {isBn ? 'অপেক্ষমাণ' : 'Pending'} ({inspections.filter((i) => !i.inspectedAt).length})
                </button>
                <button
                  type="button"
                  onClick={() => setInspFilter('all')}
                  className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                    inspFilter === 'all' ? 'bg-[#0F2342] text-white font-bold' : 'text-[var(--admin-text-muted)]'
                  }`}
                >
                  {isBn ? 'সকল ইতিহাস' : 'All'} ({inspections.length})
                </button>
              </div>
            </div>

            {visibleInspections.length === 0 ? (
              <div className="p-6 text-center rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)]">
                {isBn
                  ? 'কোয়ারেন্টাইনে বর্তমানে কোনো অপেক্ষমাণ রিটার্ন পণ্য নেই।'
                  : 'No returned exchange products currently queued in Quarantine.'}
              </div>
            ) : (
              <div className="space-y-3">
                {visibleInspections.map((insp) => {
                  const chosenCond = inspConditionMap[insp.id] || (insp.condition === 'Pending Inspection' ? 'Good / Resellable' : insp.condition);
                  const isDone = Boolean(insp.inspectedAt);
                  return (
                    <div
                      key={insp.id}
                      className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[var(--admin-soft-text)]">{insp.exchangeNumber || `EX-${insp.exchangeId}`}</span>
                          <span className="text-[var(--admin-text-muted)]">·</span>
                          <span className="font-mono text-[var(--admin-text-muted)]">Order #{insp.orderId}</span>
                          <span className="text-[var(--admin-text-muted)]">·</span>
                          <span className="font-bold text-[var(--admin-text)]">{insp.productName}</span>
                          {insp.size && <span className="text-[#2563EB] font-mono">Size {insp.size}</span>}
                          <span className="text-[var(--admin-text-muted)] font-mono">×{insp.qty}</span>
                        </div>
                        <div className="text-[11px] text-[var(--admin-text-muted)]">
                          {isBn ? 'অবস্থা:' : 'Status:'}{' '}
                          <span className={insp.stockReentered ? 'text-emerald-400 font-bold' : isDone ? 'text-rose-300 font-bold' : 'text-amber-300 font-bold'}>
                            {insp.condition} {insp.stockReentered ? '(Restocked + Inventory Updated)' : isDone ? '(Quarantined / Not Restocked)' : '(Quarantine Hold)'}
                          </span>
                          {insp.inspectedBy && ` · Inspected by ${insp.inspectedBy}`}
                        </div>
                      </div>

                      {!isDone && (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={chosenCond}
                            onChange={(e) =>
                              setInspConditionMap((prev) => ({
                                ...prev,
                                [insp.id]: e.target.value as ReturnedInspectionRecord['condition'],
                              }))
                            }
                            className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                          >
                            <option value="Good / Resellable">Good / Resellable (+Restock)</option>
                            <option value="Damaged">Damaged (No Restock)</option>
                            <option value="Repair Required">Repair Required (Hold)</option>
                            <option value="Rejected">Rejected (No Restock)</option>
                            <option value="Disposal / Scrap">Disposal / Scrap</option>
                          </select>
                          <input
                            value={inspNoteMap[insp.id] || ''}
                            onChange={(e) => setInspNoteMap((prev) => ({ ...prev, [insp.id]: e.target.value }))}
                            placeholder={isBn ? 'ইনস্পেকশন নোট...' : 'QC note...'}
                            className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none w-40"
                          />
                          <button
                            type="button"
                            disabled={inspBusyId === insp.id || !canInspect}
                            onClick={() => handleSubmitInspection(insp, chosenCond)}
                            className={`px-3.5 py-1.5 rounded-lg font-bold cursor-pointer disabled:opacity-40 ${
                              chosenCond === 'Good / Resellable'
                                ? 'bg-emerald-500 text-black hover:bg-emerald-400'
                                : 'bg-amber-500 text-black hover:bg-amber-400'
                            }`}
                          >
                            {inspBusyId === insp.id
                              ? '...'
                              : chosenCond === 'Good / Resellable'
                              ? (isBn ? 'ভালো & স্টকে যুক্ত করুন' : 'Approve Good & Restock')
                              : (isBn ? 'নন-রেসেলযোগ্য লগ' : 'Save Quarantine Result')}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <SuppliersWarehousesView
          suppliers={suppliers}
          purchases={purchases}
          warehouses={warehouses}
          stores={stores}
          products={products}
          userRole={userRole}
          onSaveSupplier={(s) => onSaveSuppliers([s, ...suppliers])}
          onUpdateSupplier={(s) => onSaveSuppliers(suppliers.map((item) => (item.id === s.id ? s : item)))}
          onSavePurchase={(po) => onSavePurchases([po, ...purchases])}
          onUpdatePurchase={(po) => onSavePurchases(purchases.map((item) => (item.id === po.id ? po : item)))}
          onReceivePurchase={async (po, productId, receivedQty) => {
            const existingPo = purchases.find((item) => item.id === po.id);
            if (existingPo?.status === 'Received') {
              onNotify?.('warning', isBn ? 'এই পারচেজ অর্ডারটি ইতিমধ্যেই রিসিভ করা হয়েছে।' : 'This Purchase Order has already been received.');
              return;
            }
            onSavePurchases(purchases.map((item) => (item.id === po.id ? po : item)));
            const prod = products.find((p) => p.id === productId);
            if (prod) {
              const nextStock = prod.stock + receivedQty;
              await onSaveProduct({
                ...prod,
                stock: nextStock,
                status: prod.status === 'Out of stock' ? 'Active' : prod.status,
              });
              onAddStockMovement({
                id: `mv-grn-${Date.now()}`,
                date: new Date().toISOString().slice(0, 10),
                productId: prod.id,
                productName: prod.name,
                sku: prod.sku,
                type: 'Purchase Received',
                quantityChange: receivedQty,
                previousStock: prod.stock,
                newStock: nextStock,
                referenceId: po.invoiceNo,
                warehouseName: warehouses[0]?.name || 'Central Office Warehouse',
                note: `GRN from ${po.supplierName}`,
                performedBy: userRole,
              });
            }
          }}
          onSaveWarehouse={(w) => onSaveWarehouses([w, ...warehouses])}
          onUpdateWarehouse={(w) => onSaveWarehouses(warehouses.map((item) => (item.id === w.id ? w : item)))}
          onNotify={onNotify}
          pageMode={
            effectivePageId === 'warehouses'
              ? 'locations'
              : effectivePageId === 'suppliers'
              ? 'suppliers'
              : effectivePageId === 'purchase_orders'
              ? 'purchases'
              : effectivePageId === 'purchase_list'
              ? 'purchase_list'
              : 'receiving'
          }
          initialTab={
            effectivePageId === 'warehouses'
              ? 'warehouses'
              : effectivePageId === 'purchase_orders' ||
                effectivePageId === 'purchase_list' ||
                effectivePageId === 'goods_received'
              ? 'purchases'
              : 'suppliers'
          }
          lang={lang}
        />
      </div>
    );
  }

  // Media & Gallery
  if (effectivePageId === 'image_manager' || pageId === 'image_manager' || pageId === 'imageManager' || pageId === 'media_library') {
    return <MediaLibraryView products={products} onSaveProduct={onSaveProduct} userRole={userRole} lang={lang} />;
  }

  // Default & Add Product Route
  return (
    <ProductsView
      products={products}
      dynamicCategories={categories}
      suppliers={suppliers}
      stockMovements={stockMovements}
      orders={orders}
      config={config}
      userRole={userRole}
      initialAction={effectivePageId === 'add_product' ? 'add' : 'list'}
      onNavigate={onNavigate}
      onNotify={onNotify}
      onSaveConfig={onSaveConfig}
      onSaveProductsBatch={onSaveProductsBatch}
      lang={lang}
      onSaveProduct={async (p) => {
        const res = await onSaveProduct(p);
        return res?.success !== false;
      }}
      onDeleteProduct={async (id) => {
        const res = await onDeleteProduct(id);
        return res?.success !== false;
      }}
    />
  );
};

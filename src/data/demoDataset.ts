/**
 * ALVINA ERP - ISOLATED DEMO DATASET (§8)
 * Separate preview-only dataset covering all 22 ERP modules.
 * Never written to production database (data/alvina-db.json) or real localStorage keys.
 */
import {
  AffiliatePartner,
  ApiWebhook,
  ApprovalRequest,
  AttendanceEntry,
  AuditLogEntry,
  BankMfsAccount,
  CashierSessionRecord,
  CodSettlement,
  CrmCustomer,
  CustomerGroupRecord,
  CustomerNoteRecord,
  DiscountReferenceRecord,
  ExchangeRecord,
  ExpenseRecord,
  FlashSale,
  GiftCard,
  GuestCartSession,
  LandingPage,
  LeaveRequestRecord,
  LoyaltyAccount,
  MarketingCampaign,
  Order,
  PosTransaction,
  PreOrder,
  Product,
  ProductBundle,
  ProductVariant,
  PromoCode,
  PromotionalBannerItem,
  PurchaseOrder,
  ReconciliationRecord,
  RegisteredWebCustomer,
  ReturnRefund,
  ReturnedInspectionRecord,
  SizeGuideEntry,
  StaffMember,
  StockAuditRecord,
  StockMovementRecord,
  StockTransferRecord,
  Supplier,
  SupportTicket,
  TrackingPixel,
  Warehouse,
} from '../types';

export interface DemoDatasetBundle {
  products: Product[];
  orders: Order[];
  customers: CrmCustomer[];
  registeredCustomers: RegisteredWebCustomer[];
  guestCartSessions: GuestCartSession[];
  landings: LandingPage[];
  exchanges: ExchangeRecord[];
  inspections: ReturnedInspectionRecord[];
  preorders: PreOrder[];
  posTransactions: PosTransaction[];
  cashierSessions: CashierSessionRecord[];
  returns: ReturnRefund[];
  variants: ProductVariant[];
  bundles: ProductBundle[];
  stockAudits: StockAuditRecord[];
  stockMovements: StockMovementRecord[];
  stockTransfers: StockTransferRecord[];
  warehouses: Warehouse[];
  suppliers: Supplier[];
  purchases: PurchaseOrder[];
  codSettlements: CodSettlement[];
  expenses: ExpenseRecord[];
  reconciliation: ReconciliationRecord[];
  bankMfsAccounts: BankMfsAccount[];
  promoCodes: PromoCode[];
  flashSales: FlashSale[];
  giftCards: GiftCard[];
  loyaltyAccounts: LoyaltyAccount[];
  affiliates: AffiliatePartner[];
  campaigns: MarketingCampaign[];
  tickets: SupportTicket[];
  pixels: TrackingPixel[];
  approvals: ApprovalRequest[];
  auditLogs: AuditLogEntry[];
  webhooks: ApiWebhook[];
  staff: StaffMember[];
  attendanceRecords: AttendanceEntry[];
  leaveRequests: LeaveRequestRecord[];
  customerNotes: CustomerNoteRecord[];
  customerGroups: CustomerGroupRecord[];
  discountReferences: DiscountReferenceRecord[];
  sizeGuides: SizeGuideEntry[];
  promotionalBanners: PromotionalBannerItem[];
}

export function createFreshDemoDataset(): DemoDatasetBundle {
  const now = new Date();
  const isoToday = now.toISOString();
  const dateStr = isoToday.slice(0, 10);

  const products: Product[] = [
    {
      id: 90101,
      name: '[DEMO] Ivory Jamdani Festive Three-Piece',
      category: 'Three Piece',
      mainDepartment: "Women's Clothing",
      sku: 'DEMO-JMD-001',
      description: 'Demo sample festive organza & jamdani three-piece with handloom zari border.',
      price: 4250,
      offer: 3850,
      costPrice: 2450,
      buyingPrice: 2450,
      stock: 34,
      image: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
      status: 'Active',
      showOnWebsite: true,
      sizes: ['36', '38', '40', '42', '44', '46'],
      supplier: 'Demo Heritage Weavers',
      brand: 'ALVINA Signature',
      warehouseStocks: { office: 22, showroom: 12 },
      createdAt: isoToday,
    },
    {
      id: 90102,
      name: '[DEMO] Midnight Indigo Block-Print Kurti',
      category: 'Kurti',
      mainDepartment: "Women's Clothing",
      sku: 'DEMO-KRT-002',
      description: 'Demo breathable cotton kurti with indigo handblock motif and comfort cut.',
      price: 1950,
      offer: 1690,
      costPrice: 980,
      buyingPrice: 980,
      stock: 48,
      image: '/src/assets/images/fashion_cotton_kurti_1791729138136.jpg',
      status: 'Active',
      showOnWebsite: true,
      sizes: ['36', '38', '40', '42', '44'],
      supplier: 'Demo Dhaka Artisan Loom',
      brand: 'ALVINA Daily',
      warehouseStocks: { office: 30, showroom: 18 },
      createdAt: isoToday,
    },
    {
      id: 90103,
      name: '[DEMO] Sapphire Silk Co-Ord Set',
      category: 'Co-Ord Set',
      mainDepartment: "Women's Clothing",
      sku: 'DEMO-CRD-003',
      description: 'Demo two-piece pure raw silk co-ord set for evening occasions.',
      price: 3450,
      offer: 3150,
      costPrice: 1850,
      buyingPrice: 1850,
      stock: 19,
      image: '/src/assets/images/fashion_silk_coord_1791729152610.jpg',
      status: 'Active',
      showOnWebsite: true,
      sizes: ['38', '40', '42', '44'],
      supplier: 'Demo Narayanganj Silk',
      brand: 'ALVINA Studio',
      warehouseStocks: { office: 11, showroom: 8 },
      createdAt: isoToday,
    },
    {
      id: 90104,
      name: '[DEMO] Royal Velvet Flared Anarkali',
      category: 'Anarkali',
      mainDepartment: "Women's Clothing",
      sku: 'DEMO-ANR-004',
      description: 'Demo bridal & party flared anarkali gown with embroidered dupatta.',
      price: 5800,
      offer: 5400,
      costPrice: 3400,
      buyingPrice: 3400,
      stock: 5,
      image: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg',
      status: 'Active',
      showOnWebsite: true,
      sizes: ['38', '40', '42', '50', '52'],
      supplier: 'Demo Chawkbazar Zari',
      brand: 'ALVINA Signature',
      warehouseStocks: { office: 3, showroom: 2 },
      createdAt: isoToday,
    },
  ];

  const orders: Order[] = [
    {
      id: 99001,
      orderNumber: 'DEMO-WEB-1001',
      channelType: 'Website',
      date: isoToday,
      customer: 'Demo Buyer Nusrat',
      phone: '01700990001',
      email: 'nusrat.demo@example.com',
      address: 'Road 12, Banani, Dhaka',
      deliveryMethod: 'Courier',
      paymentMethod: 'bKash',
      paymentDetails: { provider: 'bKash', trxId: 'DEMO-BKX-901' },
      source: 'Website',
      area: 'dhaka',
      items: [{ productId: 90101, name: products[0].name, price: 3850, costPrice: 2450, qty: 1, size: '38', image: products[0].image }],
      subtotal: 3850,
      charge: 80,
      discount: 0,
      advance: 500,
      total: 3930,
      due: 3430,
      status: 'Pending',
      courierService: 'Steadfast Courier',
      profit: 1400,
      note: 'Demo Mode Sample Pending Website Order',
      createdAt: isoToday,
    },
    {
      id: 99002,
      orderNumber: 'DEMO-MAN-1002',
      channelType: 'Manual',
      date: new Date(Date.now() - 3600000 * 4).toISOString(),
      customer: 'Demo Buyer Farhana',
      phone: '01800990002',
      address: 'Sector 7, Uttara, Dhaka',
      deliveryMethod: 'Courier',
      paymentMethod: 'Cash on Delivery',
      source: 'Facebook',
      area: 'dhaka',
      items: [{ productId: 90102, name: products[1].name, price: 1690, costPrice: 980, qty: 2, size: '40', image: products[1].image }],
      subtotal: 3380,
      charge: 80,
      discount: 100,
      advance: 0,
      total: 3360,
      due: 3360,
      status: 'Processing',
      courierService: 'Pathao Courier',
      profit: 1320,
      note: 'Demo Mode Sample Processing Order',
      createdAt: isoToday,
    },
    {
      id: 99003,
      orderNumber: 'DEMO-WEB-1003',
      channelType: 'Website',
      date: new Date(Date.now() - 86400000).toISOString(),
      customer: 'Demo Buyer Sadia',
      phone: '01900990003',
      address: 'Agrabad C/A, Chattogram',
      deliveryMethod: 'Courier',
      paymentMethod: 'Cash on Delivery',
      source: 'Website',
      area: 'outside',
      items: [{ productId: 90103, name: products[2].name, price: 3150, costPrice: 1850, qty: 1, size: '40', image: products[2].image }],
      subtotal: 3150,
      charge: 150,
      discount: 0,
      advance: 0,
      total: 3300,
      due: 3300,
      status: 'Delivered',
      courierService: 'Steadfast Courier',
      courierTrackingCode: 'DEMO-SF-8821',
      profit: 1300,
      note: 'Demo Mode Sample Delivered Order',
      createdAt: isoToday,
    },
    {
      id: 99004,
      orderNumber: 'DEMO-POS-1004',
      channelType: 'Showroom',
      date: new Date(Date.now() - 3600000 * 2).toISOString(),
      customer: 'Demo Showroom Guest',
      phone: '01600990004',
      address: 'Jamuna Future Park Showroom, Dhaka',
      deliveryMethod: 'Pickup',
      paymentMethod: 'Paid',
      source: 'Showroom POS',
      area: 'dhaka',
      items: [{ productId: 90104, name: products[3].name, price: 5400, costPrice: 3400, qty: 1, size: '42', image: products[3].image }],
      subtotal: 5400,
      charge: 0,
      discount: 0,
      advance: 5400,
      total: 5400,
      due: 0,
      status: 'Delivered',
      profit: 2000,
      orderType: 'showroom',
      createdAt: isoToday,
    },
  ];

  const customers: CrmCustomer[] = [
    { id: 9101, name: 'Demo Buyer Nusrat', phone: '01700990001', email: 'nusrat.demo@example.com', address: 'Road 12, Banani, Dhaka', totalOrders: 3, deliveredCount: 2, cancelledCount: 0, totalSpent: 11200, fraudRiskScore: 'Safe', tags: ['Demo VIP', 'Website'], isBlacklisted: false },
    { id: 9102, name: 'Demo Buyer Farhana', phone: '01800990002', email: 'farhana.demo@example.com', address: 'Sector 7, Uttara, Dhaka', totalOrders: 2, deliveredCount: 2, cancelledCount: 0, totalSpent: 6800, fraudRiskScore: 'Safe', tags: ['Demo Repeat'], isBlacklisted: false },
    { id: 9103, name: 'Demo Buyer Sadia', phone: '01900990003', email: 'sadia.demo@example.com', address: 'Agrabad, Chattogram', totalOrders: 4, deliveredCount: 3, cancelledCount: 1, totalSpent: 12900, fraudRiskScore: 'Safe', tags: ['Demo Regional'], isBlacklisted: false },
  ];

  const registeredCustomers: RegisteredWebCustomer[] = [
    { id: 'DEMO-WC-01', name: 'Demo Buyer Nusrat', phone: '01700990001', email: 'nusrat.demo@example.com', address: 'Road 12, Banani, Dhaka', createdAt: isoToday, lastLoginAt: isoToday, lastActivityAt: isoToday, isVerified: true },
    { id: 'DEMO-WC-02', name: 'Demo Buyer Sadia', phone: '01900990003', email: 'sadia.demo@example.com', address: 'Agrabad, Chattogram', createdAt: isoToday, lastLoginAt: isoToday, lastActivityAt: isoToday, isVerified: true },
  ];

  const guestCartSessions: GuestCartSession[] = [
    {
      id: 'DEMO-CART-01',
      cartId: 'CART-DEMO-901',
      sessionId: 'demo-sess-901',
      ipAddress: '103.0.0.10',
      userAgent: 'Demo Browser',
      browser: 'Google Chrome',
      device: 'Desktop',
      customerName: 'Demo Visitor Lamia',
      customerPhone: '01712000901',
      items: [{ productId: 90101, name: products[0].name, sku: products[0].sku, size: '38', variation: 'Size 38', price: 3850, qty: 1, image: products[0].image }],
      cartTotal: 3850,
      activityType: 'Added to Cart',
      cartStatus: 'Active Cart',
      timestamp: isoToday,
      updatedAt: isoToday,
    },
    {
      id: 'DEMO-CART-02',
      cartId: 'CART-DEMO-902',
      sessionId: 'demo-sess-902',
      ipAddress: '103.0.0.11',
      userAgent: 'Demo Mobile',
      browser: 'Apple Safari',
      device: 'Mobile / Tablet',
      customerId: 'DEMO-WC-01',
      customerName: 'Demo Buyer Nusrat',
      customerPhone: '01700990001',
      items: [{ productId: 90101, name: products[0].name, sku: products[0].sku, size: '38', variation: 'Size 38', price: 3850, qty: 1, image: products[0].image }],
      cartTotal: 3850,
      activityType: 'Converted',
      cartStatus: 'Converted to Order',
      relatedOrderId: 99001,
      timestamp: isoToday,
      updatedAt: isoToday,
    },
  ];

  const exchanges: ExchangeRecord[] = [
    {
      id: 9201,
      exchangeNumber: 'DEMO-EXC-001',
      orderId: '99003',
      originalOrderId: '99003',
      customer: 'Demo Buyer Sadia',
      phone: '01900990003',
      oldDress: products[2].name,
      newDress: products[0].name,
      charge: 80,
      status: 'Approved',
      twoWayStatus: 'Processing',
      exchangeType: 'product',
      originalTotal: 3150,
      replacementTotal: 3850,
      priceDifference: 700,
      originalItems: [{ productId: 90103, name: products[2].name, sku: products[2].sku, size: '40', qty: 1, price: 3150 }],
      replacementItems: [{ productId: 90101, name: products[0].name, sku: products[0].sku, size: '40', qty: 1, price: 3850 }],
      note: 'Demo two-way exchange example (new price >= old price).',
      createdAt: isoToday,
    },
  ];

  const inspections: ReturnedInspectionRecord[] = [
    {
      id: 'DEMO-INSP-01',
      exchangeId: 9201,
      exchangeNumber: 'DEMO-EXC-001',
      orderId: '99003',
      productId: 90103,
      productName: products[2].name,
      sku: products[2].sku,
      size: '40',
      qty: 1,
      condition: 'Pending Inspection',
      stockReentered: false,
      warehouseName: 'Central Quarantine Hub',
      createdAt: isoToday,
    },
  ];

  const preorders: PreOrder[] = [
    {
      id: 9301,
      customer: 'Demo Preorder Client',
      phone: '01755009911',
      category: 'Anarkali',
      productName: products[3].name,
      size: '40',
      bookingDate: dateStr,
      expectedDate: dateStr,
      advancePaid: 2000,
      totalPrice: 5400,
      dueAmount: 3400,
      status: 'Awaiting Stock',
      type: 'Manual Preorder',
      source: 'Manual',
      customerAddress: 'Gulshan 2, Dhaka',
    },
  ];

  const posTransactions: PosTransaction[] = [
    {
      id: 'DEMO-POS-1004',
      date: isoToday,
      cashier: 'Demo Cashier',
      customerName: 'Demo Showroom Guest',
      customerPhone: '01600990004',
      items: [{ name: products[3].name, price: 5400, qty: 1, size: '42' }],
      subtotal: 5400,
      discount: 0,
      total: 5400,
      paidAmount: 5400,
      changeAmount: 0,
      paymentType: 'Cash',
    },
  ];

  const cashierSessions: CashierSessionRecord[] = [
    {
      id: 'DEMO-SHIFT-01',
      staffName: 'Demo Cashier',
      staffType: 'Cashier',
      cashierRole: 'POS Cashier',
      shiftLabel: 'Morning Demo Shift',
      openedAt: isoToday,
      openingCash: 5000,
      cashDeposits: [
        { id: 'DEMO-DEP-1', amount: 3000, time: isoToday, note: 'Demo midday safe drop', status: 'Approved', cashierName: 'Demo Cashier', reference: 'REF-DEMO-01', approvedBy: 'Demo Manager', approvalTime: isoToday },
        { id: 'DEMO-DEP-2', amount: 1500, time: isoToday, note: 'Demo evening drop', status: 'Pending', cashierName: 'Demo Cashier', reference: 'REF-DEMO-02' },
      ],
      status: 'Open',
      soldOrderIds: [99004],
    },
  ];

  const warehouses: Warehouse[] = [
    { id: 9401, name: 'Demo Central Banani Hub', type: 'Central Hub', manager: 'Demo Hub Lead', phone: '01711009401', location: 'Banani, Dhaka', totalItemStock: 66, status: 'Active' },
    { id: 9402, name: 'Demo Jamuna Showroom Outlet', type: 'Showroom Outlet', manager: 'Demo Outlet Lead', phone: '01711009402', location: 'Jamuna Future Park, Dhaka', totalItemStock: 40, status: 'Active' },
  ];

  const stockMovements: StockMovementRecord[] = [
    { id: 'DEMO-MV-01', date: isoToday, productId: 90101, productName: products[0].name, sku: products[0].sku, type: 'Purchase Received', quantityChange: 34, previousStock: 0, newStock: 34, warehouseName: 'Demo Central Banani Hub', performedBy: 'Demo System' },
  ];

  const stockTransfers: StockTransferRecord[] = [
    { id: 'DEMO-TRF-01', date: dateStr, transferMode: 'Warehouse Transfer', fromLocation: 'Demo Central Banani Hub', toLocation: 'Demo Jamuna Showroom Outlet', items: [{ productId: 90101, productName: products[0].name, sku: products[0].sku, qty: 5 }], status: 'Completed', note: 'Demo sample stock transfer', createdBy: 'Demo System' },
  ];

  const suppliers: Supplier[] = [
    { id: 9501, companyName: 'Demo Heritage Weavers', contactPerson: 'Weaving Desk', phone: '01711009501', category: 'Fabrics', address: 'Narayanganj', totalPurchased: 120000, dueBalance: 15000 },
  ];

  const purchases: PurchaseOrder[] = [
    { id: 9601, supplierId: 9501, supplierName: 'Demo Heritage Weavers', invoiceNo: 'DEMO-PO-901', date: dateStr, itemName: 'Jamdani & Organza Lots', quantity: 50, totalCost: 120000, paidAmount: 105000, dueAmount: 15000, status: 'Received' },
  ];

  const expenses: ExpenseRecord[] = [
    { id: 9701, date: dateStr, category: 'Facebook Ads', amount: 3500, paidTo: 'Meta Ads Demo', method: 'bKash', receiptNo: 'DEMO-EXP-01', note: 'Demo campaign ad spend' },
    { id: 9702, date: dateStr, category: 'Packaging', amount: 1800, paidTo: 'Demo Box Supplier', method: 'Cash', receiptNo: 'DEMO-EXP-02', note: 'Demo boutique garment bags' },
  ];

  const codSettlements: CodSettlement[] = [
    { id: 9801, courierName: 'Steadfast Courier', consignmentCount: 12, totalCodDue: 42000, totalReceived: 38000, pendingCod: 4000, settlementDate: dateStr, referenceId: 'DEMO-COD-01', status: 'Partial' },
  ];

  const bankMfsAccounts: BankMfsAccount[] = [
    { id: 'DEMO-ACC-01', kind: 'MFS', provider: 'bKash Merchant', accountTitle: 'ALVINA DEMO BKASH', accountNumber: '01956591199', balance: 48500, status: 'Active' },
    { id: 'DEMO-ACC-02', kind: 'Bank', provider: 'City Bank', accountTitle: 'ALVINA DEMO BOUTIQUE', accountNumber: '11029988001', balance: 185000, status: 'Active' },
  ];

  const landings: LandingPage[] = [
    { id: 9901, name: '[DEMO] Eid Heritage Jamdani Showcase', slug: 'demo-eid-jamdani', merchantId: 101, offer: 'Flat ৳400 Launch Offer', status: 'Published', views: 1420, leadsCount: 64, ordersCount: 18, revenue: 69300 },
  ];

  const pixels: TrackingPixel[] = [
    { id: 9951, platform: 'Facebook Meta Pixel', pixelId: 'DEMO-META-984210', eventTracking: ['PageView', 'AddToCart', 'Purchase'], status: 'Active' },
    { id: '9952' as unknown as number, platform: 'Google Analytics 4', pixelId: 'G-DEMO9842', eventTracking: ['page_view', 'purchase'], status: 'Active' },
  ];

  return {
    products,
    orders,
    customers,
    registeredCustomers,
    guestCartSessions,
    landings,
    exchanges,
    inspections,
    preorders,
    posTransactions,
    cashierSessions,
    returns: [
      { id: 9351, orderId: '99002', customer: 'Demo Buyer Farhana', phone: '01800990002', productName: products[1].name, refundAmount: 1690, refundMethod: 'bKash', reason: 'Demo size return inspection', status: 'Approved', approvedBy: 'Demo Manager' },
    ],
    variants: [
      { id: 9411, productId: 90101, productName: products[0].name, color: 'Ivory Gold', size: '38', sku: 'DEMO-JMD-001-38', stock: 12, priceModifier: 0 },
      { id: 9412, productId: 90101, productName: products[0].name, color: 'Ivory Gold', size: '40', sku: 'DEMO-JMD-001-40', stock: 10, priceModifier: 0 },
    ],
    bundles: [
      { id: 9421, name: '[DEMO] Festive Duo Combo', bundlePrice: 5200, regularTotal: 6200, savings: 1000, includedProducts: [products[0].name, products[1].name], status: 'Active' },
    ],
    stockAudits: [
      { id: 9431, date: dateStr, productName: products[0].name, systemStock: 34, physicalStock: 34, difference: 0, auditor: 'Demo Auditor', status: 'Balanced' },
    ],
    stockMovements,
    stockTransfers,
    warehouses,
    suppliers,
    purchases,
    codSettlements,
    expenses,
    reconciliation: [
      { id: 9751, date: dateStr, channel: 'bKash Merchant', gatewayRefTrx: 'DEMO-BKX-901', systemOrderAmount: 3930, gatewayReceivedAmount: 3930, status: 'Matched', verifiedBy: 'Demo Accountant' },
    ],
    bankMfsAccounts,
    promoCodes: [
      { id: 9811, code: 'DEMO10', discountType: 'percentage', discountValue: 10, minOrderValue: 1500, maxUsageLimit: 100, usedCount: 14, expiryDate: '2026-12-31', status: 'Active' },
    ],
    flashSales: [
      { id: 9821, title: '[DEMO] Weekend Boutique Flash Sale', discountPercent: 15, startTime: isoToday, endTime: '2026-12-31', applicableCategory: 'Three Piece', status: 'Live Now' },
    ],
    giftCards: [
      { id: 9831, code: 'DEMO-GIFT-500', customerName: 'Demo Buyer Nusrat', customerPhone: '01700990001', balance: 500, originalAmount: 500, issuedDate: dateStr, expiryDate: '2026-12-31', status: 'Active' },
    ],
    loyaltyAccounts: [
      { id: 9841, customerName: 'Demo Buyer Nusrat', customerPhone: '01700990001', points: 420, tier: 'Gold', lifetimeEarned: 620, lastUsedDate: dateStr },
    ],
    affiliates: [
      { id: 9851, name: 'Demo Style Ambassador', phone: '01711009851', affiliateCode: 'DEMO-AMB5', commissionRate: 8, referredOrdersCount: 9, totalSalesGenerated: 32500, earningsBalance: 2600, paidEarnings: 1200, status: 'Active' },
    ],
    campaigns: [
      { id: 9861, name: '[DEMO] Eid Collection WhatsApp Broadcast', channel: 'WhatsApp', targetAudience: 'Repeat Buyers', messageTemplate: 'Explore ALVINA new Eid arrivals.', scheduledTime: dateStr, sentCount: 150, deliveredRate: '96%', status: 'Sent' },
    ],
    tickets: [
      { id: 9871, orderId: '99002', customerName: 'Demo Buyer Farhana', customerPhone: '01800990002', issueType: 'General Query', priority: 'Medium', status: 'Open', assignedTo: 'Demo Support', createdDate: dateStr, notes: 'Requested afternoon delivery slot.' },
    ],
    pixels,
    approvals: [
      { id: 9881, requestType: 'High Discount', requestedBy: 'Demo Cashier', amountOrDetails: 'Demo VIP ৳300 discount request', reason: 'Demo showcase approval', requestDate: dateStr, status: 'Pending' },
    ],
    auditLogs: [
      { id: 9891, timestamp: isoToday, user: 'Demo Admin', action: 'DEMO_MODE_START', entity: 'Sandbox Dataset', details: 'Loaded isolated ALVINA Demo Mode snapshot (zero production impact).' },
    ],
    webhooks: [
      { id: 9911, name: 'Demo Courier Webhook', service: 'Steadfast Courier API', endpointUrl: 'https://demo.alvina.local/webhook', apiKeyOrSecret: 'demo_sec_masked', status: 'Connected', lastTriggered: isoToday },
    ],
    staff: [
      { id: 9921, name: 'Demo Store Manager', email: 'demo.manager@alvinawomen.com', phone: '01711009921', role: 'Manager', permissions: { canEditOrders: true, canDeleteOrders: false, canApproveRefund: true, canViewProfit: true, canManageProducts: true, canShowroomPOS: true, canCourierSend: true, canExportData: true }, status: 'Active', isActiveStatus: true, salaryAmount: 30000 },
      { id: 9922, name: 'Demo Cashier', email: 'demo.cashier@alvinawomen.com', phone: '01711009922', role: 'Showroom Staff', permissions: { canEditOrders: false, canDeleteOrders: false, canApproveRefund: false, canViewProfit: false, canManageProducts: false, canShowroomPOS: true, canCourierSend: false, canExportData: false }, status: 'Active', isActiveStatus: true, salaryAmount: 18000 },
    ],
    attendanceRecords: [
      { id: 'DEMO-ATT-01', staffId: 9922, staffName: 'Demo Cashier', role: 'Showroom Staff', date: dateStr, timeIn: '09:58 AM', status: 'Present' },
    ],
    leaveRequests: [
      { id: 'DEMO-LV-01', staffName: 'Demo Cashier', role: 'Showroom Staff', leaveType: 'Casual Leave', startDate: dateStr, endDate: dateStr, days: 1, reason: 'Demo family event', status: 'Pending' },
    ],
    customerNotes: [
      { id: 'DEMO-NOTE-01', customerName: 'Demo Buyer Nusrat', phone: '01700990001', date: dateStr, tags: ['VIP', 'Follow-up'], note: 'Prefers size 38 in Jamdani.', createdBy: 'Demo Manager', createdAt: isoToday },
    ],
    customerGroups: [
      { id: 'DEMO-GRP-01', name: 'Demo VIP Lounge', description: 'Sample VIP cohort', discountPercent: 10, memberPhones: ['01700990001'], createdAt: isoToday },
    ],
    discountReferences: [
      { id: 'DEMO-DREF-01', title: 'Demo Stylist Referral', referenceCode: 'DEMOSTYLE5', referenceName: 'Demo Stylist', discountType: 'percentage', discountValue: 5, validFrom: dateStr, validTo: '2026-12-31', status: 'Active', createdAt: isoToday },
    ],
    sizeGuides: [
      { id: 'DEMO-SG-01', name: 'Demo Standard Kurti Guide', category: 'Kurti', unit: 'inch', measurements: [{ size: '38', chest: '38', waist: '34', hip: '42', length: '42' }], showOnWebsite: true },
    ],
    promotionalBanners: [
      { id: 'DEMO-BAN-01', placement: 'hero_banner', title: '[DEMO] Eid Heritage Collection 2026', subtitle: 'Sample banner shown only in isolated Demo Mode', imageUrl: products[0].image, isActive: true, sortOrder: 1 },
    ],
  };
}

/**
 * ALVINA - SHEET MANAGEMENT NAVIGATION CONFIG
 * Strict Flat 11-Page Structure inside Orders -> Sheet Management.
 * NO nested submenus, NO collapsible sidebar groups, NO menu groups.
 */

export type SheetManagementPageId =
  | 'sm_dashboard'
  | 'sm_all_sheets'
  | 'sm_workspace'
  | 'sm_karigors'
  | 'sm_tailors'
  | 'sm_google_accounts'
  | 'sm_permissions'
  | 'sm_live_sync'
  | 'sm_sync_monitor'
  | 'sm_import_export'
  | 'sm_settings';

export type SheetManagementIconKey =
  | 'layout-dashboard'
  | 'folder-kanban'
  | 'file-spreadsheet'
  | 'users'
  | 'user-round-cog'
  | 'plug'
  | 'shield-check'
  | 'refresh-cw'
  | 'activity'
  | 'upload'
  | 'settings-2';

export interface SheetManagementNavItem {
  id: SheetManagementPageId;
  order: number;
  titleEn: string;
  titleBn: string;
  iconKey: SheetManagementIconKey;
  lucideName: string;
}

/**
 * Exact 11 Flat Internal Pages in exact order from Specification PART A §2.
 * Strictly same navigation level, no nested submenus.
 */
export const SHEET_MANAGEMENT_PAGES: SheetManagementNavItem[] = [
  { id: 'sm_dashboard', order: 1, titleEn: 'Google Sheets Dashboard', titleBn: 'গুগল শিটস ড্যাশবোর্ড', iconKey: 'layout-dashboard', lucideName: 'LayoutDashboard' },
  { id: 'sm_all_sheets', order: 2, titleEn: 'All Sheets', titleBn: 'সকল শিটস', iconKey: 'folder-kanban', lucideName: 'FolderKanban' },
  { id: 'sm_workspace', order: 3, titleEn: 'Sheet Workspace', titleBn: 'শিট ওয়ার্কস্পেস', iconKey: 'file-spreadsheet', lucideName: 'FileSpreadsheet' },
  { id: 'sm_karigors', order: 4, titleEn: 'Karigor Management', titleBn: 'কারিগর ম্যানেজমেন্ট', iconKey: 'users', lucideName: 'Users' },
  { id: 'sm_tailors', order: 5, titleEn: 'Tailor Management', titleBn: 'টেইলার ম্যানেজমেন্ট', iconKey: 'user-round-cog', lucideName: 'UserRoundCog' },
  { id: 'sm_google_accounts', order: 6, titleEn: 'Google Account Connection', titleBn: 'গুগল অ্যাকাউন্ট কানেকশন', iconKey: 'plug', lucideName: 'Plug' },
  { id: 'sm_permissions', order: 7, titleEn: 'Sheet Permission Management', titleBn: 'শিট পারমিশন ম্যানেজমেন্ট', iconKey: 'shield-check', lucideName: 'ShieldCheck' },
  { id: 'sm_live_sync', order: 8, titleEn: 'Two-Way Live Sync', titleBn: 'টু-ওয়ে লাইভ সিঙ্ক', iconKey: 'refresh-cw', lucideName: 'RefreshCw' },
  { id: 'sm_sync_monitor', order: 9, titleEn: 'Sync Monitor & History', titleBn: 'সিঙ্ক মনিটর ও হিস্টোরি', iconKey: 'activity', lucideName: 'Activity' },
  { id: 'sm_import_export', order: 10, titleEn: 'Import & Export', titleBn: 'ইমপোর্ট ও এক্সপোর্ট', iconKey: 'upload', lucideName: 'Upload' },
  { id: 'sm_settings', order: 11, titleEn: 'Sheet Settings', titleBn: 'শিট সেটিংস', iconKey: 'settings-2', lucideName: 'Settings2' },
];

export const SHEET_MANAGEMENT_PAGE_IDS = SHEET_MANAGEMENT_PAGES.map((p) => p.id);

export const SHEET_MANAGEMENT_ROUTE_ALIASES: Record<string, string> = {
  custom_dress_production: 'sheet_management',
  'custom-dress-production': 'sheet_management',
  'orders.custom_dress_production': 'sheet_management',
  'custom-dress': 'sheet_management',
  'orders.sheet_management': 'sheet_management',
  'sheet-management': 'sheet_management',
  sm_sheets: 'sm_all_sheets',
  sm_accounts: 'sm_google_accounts',
  sm_sync: 'sm_live_sync',
  sm_history: 'sm_sync_monitor',
  cdp_karigors: 'sm_karigors',
  cdp_karigor_management: 'sm_karigors',
  cdp_tailors: 'sm_tailors',
  cdp_tailor_management: 'sm_tailors',
  cdp_settings: 'sm_settings',
};

export function isSheetManagementRoute(pageId: string): boolean {
  return pageId === 'sheet_management' || SHEET_MANAGEMENT_PAGE_IDS.includes(pageId as SheetManagementPageId);
}

export function resolveSheetManagementInitialTab(pageId: string): SheetManagementPageId {
  if (SHEET_MANAGEMENT_PAGE_IDS.includes(pageId as SheetManagementPageId)) {
    return pageId as SheetManagementPageId;
  }
  return 'sm_dashboard';
}

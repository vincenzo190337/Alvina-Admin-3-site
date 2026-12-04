import React, { useEffect, useState } from 'react';
import { Code2, FileText, LayoutTemplate, Wrench } from 'lucide-react';
import {
  BeautyService,
  CustomerReview,
  CustomLandingTemplate,
  DynamicCategory,
  LandingFormDefinition,
  LandingImportRecord,
  LandingPage,
  LandingRedirectRule,
  Language,
  MarketingCampaign,
  Product,
  PromoCode,
  StaffMember,
  SystemConfig,
  WebsiteCollection,
} from '../../../types';
import { LandingAllPagesView } from './LandingAllPagesView';
import { LandingTemplatesPageView } from './LandingTemplatesPageView';
import { LandingBuilderWorkspaceView } from './LandingBuilderWorkspaceView';
import { LandingImportPageView } from './LandingImportPageView';

export type LandingHubTab = 'all' | 'templates' | 'builder' | 'importer';

interface LandingPagesHubViewProps {
  initialTab?: LandingHubTab;
  landings: LandingPage[];
  products: Product[];
  staff?: StaffMember[];
  reviews?: CustomerReview[];
  campaigns?: MarketingCampaign[];
  coupons?: PromoCode[];
  dynamicCategories?: DynamicCategory[];
  websiteCollections?: WebsiteCollection[];
  beautyServices?: BeautyService[];
  landingForms?: LandingFormDefinition[];
  customLandingTemplates?: CustomLandingTemplate[];
  landingRedirects?: LandingRedirectRule[];
  landingImportHistory?: LandingImportRecord[];
  config?: SystemConfig;
  onSaveLanding: (landing: LandingPage) => void;
  onDeleteLanding: (id: number) => void;
  onSaveLandingTemplate?: (tpl: CustomLandingTemplate) => void | Promise<void>;
  onDeleteLandingTemplate?: (templateId: string) => void | Promise<void>;
  onSaveLandingRedirects?: (next: LandingRedirectRule[]) => void;
  onRecordLandingImport?: (record: LandingImportRecord, page?: LandingPage) => void | Promise<void>;
  onRestoreLandingBackup?: (backupJson: unknown) => Promise<{ ok: boolean; landing?: LandingPage; error?: string }>;
  onNavigate: (pageId: string) => void;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

export const LandingPagesHubView: React.FC<LandingPagesHubViewProps> = ({
  initialTab = 'all',
  landings,
  products,
  staff = [],
  reviews = [],
  campaigns = [],
  coupons = [],
  dynamicCategories = [],
  websiteCollections = [],
  beautyServices = [],
  landingForms = [],
  customLandingTemplates = [],
  landingRedirects = [],
  landingImportHistory = [],
  config,
  onSaveLanding,
  onDeleteLanding,
  onSaveLandingTemplate,
  onDeleteLandingTemplate,
  onSaveLandingRedirects,
  onRecordLandingImport,
  onRestoreLandingBackup,
  onNavigate,
  userRole = 'Admin',
  userName = 'Admin Staff',
  staffGrantedPermissions,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<LandingHubTab>(initialTab);
  const [activeBuilderPage, setActiveBuilderPage] = useState<LandingPage | null>(null);
  const [activeImporterPage, setActiveImporterPage] = useState<LandingPage | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const openBuilderFor = (lp: LandingPage) => {
    if (lp.renderMode === 'imported_code') {
      setActiveImporterPage(lp);
      setActiveTab('importer');
      return;
    }
    setActiveBuilderPage(lp);
    setActiveTab('builder');
  };

  const tabs: { id: LandingHubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'all', label: isBn ? 'সব পেজ' : 'All Pages', icon: FileText },
    { id: 'templates', label: isBn ? 'টেমপ্লেট' : 'Templates', icon: LayoutTemplate },
    { id: 'builder', label: isBn ? 'পেজ বিল্ডার' : 'Page Builder', icon: Wrench },
    { id: 'importer', label: isBn ? 'কোড ইম্পোর্টার' : 'Code Importer', icon: Code2 },
  ];

  return (
    <div className="space-y-4">
      {/* Strict 4-Tab Bar — Isolated Editing Mode Per Tab */}
      <div className="p-2 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center gap-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
                isActive
                  ? 'bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white shadow-xs'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] hover:border-[#A085AB] border border-[var(--admin-border)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'all' && (
        <LandingAllPagesView
          landings={landings}
          products={products}
          staff={staff}
          campaigns={campaigns}
          customTemplates={customLandingTemplates}
          landingRedirects={landingRedirects}
          onSaveLanding={onSaveLanding}
          onDeleteLanding={onDeleteLanding}
          onSaveLandingRedirects={onSaveLandingRedirects}
          onRestoreLandingBackup={onRestoreLandingBackup}
          onOpenBuilder={openBuilderFor}
          onOpenTemplates={() => setActiveTab('templates')}
          onOpenImporter={(lp) => {
            setActiveImporterPage(lp || null);
            setActiveTab('importer');
          }}
          onNavigate={onNavigate}
          userRole={userRole}
          userName={userName}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
        />
      )}

      {activeTab === 'templates' && (
        <LandingTemplatesPageView
          landings={landings}
          products={products}
          customTemplates={customLandingTemplates}
          onSaveTemplate={onSaveLandingTemplate}
          onDeleteTemplate={onDeleteLandingTemplate}
          onSaveLanding={onSaveLanding}
          onOpenBuilder={openBuilderFor}
          userRole={userRole}
          userName={userName}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
        />
      )}

      {activeTab === 'builder' && (
        <LandingBuilderWorkspaceView
          page={
            activeBuilderPage ||
            landings.find((l) => !l.deletedAt && l.renderMode !== 'imported_code') ||
            null
          }
          landings={landings.filter((l) => !l.deletedAt && l.renderMode !== 'imported_code')}
          products={products}
          reviews={reviews}
          dynamicCategories={dynamicCategories}
          websiteCollections={websiteCollections}
          beautyServices={beautyServices}
          landingForms={landingForms}
          campaigns={campaigns}
          coupons={coupons}
          config={config}
          onSelectPage={(lp) => setActiveBuilderPage(lp)}
          onSaveLanding={onSaveLanding}
          onBack={() => {
            setActiveBuilderPage(null);
            setActiveTab('all');
          }}
          userRole={userRole}
          userName={userName}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
        />
      )}

      {activeTab === 'importer' && (
        <LandingImportPageView
          landings={landings}
          initialEditingPage={activeImporterPage}
          campaigns={campaigns}
          importHistory={landingImportHistory}
          onRecordLandingImport={onRecordLandingImport}
          onSaveLanding={onSaveLanding}
          onOpenBuilder={openBuilderFor}
          onNavigate={(pid) => {
            if (pid === 'all_landing_pages') setActiveTab('all');
            else onNavigate(pid);
          }}
          userRole={userRole}
          userName={userName}
          staffGrantedPermissions={staffGrantedPermissions}
          lang={lang}
        />
      )}
    </div>
  );
};

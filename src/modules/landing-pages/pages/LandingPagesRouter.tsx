import React, { useEffect, useState } from 'react';
import {
  CustomerReview,
  CustomLandingTemplate,
  DynamicCategory,
  LandingAnalyticsEvent,
  LandingImportRecord,
  LandingPage,
  LandingRedirectRule,
  Language,
  MarketingCampaign,
  Order,
  Product,
  PromoCode,
  StaffMember,
  WebsiteCollection,
} from '../../../types';
import { LandingAllPagesView } from './LandingAllPagesView';
import { LandingCreatePageView } from './LandingCreatePageView';
import { LandingImportPageView } from './LandingImportPageView';
import { LandingTemplatesPageView } from './LandingTemplatesPageView';
import { LandingBuilderWorkspaceView } from './LandingBuilderWorkspaceView';
import { LandingAnalyticsView } from './LandingAnalyticsView';

export interface LandingPagesRouterProps {
  pageId: string;
  landings: LandingPage[];
  products: Product[];
  orders?: Order[];
  staff?: StaffMember[];
  reviews?: CustomerReview[];
  campaigns?: MarketingCampaign[];
  coupons?: PromoCode[];
  dynamicCategories?: DynamicCategory[];
  websiteCollections?: WebsiteCollection[];
  customLandingTemplates?: CustomLandingTemplate[];
  landingRedirects?: LandingRedirectRule[];
  landingImportHistory?: LandingImportRecord[];
  landingAnalyticsEvents?: LandingAnalyticsEvent[];
  onSaveLanding: (landing: LandingPage) => void;
  onDeleteLanding: (id: number) => void;
  onSaveLandingTemplate?: (tpl: CustomLandingTemplate) => void | Promise<void>;
  onDeleteLandingTemplate?: (templateId: string) => void | Promise<void>;
  onSaveLandingRedirects?: (next: LandingRedirectRule[]) => void;
  onRecordLandingImport?: (record: LandingImportRecord, page?: LandingPage) => void | Promise<void>;
  onNavigate: (pageId: string) => void;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

export const LandingPagesRouter: React.FC<LandingPagesRouterProps> = ({
  pageId,
  landings,
  products,
  orders = [],
  staff = [],
  reviews = [],
  campaigns = [],
  coupons = [],
  dynamicCategories = [],
  websiteCollections = [],
  customLandingTemplates = [],
  landingRedirects = [],
  landingImportHistory = [],
  landingAnalyticsEvents = [],
  onSaveLanding,
  onDeleteLanding,
  onSaveLandingTemplate,
  onDeleteLandingTemplate,
  onSaveLandingRedirects,
  onRecordLandingImport,
  onNavigate,
  userRole = 'Admin',
  userName = 'Admin Staff',
  staffGrantedPermissions,
  lang = 'en',
}) => {
  const [activeBuilderPage, setActiveBuilderPage] = useState<LandingPage | null>(null);

  useEffect(() => {
    if (pageId !== 'visual_builder' && pageId !== 'landing_pages.builder') {
      setActiveBuilderPage(null);
    }
  }, [pageId]);

  const openBuilderFor = (lp: LandingPage) => {
    setActiveBuilderPage(lp);
    onNavigate('visual_builder');
  };

  if (pageId === 'visual_builder' || pageId === 'landing_pages.builder') {
    return (
      <LandingBuilderWorkspaceView
        page={activeBuilderPage || landings.find((l) => !l.deletedAt) || null}
        landings={landings}
        products={products}
        reviews={reviews}
        dynamicCategories={dynamicCategories}
        websiteCollections={websiteCollections}
        campaigns={campaigns}
        coupons={coupons}
        onSelectPage={(lp) => setActiveBuilderPage(lp)}
        onSaveLanding={onSaveLanding}
        onBack={() => {
          setActiveBuilderPage(null);
          onNavigate('all_landing_pages');
        }}
        userRole={userRole}
        userName={userName}
        staffGrantedPermissions={staffGrantedPermissions}
        lang={lang}
      />
    );
  }

  if (pageId === 'create_landing_page' || pageId === 'landing_pages.create') {
    return (
      <LandingCreatePageView
        landings={landings}
        products={products}
        customTemplates={customLandingTemplates}
        dynamicCategories={dynamicCategories}
        websiteCollections={websiteCollections}
        campaigns={campaigns}
        coupons={coupons}
        onSaveLanding={onSaveLanding}
        onSaveTemplate={onSaveLandingTemplate}
        onOpenBuilder={openBuilderFor}
        onNavigate={onNavigate}
        userRole={userRole}
        userName={userName}
        staffGrantedPermissions={staffGrantedPermissions}
        lang={lang}
      />
    );
  }

  if (pageId === 'import_landing_page' || pageId === 'landing_pages.import') {
    return (
      <LandingImportPageView
        landings={landings}
        campaigns={campaigns}
        importHistory={landingImportHistory}
        onRecordLandingImport={onRecordLandingImport}
        onOpenBuilder={openBuilderFor}
        onNavigate={onNavigate}
        userRole={userRole}
        userName={userName}
        staffGrantedPermissions={staffGrantedPermissions}
        lang={lang}
      />
    );
  }

  if (pageId === 'landing_templates' || pageId === 'landing_pages.templates') {
    return (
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
    );
  }

  if (pageId === 'landing_analytics' || pageId === 'landing_pages.analytics') {
    return (
      <LandingAnalyticsView
        landings={landings}
        analyticsEvents={landingAnalyticsEvents}
        orders={orders}
        products={products}
        campaigns={campaigns}
        onSaveLanding={onSaveLanding}
        onOpenBuilder={openBuilderFor}
        userRole={userRole}
        userName={userName}
        staffGrantedPermissions={staffGrantedPermissions}
        lang={lang}
      />
    );
  }

  // Default: All Pages ('all_landing_pages', 'landings', 'landing_pages.all', legacy aliases)
  return (
    <LandingAllPagesView
      landings={landings}
      products={products}
      staff={staff}
      campaigns={campaigns}
      landingRedirects={landingRedirects}
      onSaveLanding={onSaveLanding}
      onDeleteLanding={onDeleteLanding}
      onSaveLandingRedirects={onSaveLandingRedirects}
      onOpenBuilder={openBuilderFor}
      onNavigate={onNavigate}
      userRole={userRole}
      userName={userName}
      staffGrantedPermissions={staffGrantedPermissions}
      lang={lang}
    />
  );
};

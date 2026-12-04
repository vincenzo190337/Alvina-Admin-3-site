import React, { useState } from 'react';
import type {
  BeautyBooking,
  BeautyGalleryItem,
  BeautyPackage,
  BeautyService,
  BeautySpecialist,
  CrmCustomer,
  CustomerReview,
  CustomLandingTemplate,
  DynamicCategory,
  LandingAbExperiment,
  LandingAnalyticsEvent,
  LandingFormDefinition,
  LandingImportRecord,
  LandingLeadSettings,
  LandingLeadSubmission,
  LandingPage,
  LandingRedirectRule,
  Language,
  MarketingCampaign,
  Order,
  Product,
  PromoCode,
  StaffMember,
  SystemConfig,
  WebsiteCollection,
} from '../../../types';
import { LandingOverviewView } from './LandingOverviewView';
import { LandingHubTab, LandingPagesHubView } from './LandingPagesHubView';
import { LandingFormsLeadsView } from './LandingFormsLeadsView';
import { LandingAnalyticsView } from './LandingAnalyticsView';

export interface LandingPagesRouterProps {
  pageId: string;
  landings: LandingPage[];
  products: Product[];
  orders?: Order[];
  staff?: StaffMember[];
  customers?: CrmCustomer[];
  config?: SystemConfig;
  reviews?: CustomerReview[];
  campaigns?: MarketingCampaign[];
  coupons?: PromoCode[];
  dynamicCategories?: DynamicCategory[];
  websiteCollections?: WebsiteCollection[];
  customLandingTemplates?: CustomLandingTemplate[];
  landingRedirects?: LandingRedirectRule[];
  landingImportHistory?: LandingImportRecord[];
  landingAnalyticsEvents?: LandingAnalyticsEvent[];
  landingForms?: LandingFormDefinition[];
  landingLeads?: LandingLeadSubmission[];
  landingLeadSettings?: LandingLeadSettings;
  landingAbExperiments?: LandingAbExperiment[];
  beautyServices?: BeautyService[];
  beautyPackages?: BeautyPackage[];
  beautyBookings?: BeautyBooking[];
  beautyGallery?: BeautyGalleryItem[];
  beautySpecialists?: BeautySpecialist[];
  onSaveLanding: (landing: LandingPage) => void;
  onDeleteLanding: (id: number) => void;
  onSaveLandingTemplate?: (tpl: CustomLandingTemplate) => void | Promise<void>;
  onDeleteLandingTemplate?: (templateId: string) => void | Promise<void>;
  onSaveLandingRedirects?: (next: LandingRedirectRule[]) => void;
  onRecordLandingImport?: (record: LandingImportRecord, page?: LandingPage) => void | Promise<void>;
  onSaveLandingForm?: (form: LandingFormDefinition) => void | Promise<void>;
  onDeleteLandingForm?: (id: string) => void | Promise<void>;
  onUpdateLandingLead?: (lead: LandingLeadSubmission) => void | Promise<void>;
  onSaveLandingLeadSettings?: (settings: LandingLeadSettings) => void | Promise<void>;
  onSaveLandingAbExperiment?: (exp: LandingAbExperiment) => void | Promise<void>;
  onUpdateLandingAbStatus?: (id: string, status: LandingAbExperiment['status']) => void | Promise<void>;
  onSelectLandingAbWinner?: (id: string, winner: 'A' | 'B', applyToPage?: boolean) => void | Promise<void>;
  onRestoreLandingBackup?: (backupJson: unknown) => Promise<{ ok: boolean; landing?: LandingPage; error?: string }>;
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
  config,
  reviews = [],
  campaigns = [],
  coupons = [],
  dynamicCategories = [],
  websiteCollections = [],
  customLandingTemplates = [],
  landingRedirects = [],
  landingImportHistory = [],
  landingAnalyticsEvents = [],
  landingForms = [],
  landingLeads = [],
  landingLeadSettings,
  landingAbExperiments = [],
  beautyServices = [],
  beautyBookings = [],
  onSaveLanding,
  onDeleteLanding,
  onSaveLandingTemplate,
  onDeleteLandingTemplate,
  onSaveLandingRedirects,
  onRecordLandingImport,
  onSaveLandingForm,
  onDeleteLandingForm,
  onUpdateLandingLead,
  onSaveLandingLeadSettings,
  onSaveLandingAbExperiment,
  onUpdateLandingAbStatus,
  onSelectLandingAbWinner,
  onRestoreLandingBackup,
  onNavigate,
  userRole = 'Admin',
  userName = 'Admin Staff',
  staffGrantedPermissions,
  lang = 'en',
}) => {
  const [hubInitialTab, setHubInitialTab] = useState<LandingHubTab>('all');

  if (pageId === 'landing_overview' || pageId === 'landing_pages.overview') {
    return (
      <LandingOverviewView
        landings={landings}
        analyticsEvents={landingAnalyticsEvents}
        landingForms={landingForms}
        landingLeads={landingLeads}
        landingAbExperiments={landingAbExperiments}
        onNavigate={onNavigate}
        onOpenSection={(tab) => {
          setHubInitialTab(tab);
          onNavigate('all_landing_pages');
        }}
        lang={lang}
      />
    );
  }

  if (
    pageId === 'landing_forms_leads' ||
    pageId === 'landing_forms' ||
    pageId === 'landing_leads' ||
    pageId === 'landing_pages.forms' ||
    pageId === 'landing_pages.leads'
  ) {
    return (
      <LandingFormsLeadsView
        landings={landings}
        landingForms={landingForms}
        landingLeads={landingLeads}
        landingLeadSettings={landingLeadSettings}
        staff={staff}
        onSaveLandingForm={onSaveLandingForm}
        onDeleteLandingForm={onDeleteLandingForm}
        onUpdateLandingLead={onUpdateLandingLead}
        onSaveLandingLeadSettings={onSaveLandingLeadSettings}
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
        landingLeads={landingLeads}
        beautyBookings={beautyBookings}
        landingAbExperiments={landingAbExperiments}
        campaigns={campaigns}
        config={config}
        onSaveLanding={onSaveLanding}
        onSaveLandingAbExperiment={onSaveLandingAbExperiment}
        onUpdateLandingAbStatus={onUpdateLandingAbStatus}
        onSelectLandingAbWinner={onSelectLandingAbWinner}
        onOpenBuilder={() => {
          setHubInitialTab('builder');
          onNavigate('all_landing_pages');
        }}
        userRole={userRole}
        userName={userName}
        staffGrantedPermissions={staffGrantedPermissions}
        lang={lang}
      />
    );
  }

  const resolvedHubTab: LandingHubTab =
    pageId === 'landing_templates' || pageId === 'landing_pages.templates'
      ? 'templates'
      : pageId === 'visual_builder' || pageId === 'landing_pages.builder'
        ? 'builder'
        : pageId === 'import_landing_page' || pageId === 'landing_pages.import'
          ? 'importer'
          : hubInitialTab;

  return (
    <LandingPagesHubView
      initialTab={resolvedHubTab}
      landings={landings}
      products={products}
      staff={staff}
      reviews={reviews}
      campaigns={campaigns}
      coupons={coupons}
      dynamicCategories={dynamicCategories}
      websiteCollections={websiteCollections}
      beautyServices={beautyServices}
      landingForms={landingForms}
      customLandingTemplates={customLandingTemplates}
      landingRedirects={landingRedirects}
      landingImportHistory={landingImportHistory}
      config={config}
      onSaveLanding={onSaveLanding}
      onDeleteLanding={onDeleteLanding}
      onSaveLandingTemplate={onSaveLandingTemplate}
      onDeleteLandingTemplate={onDeleteLandingTemplate}
      onSaveLandingRedirects={onSaveLandingRedirects}
      onRecordLandingImport={onRecordLandingImport}
      onRestoreLandingBackup={onRestoreLandingBackup}
      onNavigate={onNavigate}
      userRole={userRole}
      userName={userName}
      staffGrantedPermissions={staffGrantedPermissions}
      lang={lang}
    />
  );
};

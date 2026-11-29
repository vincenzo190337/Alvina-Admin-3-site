import React, { useState, useMemo } from 'react';
import {
  CourierService,
  ExternalConnectionConfig,
  ExternalApiToken,
  IntegrationSyncLog,
  MarketingChannelConnection,
  SystemConfig,
  TrackingPixel,
  WebsiteNotificationSettings,
  WebsitePaymentConfig,
  Language,
} from '../../../types';
import { getCsrfToken } from '../../../services/security/securityService';
import {
  Plug,
  Truck,
  CreditCard,
  MessageSquare,
  Mail,
  BarChart3,
  Globe,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Power,
  Settings2,
  FileText,
  Plus,
} from 'lucide-react';

type UnifiedStatus = 'Connected' | 'Disconnected' | 'Pending' | 'Error' | 'Disabled';
type IntegrationCategory =
  | 'All'
  | 'Courier Services'
  | 'Payment Gateways'
  | 'SMS Providers'
  | 'WhatsApp'
  | 'Email Providers'
  | 'Google Analytics'
  | 'Meta Integrations'
  | 'Other External Services';

interface UnifiedConnectionItem {
  key: string;
  kind: 'courier' | 'payment' | 'sms' | 'whatsapp' | 'email' | 'pixel' | 'marketing_channel' | 'external';
  providerName: string;
  integrationType: Exclude<IntegrationCategory, 'All'>;
  connectedAccount: string;
  lastSync: string;
  status: UnifiedStatus;
  configSummary: string;
  rawId?: string | number;
  subKey?: string;
}

interface IntegrationConnectionsViewProps {
  couriers: CourierService[];
  paymentConfig?: WebsitePaymentConfig;
  websiteNotificationSettings?: WebsiteNotificationSettings;
  config: SystemConfig;
  pixels: TrackingPixel[];
  marketingChannels: MarketingChannelConnection[];
  externalConnections: ExternalConnectionConfig[];
  apiTokens: ExternalApiToken[];
  integrationSyncLogs: IntegrationSyncLog[];
  onSaveCourier?: (courier: CourierService) => void;
  onSavePaymentConfig?: (next: WebsitePaymentConfig) => void;
  onSaveWebsiteNotificationSettings?: (next: WebsiteNotificationSettings) => void;
  onSaveConfig?: (cfg: SystemConfig) => void;
  onSavePixel?: (tp: TrackingPixel) => void;
  onSaveExternalConnections?: (next: ExternalConnectionConfig[]) => void;
  onSaveIntegrationSyncLogs?: (next: IntegrationSyncLog[]) => void;
  onRefreshApiLogs?: () => Promise<void>;
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

export const IntegrationConnectionsView: React.FC<IntegrationConnectionsViewProps> = ({
  couriers,
  paymentConfig,
  websiteNotificationSettings,
  config,
  pixels,
  marketingChannels,
  externalConnections,
  apiTokens,
  integrationSyncLogs,
  onSaveCourier,
  onSavePaymentConfig,
  onSaveWebsiteNotificationSettings,
  onSaveConfig,
  onSavePixel,
  onSaveExternalConnections,
  onSaveIntegrationSyncLogs,
  onRefreshApiLogs,
  onNavigate,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';

  const [categoryFilter, setCategoryFilter] = useState<IntegrationCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'ALL' | UnifiedStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [testingKey, setTestingKey] = useState<string | null>(null);

  // Add External Storefront Connection
  const [showAddExternal, setShowAddExternal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPlatform, setNewPlatform] = useState('Laravel Storefront / API');
  const [newBaseUrl, setNewBaseUrl] = useState('');
  const [newApiKey, setNewApiKey] = useState('');

  // Inline Config Modal
  const [editingItem, setEditingItem] = useState<UnifiedConnectionItem | null>(null);
  const [editUrl, setEditUrl] = useState('');
  const [editKey, setEditKey] = useState('');
  const [editSecret, setEditSecret] = useState('');
  const [editAccount, setEditAccount] = useState('');

  const appendSyncLog = (log: IntegrationSyncLog) => {
    onSaveIntegrationSyncLogs?.([log, ...integrationSyncLogs].slice(0, 200));
  };

  const items: UnifiedConnectionItem[] = useMemo(() => {
    const list: UnifiedConnectionItem[] = [];

    // 1. Courier Services
    couriers.forEach((c) => {
      const hasCreds = Boolean(c.apiKey || c.token || c.clientId);
      let status: UnifiedStatus = 'Disconnected';
      if (c.status !== 'Active') {
        status = 'Disabled';
      } else if (c.connectionStatus === 'Error') {
        status = 'Error';
      } else if (c.connectionStatus === 'Connected' && hasCreds) {
        status = 'Connected';
      } else if (hasCreds && c.baseUrl) {
        status = 'Pending';
      }
      list.push({
        key: `courier-${c.id}`,
        kind: 'courier',
        rawId: c.id,
        providerName: c.name,
        integrationType: 'Courier Services',
        connectedAccount: c.storeId || c.contact || 'Not configured',
        lastSync: c.lastSyncAt ? new Date(c.lastSyncAt).toLocaleString() : 'Never synced',
        status,
        configSummary: c.baseUrl || 'No API Base URL configured',
      });
    });

    // 2. Payment Gateways (from existing WebsitePaymentConfig)
    if (paymentConfig) {
      const mfsGateways: { id: 'bkash' | 'nagad' | 'rocket'; label: string; enabled: boolean; num?: string }[] = [
        { id: 'bkash', label: 'bKash Merchant / Payment', enabled: paymentConfig.bkashEnabled, num: paymentConfig.bkashNumber },
        { id: 'nagad', label: 'Nagad Merchant / Payment', enabled: paymentConfig.nagadEnabled, num: paymentConfig.nagadNumber },
        { id: 'rocket', label: 'Rocket Payment', enabled: paymentConfig.rocketEnabled, num: paymentConfig.rocketNumber },
      ];
      mfsGateways.forEach((gw) => {
        const hasNumber = Boolean((gw.num || '').trim());
        const status: UnifiedStatus = !gw.enabled ? 'Disabled' : hasNumber ? 'Connected' : 'Pending';
        list.push({
          key: `payment-${gw.id}`,
          kind: 'payment',
          subKey: gw.id,
          providerName: gw.label,
          integrationType: 'Payment Gateways',
          connectedAccount: gw.num || 'Account number missing',
          lastSync: 'Live storefront config',
          status,
          configSummary: hasNumber ? `Merchant #: ${gw.num}` : 'Requires merchant wallet number',
        });
      });
      list.push({
        key: 'payment-bank',
        kind: 'payment',
        subKey: 'bank',
        providerName: 'Manual Bank Transfer Verification',
        integrationType: 'Payment Gateways',
        connectedAccount: 'Admin Bank Verification Queue',
        lastSync: 'Live storefront config',
        status: paymentConfig.bankTransferEnabled ? 'Connected' : 'Disabled',
        configSummary: 'Managed in Website Payments & Finance Reconcile',
      });
    }

    // 3. SMS Providers (honest status: no live external SMS API gateway configured unless otpProviderConfigured)
    const smsEnabled = Boolean(websiteNotificationSettings?.channels?.sms);
    const otpConfigured = Boolean(paymentConfig?.otpProviderConfigured);
    list.push({
      key: 'sms-gateway',
      kind: 'sms',
      providerName: 'SMS Gateway Provider',
      integrationType: 'SMS Providers',
      connectedAccount: otpConfigured ? 'OTP / SMS Provider Configured' : 'No external SMS API gateway linked',
      lastSync: '—',
      status: !smsEnabled ? 'Disabled' : otpConfigured ? 'Connected' : 'Pending',
      configSummary: smsEnabled
        ? otpConfigured
          ? 'SMS channel active'
          : 'Channel enabled; external SMS API credentials required'
        : 'Disabled in Notification Settings',
    });

    // 4. WhatsApp
    const waEnabled = Boolean(websiteNotificationSettings?.channels?.whatsapp);
    const waNumber = (config.whatsapp || '').trim();
    list.push({
      key: 'whatsapp-business',
      kind: 'whatsapp',
      providerName: 'WhatsApp Business Dispatch',
      integrationType: 'WhatsApp',
      connectedAccount: waNumber || 'No WhatsApp number configured',
      lastSync: 'Live config',
      status: !waEnabled ? 'Disabled' : waNumber ? 'Connected' : 'Pending',
      configSummary: waNumber ? `Business Line: ${waNumber}` : 'Configure WhatsApp number in System Config',
    });

    // 5. Email Providers
    const emailEnabled = Boolean(websiteNotificationSettings?.channels?.email);
    const emailChannel = marketingChannels.find((mc) => mc.channelKey === 'email');
    list.push({
      key: 'email-provider',
      kind: 'email',
      providerName: emailChannel?.name || 'Transactional Email Provider',
      integrationType: 'Email Providers',
      connectedAccount: emailChannel?.accountLabel || emailChannel?.accountIdOrPixel || 'No SMTP / Email API connected',
      lastSync: emailChannel?.lastSyncAt ? new Date(emailChannel.lastSyncAt).toLocaleString() : '—',
      status: !emailEnabled
        ? 'Disabled'
        : emailChannel?.status === 'Connected'
        ? 'Connected'
        : 'Pending',
      configSummary: emailEnabled
        ? 'Managed in Website Notifications & Marketing Channels'
        : 'Email channel disabled',
    });

    // 6 & 7. Google Analytics & Meta Integrations (from TrackingPixel + MarketingChannelConnection)
    pixels.forEach((px) => {
      const isMeta = px.platform.toLowerCase().includes('facebook') || px.platform.toLowerCase().includes('meta');
      const isGoogle = px.platform.toLowerCase().includes('google');
      const integrationType: Exclude<IntegrationCategory, 'All'> = isMeta
        ? 'Meta Integrations'
        : isGoogle
        ? 'Google Analytics'
        : 'Other External Services';
      const hasId = Boolean((px.pixelId || '').trim());
      const status: UnifiedStatus = px.status !== 'Active' ? 'Disabled' : hasId ? 'Connected' : 'Disconnected';
      list.push({
        key: `pixel-${px.id}`,
        kind: 'pixel',
        rawId: px.id,
        providerName: px.platform,
        integrationType,
        connectedAccount: px.pixelId || 'Pixel / Measurement ID missing',
        lastSync: px.lastVerified || 'Not verified',
        status,
        configSummary: px.targetUrl || px.channelType || 'Storefront Tracking',
      });
    });

    marketingChannels
      .filter(
        (mc) =>
          mc.channelKey === 'meta_pixel' ||
          mc.channelKey === 'meta_capi' ||
          mc.channelKey === 'ga4' ||
          mc.channelKey === 'google_ads'
      )
      .forEach((mc) => {
        const isMeta = mc.channelKey === 'meta_pixel' || mc.channelKey === 'meta_capi';
        const integrationType: Exclude<IntegrationCategory, 'All'> = isMeta
          ? 'Meta Integrations'
          : 'Google Analytics';
        const status: UnifiedStatus =
          mc.status === 'Connected'
            ? 'Connected'
            : mc.status === 'Integration Pending'
            ? 'Pending'
            : mc.status === 'Paused'
            ? 'Disabled'
            : 'Disconnected';
        list.push({
          key: `mkt-${mc.id}`,
          kind: 'marketing_channel',
          rawId: mc.id,
          providerName: mc.name,
          integrationType,
          connectedAccount: mc.accountLabel || mc.accountIdOrPixel || 'Not linked',
          lastSync: mc.lastSyncAt ? new Date(mc.lastSyncAt).toLocaleString() : 'Never synced',
          status,
          configSummary: mc.notes || 'Configured in Marketing Channels',
        });
      });

    // 8. Other External Storefronts / APIs
    externalConnections.forEach((conn) => {
      const status: UnifiedStatus =
        conn.status === 'Paused'
          ? 'Disabled'
          : conn.baseUrl && conn.apiKey
          ? 'Connected'
          : 'Disconnected';
      list.push({
        key: `ext-${conn.id}`,
        kind: 'external',
        rawId: conn.id,
        providerName: conn.name,
        integrationType: 'Other External Services',
        connectedAccount: conn.platform,
        lastSync: conn.lastSyncAt ? new Date(conn.lastSyncAt).toLocaleString() : 'Never synced',
        status,
        configSummary: conn.baseUrl,
      });
    });

    return list;
  }, [couriers, paymentConfig, websiteNotificationSettings, config, pixels, marketingChannels, externalConnections]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (categoryFilter !== 'All' && item.integrationType !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.providerName.toLowerCase().includes(q) ||
          item.integrationType.toLowerCase().includes(q) ||
          item.connectedAccount.toLowerCase().includes(q) ||
          item.configSummary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, categoryFilter, statusFilter, searchQuery]);

  const handleTestConnection = async (item: UnifiedConnectionItem) => {
    setTestingKey(item.key);
    const startIso = new Date().toISOString();
    try {
      const csrf = await getCsrfToken();

      if (item.kind === 'courier') {
        const c = couriers.find((x) => x.id === item.rawId);
        if (!c) return;
        const res = await fetch('/api/integrations/courier-test', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
          body: JSON.stringify({
            courierName: c.name,
            apiKey: c.apiKey || c.token || c.clientId || '',
            baseUrl: c.baseUrl || '',
          }),
        });
        const data = await res.json().catch(() => ({}));
        const ok = res.ok && Boolean(data.ok);
        onSaveCourier?.({
          ...c,
          connectionStatus: ok ? 'Connected' : 'Error',
          lastSyncAt: new Date().toISOString(),
        });
        appendSyncLog({
          id: `SYN-${Date.now()}`,
          integrationName: c.name,
          integrationType: 'Courier',
          source: 'ALVINA ERP',
          destination: c.baseUrl || c.name,
          syncType: 'Credential Test',
          startTime: startIso,
          completionTime: new Date().toISOString(),
          recordsProcessed: 1,
          recordsSuccessful: ok ? 1 : 0,
          recordsFailed: ok ? 0 : 1,
          status: ok ? 'Success' : 'Failed',
          errorMessage: ok ? undefined : data.message || data.error || 'Credential check failed',
          retryPayload: {
            kind: 'courier_test',
            courierName: c.name,
            apiKey: c.apiKey || c.token || c.clientId || '',
            baseUrl: c.baseUrl || '',
          },
        });
        await onRefreshApiLogs?.();
        onNotify?.(ok ? 'success' : 'error', ok ? `${c.name} connection verified` : data.message || `${c.name} test failed`);
        return;
      }

      if (item.kind === 'pixel') {
        const px = pixels.find((x) => x.id === item.rawId);
        if (!px) return;
        const res = await fetch('/api/integrations/pixel-test', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
          body: JSON.stringify({
            platform: px.platform,
            pixelId: px.pixelId,
            eventName: 'PageView',
          }),
        });
        const data = await res.json().catch(() => ({}));
        const ok = res.ok && Boolean(data.ok);
        if (ok) {
          onSavePixel?.({ ...px, lastVerified: new Date().toISOString() });
        }
        appendSyncLog({
          id: `SYN-${Date.now()}`,
          integrationName: px.platform,
          integrationType: 'Pixel',
          source: 'ALVINA Storefront',
          destination: px.platform,
          syncType: 'Pixel Event Test',
          startTime: startIso,
          completionTime: new Date().toISOString(),
          recordsProcessed: 1,
          recordsSuccessful: ok ? 1 : 0,
          recordsFailed: ok ? 0 : 1,
          status: ok ? 'Success' : 'Failed',
          errorMessage: ok ? undefined : data.error || 'Pixel ID missing or rejected',
          retryPayload: { kind: 'pixel_test', platform: px.platform, pixelId: px.pixelId },
        });
        await onRefreshApiLogs?.();
        onNotify?.(ok ? 'success' : 'error', ok ? `${px.platform} test event queued (${data.eventId})` : 'Missing Pixel ID');
        return;
      }

      if (item.kind === 'external') {
        const conn = externalConnections.find((x) => x.id === item.rawId);
        const tokenToUse = conn?.apiKey || apiTokens.find((t) => t.status === 'Active')?.token || '';
        const res = await fetch('/api/external/products', {
          method: 'GET',
          headers: tokenToUse ? { Authorization: `Bearer ${tokenToUse}` } : {},
        });
        const data = await res.json().catch(() => ({}));
        const ok = res.ok && Boolean(data.ok);
        if (conn) {
          onSaveExternalConnections?.(
            externalConnections.map((c) =>
              c.id === conn.id ? { ...c, status: ok ? 'Connected' : 'Paused', lastSyncAt: new Date().toISOString() } : c
            )
          );
        }
        appendSyncLog({
          id: `SYN-${Date.now()}`,
          integrationName: conn?.name || item.providerName,
          integrationType: 'External API',
          source: 'ALVINA Products API',
          destination: conn?.baseUrl || 'External Storefront',
          syncType: 'Catalog Export',
          startTime: startIso,
          completionTime: new Date().toISOString(),
          recordsProcessed: Number(data.count || 0),
          recordsSuccessful: ok ? Number(data.count || 0) : 0,
          recordsFailed: ok ? 0 : 1,
          status: ok ? 'Success' : 'Failed',
          errorMessage: ok ? undefined : data.error || `HTTP ${res.status}`,
          retryPayload: { kind: 'external_products', token: tokenToUse },
        });
        await onRefreshApiLogs?.();
        onNotify?.(ok ? 'success' : 'error', ok ? `External API handshake OK (${data.count || 0} products)` : data.error || 'External API test failed');
        return;
      }

      // Config-level verification for Payment / WhatsApp / SMS / Email
      const isConfigured = item.status === 'Connected';
      onNotify?.(
        isConfigured ? 'info' : 'warning',
        isConfigured
          ? `${item.providerName} configuration is active (${item.connectedAccount})`
          : `${item.providerName} is ${item.status}: ${item.configSummary}`
      );
    } finally {
      setTestingKey(null);
    }
  };

  const handleToggleEnable = (item: UnifiedConnectionItem) => {
    if (item.kind === 'courier') {
      const c = couriers.find((x) => x.id === item.rawId);
      if (!c) return;
      const nextStatus = c.status === 'Active' ? 'Inactive' : 'Active';
      onSaveCourier?.({ ...c, status: nextStatus });
      onNotify?.('info', `${c.name} ${nextStatus === 'Active' ? 'enabled' : 'disabled'}`);
    } else if (item.kind === 'payment' && paymentConfig && onSavePaymentConfig) {
      const next = { ...paymentConfig };
      if (item.subKey === 'bkash') next.bkashEnabled = !next.bkashEnabled;
      if (item.subKey === 'nagad') next.nagadEnabled = !next.nagadEnabled;
      if (item.subKey === 'rocket') next.rocketEnabled = !next.rocketEnabled;
      if (item.subKey === 'bank') next.bankTransferEnabled = !next.bankTransferEnabled;
      onSavePaymentConfig(next);
    } else if (item.kind === 'pixel') {
      const px = pixels.find((x) => x.id === item.rawId);
      if (px) onSavePixel?.({ ...px, status: px.status === 'Active' ? 'Paused' : 'Active' });
    } else if (item.kind === 'external') {
      const conn = externalConnections.find((x) => x.id === item.rawId);
      if (conn) {
        onSaveExternalConnections?.(
          externalConnections.map((c) =>
            c.id === conn.id ? { ...c, status: c.status === 'Connected' ? 'Paused' : 'Connected' } : c
          )
        );
      }
    } else if ((item.kind === 'sms' || item.kind === 'whatsapp' || item.kind === 'email') && websiteNotificationSettings && onSaveWebsiteNotificationSettings) {
      const ch = item.kind;
      onSaveWebsiteNotificationSettings({
        ...websiteNotificationSettings,
        channels: {
          ...websiteNotificationSettings.channels,
          [ch]: !websiteNotificationSettings.channels[ch],
        },
      });
    }
  };

  const handleDisconnect = (item: UnifiedConnectionItem) => {
    if (item.kind === 'courier') {
      const c = couriers.find((x) => x.id === item.rawId);
      if (c) onSaveCourier?.({ ...c, connectionStatus: 'Disconnected' });
      onNotify?.('warning', `${item.providerName} marked Disconnected`);
    } else if (item.kind === 'external') {
      onSaveExternalConnections?.(
        externalConnections.map((c) => (c.id === item.rawId ? { ...c, status: 'Paused' } : c))
      );
      onNotify?.('warning', `${item.providerName} paused/disconnected`);
    } else {
      handleToggleEnable(item);
    }
  };

  const openConfigureModal = (item: UnifiedConnectionItem) => {
    setEditingItem(item);
    if (item.kind === 'courier') {
      const c = couriers.find((x) => x.id === item.rawId);
      setEditUrl(c?.baseUrl || '');
      setEditKey(c?.apiKey || '');
      setEditSecret(c?.courierSecretKey || '');
      setEditAccount(c?.storeId || '');
    } else if (item.kind === 'pixel') {
      const px = pixels.find((x) => x.id === item.rawId);
      setEditAccount(px?.pixelId || '');
      setEditUrl(px?.targetUrl || '');
      setEditKey(px?.conversionsApiToken || '');
      setEditSecret('');
    } else if (item.kind === 'external') {
      const conn = externalConnections.find((x) => x.id === item.rawId);
      setEditUrl(conn?.baseUrl || '');
      setEditKey(conn?.apiKey || '');
      setEditAccount(conn?.name || '');
      setEditSecret('');
    } else if (item.kind === 'whatsapp') {
      setEditAccount(config.whatsapp || '');
      setEditUrl('');
      setEditKey('');
      setEditSecret('');
    } else if (item.kind === 'payment' && paymentConfig) {
      setEditAccount(
        item.subKey === 'bkash'
          ? paymentConfig.bkashNumber || ''
          : item.subKey === 'nagad'
          ? paymentConfig.nagadNumber || ''
          : item.subKey === 'rocket'
          ? paymentConfig.rocketNumber || ''
          : ''
      );
    }
  };

  const handleSaveConfigure = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    if (editingItem.kind === 'courier') {
      const c = couriers.find((x) => x.id === editingItem.rawId);
      if (c) {
        onSaveCourier?.({
          ...c,
          baseUrl: editUrl.trim() || c.baseUrl,
          apiKey: editKey.trim() || c.apiKey,
          courierSecretKey: editSecret.trim() || c.courierSecretKey,
          storeId: editAccount.trim() || c.storeId,
        });
      }
    } else if (editingItem.kind === 'pixel') {
      const px = pixels.find((x) => x.id === editingItem.rawId);
      if (px) {
        onSavePixel?.({
          ...px,
          pixelId: editAccount.trim(),
          targetUrl: editUrl.trim() || px.targetUrl,
          conversionsApiToken: editKey.trim() || px.conversionsApiToken,
        });
      }
    } else if (editingItem.kind === 'external') {
      onSaveExternalConnections?.(
        externalConnections.map((c) =>
          c.id === editingItem.rawId
            ? { ...c, name: editAccount.trim() || c.name, baseUrl: editUrl.trim() || c.baseUrl, apiKey: editKey.trim() || c.apiKey }
            : c
        )
      );
    } else if (editingItem.kind === 'whatsapp' && onSaveConfig) {
      onSaveConfig({ ...config, whatsapp: editAccount.trim() });
    } else if (editingItem.kind === 'payment' && paymentConfig && onSavePaymentConfig) {
      const next = { ...paymentConfig };
      if (editingItem.subKey === 'bkash') next.bkashNumber = editAccount.trim();
      if (editingItem.subKey === 'nagad') next.nagadNumber = editAccount.trim();
      if (editingItem.subKey === 'rocket') next.rocketNumber = editAccount.trim();
      onSavePaymentConfig(next);
    }
    onNotify?.('success', `${editingItem.providerName} configuration updated`);
    setEditingItem(null);
  };

  const handleAddExternalConnection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newBaseUrl.trim()) return;
    const matchedActiveToken = newApiKey.trim() || apiTokens.find((t) => t.status === 'Active')?.token || '';
    const nextConn: ExternalConnectionConfig = {
      id: `conn-${Date.now()}`,
      name: newName.trim(),
      platform: newPlatform,
      baseUrl: newBaseUrl.trim(),
      apiKey: matchedActiveToken,
      status: matchedActiveToken ? 'Connected' : 'Paused',
      lastSyncAt: matchedActiveToken ? new Date().toISOString() : undefined,
    };
    onSaveExternalConnections?.([nextConn, ...externalConnections]);
    setNewName('');
    setNewBaseUrl('');
    setNewApiKey('');
    setShowAddExternal(false);
    onNotify?.('success', isBn ? 'নতুন কানেকশন যোগ হয়েছে' : `Added connection "${nextConn.name}"`);
  };

  const statusBadge = (status: UnifiedStatus) => {
    switch (status) {
      case 'Connected':
        return { cls: 'bg-emerald-500/20 text-emerald-300', icon: CheckCircle2 };
      case 'Pending':
        return { cls: 'bg-amber-500/20 text-amber-300', icon: Clock };
      case 'Error':
        return { cls: 'bg-rose-500/20 text-rose-300', icon: AlertTriangle };
      case 'Disabled':
        return { cls: 'bg-slate-500/20 text-slate-300', icon: Power };
      default:
        return { cls: 'bg-rose-500/15 text-rose-300', icon: XCircle };
    }
  };

  const categoryIcon = (cat: Exclude<IntegrationCategory, 'All'>) => {
    switch (cat) {
      case 'Courier Services': return Truck;
      case 'Payment Gateways': return CreditCard;
      case 'SMS Providers':
      case 'WhatsApp': return MessageSquare;
      case 'Email Providers': return Mail;
      case 'Google Analytics':
      case 'Meta Integrations': return BarChart3;
      default: return Globe;
    }
  };

  const connectedCount = items.filter((i) => i.status === 'Connected').length;
  const pendingOrDisconnected = items.filter((i) => i.status === 'Pending' || i.status === 'Disconnected').length;
  const errorCount = items.filter((i) => i.status === 'Error').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Plug className="w-5 h-5 text-[#2563EB]" />
            <span>{isBn ? 'সেন্ট্রালাইজড ইন্টিগ্রেশন ও কানেকশনস' : 'Integration Connections Hub'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'কুরিয়ার, পেমেন্ট গেটওয়ে, SMS, WhatsApp, ইমেইল, Google Analytics, Meta ও এক্সটার্নাল সার্ভিসের লাইভ স্ট্যাটাস'
              : 'Centralized live status across Couriers, Payments, SMS, WhatsApp, Email, Analytics, Meta Pixels & External APIs'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddExternal((v) => !v)}
          className="keep-white px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isBn ? 'এক্সটার্নাল কানেকশন যোগ' : 'Add External Connection'}</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'মোট ইন্টিগ্রেশন' : 'Total Integrations'}</div>
          <div className="text-2xl font-black text-[var(--admin-text)] font-mono tabular-nums mt-1">{items.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'সক্রিয় ও কানেক্টেড' : 'Connected & Verified'}</div>
          <div className="text-2xl font-black text-emerald-400 font-mono tabular-nums mt-1">{connectedCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'পেন্ডিং / বিচ্ছিন্ন' : 'Pending / Disconnected'}</div>
          <div className="text-2xl font-black text-amber-400 font-mono tabular-nums mt-1">{pendingOrDisconnected}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'এরর স্ট্যাটাস' : 'Error State'}</div>
          <div className="text-2xl font-black text-rose-400 font-mono tabular-nums mt-1">{errorCount}</div>
        </div>
      </div>

      {/* Add External Connection Form */}
      {showAddExternal && (
        <form onSubmit={handleAddExternalConnection} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <input type="text" required placeholder="Connection Name *" value={newName} onChange={(e) => setNewName(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
          <select value={newPlatform} onChange={(e) => setNewPlatform(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]">
            <option value="Laravel Storefront / API">Laravel Storefront / API</option>
            <option value="Laravel Sanctum Webhook">Laravel Sanctum Webhook</option>
            <option value="Next.js Storefront">Next.js Storefront</option>
            <option value="Mobile App (iOS/Android)">Mobile App (iOS/Android)</option>
          </select>
          <input type="url" required placeholder="https://store.example.com *" value={newBaseUrl} onChange={(e) => setNewBaseUrl(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono" />
          <div className="flex gap-2">
            <input type="text" placeholder="Bearer / API Key (optional)" value={newApiKey} onChange={(e) => setNewApiKey(e.target.value)} className="flex-1 px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono" />
            <button type="submit" className="keep-white px-4 py-2.5 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">Save</button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
          <input
            type="text"
            placeholder={isBn ? 'প্রোভাইডার খুঁজুন...' : 'Search integrations...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as IntegrationCategory)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
        >
          {[
            'All',
            'Courier Services',
            'Payment Gateways',
            'SMS Providers',
            'WhatsApp',
            'Email Providers',
            'Google Analytics',
            'Meta Integrations',
            'Other External Services',
          ].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | UnifiedStatus)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
        >
          <option value="ALL">All Statuses</option>
          <option value="Connected">Connected</option>
          <option value="Pending">Pending</option>
          <option value="Disconnected">Disconnected</option>
          <option value="Error">Error</option>
          <option value="Disabled">Disabled</option>
        </select>
      </div>

      {/* Integration List Table */}
      <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface)] text-[10px] uppercase font-bold text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3.5">{isBn ? 'প্রোভাইডার ও ধরন' : 'Provider & Type'}</th>
                <th className="p-3.5">{isBn ? 'কানেক্টেড অ্যাকাউন্ট' : 'Connected Account'}</th>
                <th className="p-3.5">{isBn ? 'সর্বশেষ সিঙ্ক' : 'Last Sync'}</th>
                <th className="p-3.5">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredItems.map((item) => {
                const badge = statusBadge(item.status);
                const BadgeIcon = badge.icon;
                const CatIcon = categoryIcon(item.integrationType);
                const isTesting = testingKey === item.key;
                return (
                  <tr key={item.key} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                          <CatIcon className="w-4 h-4 text-[#2563EB]" />
                        </div>
                        <div>
                          <div className="font-bold text-[var(--admin-text)]">{item.providerName}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">{item.integrationType}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-mono text-[11px] text-[var(--admin-text)]">{item.connectedAccount}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] truncate max-w-xs">{item.configSummary}</div>
                    </td>
                    <td className="p-3.5 font-mono text-[11px] text-[var(--admin-text-muted)]">{item.lastSync}</td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${badge.cls}`}>
                        <BadgeIcon className="w-3 h-3" />
                        <span>{item.status}</span>
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isTesting}
                          onClick={() => handleTestConnection(item)}
                          className="px-2.5 py-1 rounded-lg bg-[#2563EB]/15 text-[#2563EB] hover:bg-[#2563EB] hover:text-white font-semibold cursor-pointer inline-flex items-center gap-1"
                        >
                          <RefreshCw className={`w-3 h-3 ${isTesting ? 'animate-spin' : ''}`} />
                          <span>{isTesting ? 'Testing...' : 'Test'}</span>
                        </button>
                        {(item.kind === 'courier' || item.kind === 'pixel' || item.kind === 'external' || item.kind === 'whatsapp' || (item.kind === 'payment' && item.subKey !== 'bank')) && (
                          <button
                            type="button"
                            onClick={() => openConfigureModal(item)}
                            className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Settings2 className="w-3 h-3" />
                            <span>Config</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleEnable(item)}
                          className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] font-semibold cursor-pointer"
                        >
                          {item.status === 'Disabled' ? 'Enable' : item.status === 'Disconnected' ? 'Reconnect' : 'Disable'}
                        </button>
                        {(item.status === 'Connected' || item.status === 'Error') && (
                          <button
                            type="button"
                            onClick={() => handleDisconnect(item)}
                            className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 font-semibold cursor-pointer"
                          >
                            Disconnect
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onNavigate('integration_sync_logs')}
                          className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer inline-flex items-center gap-1"
                        >
                          <FileText className="w-3 h-3" />
                          <span>Logs</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Configure Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveConfigure} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">Configure {editingItem.providerName}</h4>
            <div className="space-y-3">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">
                  {editingItem.kind === 'pixel'
                    ? 'Pixel / Measurement ID'
                    : editingItem.kind === 'payment'
                    ? 'Merchant Wallet Number'
                    : editingItem.kind === 'whatsapp'
                    ? 'WhatsApp Business Number'
                    : 'Account / Store ID / Label'}
                </label>
                <input type="text" value={editAccount} onChange={(e) => setEditAccount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
              </div>
              {(editingItem.kind === 'courier' || editingItem.kind === 'pixel' || editingItem.kind === 'external') && (
                <>
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Base / Target URL</label>
                    <input type="text" value={editUrl} onChange={(e) => setEditUrl(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono" />
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">API Key / Conversions Token</label>
                    <input type="text" value={editKey} onChange={(e) => setEditKey(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono" />
                  </div>
                </>
              )}
              {editingItem.kind === 'courier' && (
                <div>
                  <label className="block text-[var(--admin-text-muted)] mb-1">Secret Key (leave masked/blank to keep existing)</label>
                  <input type="password" value={editSecret} onChange={(e) => setEditSecret(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono" />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingItem(null)} className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] cursor-pointer">Cancel</button>
              <button type="submit" className="keep-white px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">Save Config</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

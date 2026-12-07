import React, { useState, useEffect } from 'react';
import { CourierService, Language } from '../types';
import {
  Truck,
  Plus,
  Edit2,
  Trash2,
  X,
  Key,
  Eye,
  Power,
  CheckCircle2,
  Star,
  Activity,
} from 'lucide-react';
import { CourierBrandIcon } from '../components/ProviderBadge';
import {
  COURIER_ADAPTERS,
  CourierProviderId,
  courierService,
  inferProviderId,
  maskSecret,
} from '../integrations/couriers/courierService';

interface CouriersViewProps {
  couriers: CourierService[];
  userRole?: string;
  openAddOnMount?: boolean;
  onSaveCourier: (courier: CourierService) => void;
  onDeleteCourier: (courierId: number) => void;
  onNotify?: (type: 'success' | 'error' | 'info', message: string) => void;
  lang?: Language;
}

export const CouriersView: React.FC<CouriersViewProps> = ({
  couriers,
  userRole = 'Admin',
  openAddOnMount = false,
  onSaveCourier,
  onDeleteCourier,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [viewingCourier, setViewingCourier] = useState<CourierService | null>(null);
  const [formError, setFormError] = useState('');
  const [confirmDeleteCourier, setConfirmDeleteCourier] = useState<CourierService | null>(null);
  const [testingId, setTestingId] = useState<number | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [courierType, setCourierType] = useState<'Third-Party Courier' | 'Personal Delivery' | 'Express Hub'>(
    'Third-Party Courier'
  );
  const [contact, setContact] = useState('');
  const [serviceCoverage, setServiceCoverage] = useState('Nationwide (64 Districts)');
  const [codAvailable, setCodAvailable] = useState(true);
  const [isDefault, setIsDefault] = useState(false);
  const [defaultInsideCharge, setDefaultInsideCharge] = useState<number>(80);
  const [defaultOutsideCharge, setDefaultOutsideCharge] = useState<number>(150);
  const [returnCharge, setReturnCharge] = useState<number>(0);
  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupContact, setPickupContact] = useState('');
  const [pickupPhone, setPickupPhone] = useState('');
  const [serviceAreasText, setServiceAreasText] = useState('Dhaka, Chattogram, Sylhet, Rajshahi, Khulna');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [storeId, setStoreId] = useState('');
  const [clientId, setClientId] = useState('');
  const [token, setToken] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [extraParams, setExtraParams] = useState('');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [editingHasCreds, setEditingHasCreds] = useState(false);

  const isMaskedSecret = (val?: string): boolean => {
    if (!val) return false;
    return val.includes('****') || val.includes('••••');
  };

  const canSuperEdit =
    userRole === 'Admin' ||
    userRole === 'Merchant' ||
    userRole === 'Super Admin' ||
    userRole === 'Manager';

  const openAdd = () => {
    setFormError('');
    setEditingId(null);
    setName('');
    setCourierType('Third-Party Courier');
    setContact('');
    setServiceCoverage('Nationwide (64 Districts)');
    setCodAvailable(true);
    setIsDefault(false);
    setDefaultInsideCharge(80);
    setDefaultOutsideCharge(150);
    setReturnCharge(0);
    setPickupAddress('');
    setPickupContact('');
    setPickupPhone('');
    setServiceAreasText('Dhaka, Chattogram, Sylhet, Rajshahi, Khulna');
    setWebhookUrl('');
    setApiKey('');
    setStoreId('');
    setClientId('');
    setToken('');
    setBaseUrl('');
    setExtraParams('');
    setStatus('Active');
    setEditingHasCreds(false);
    setIsFormOpen(true);
  };

  useEffect(() => {
    if (openAddOnMount) {
      openAdd();
    }
  }, [openAddOnMount]);

  useEffect(() => {
    if (!isFormOpen && !confirmDeleteCourier && !viewingCourier) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFormOpen(false);
        setConfirmDeleteCourier(null);
        setViewingCourier(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFormOpen, confirmDeleteCourier, viewingCourier]);

  const openEdit = (c: CourierService) => {
    setFormError('');
    setEditingId(c.id);
    setName(c.name);
    setCourierType(c.courierType || 'Third-Party Courier');
    setContact(c.contact || '');
    setServiceCoverage(c.serviceCoverage || 'Nationwide (64 Districts)');
    setCodAvailable(c.codAvailable !== false);
    setIsDefault(Boolean(c.isDefault));
    setDefaultInsideCharge(c.defaultInsideCharge ?? 80);
    setDefaultOutsideCharge(c.defaultOutsideCharge ?? 150);
    setReturnCharge(c.returnCharge ?? 0);
    setPickupAddress(c.pickupAddress || '');
    setPickupContact(c.pickupContact || '');
    setPickupPhone(c.pickupPhone || '');
    setServiceAreasText((c.serviceAreas || ['Dhaka', 'Chattogram']).join(', '));
    setWebhookUrl(c.webhookUrl || '');
    setApiKey(isMaskedSecret(c.apiKey) ? '' : (c.apiKey || ''));
    setStoreId(c.storeId || '');
    setClientId(c.clientId || '');
    setToken(isMaskedSecret(c.token) ? '' : (c.token || ''));
    setBaseUrl(c.baseUrl || '');
    setExtraParams(c.extraParams || '');
    setStatus(c.status);
    setEditingHasCreds(Boolean(c.hasCredentials || c.apiKey || c.token || c.clientId));
    setIsFormOpen(true);
  };

  const syncToCourierService = (saved: CourierService) => {
    const pid: CourierProviderId = inferProviderId(saved.providerId || saved.name);
    const hasCreds = Boolean(saved.hasCredentials || saved.apiKey || saved.token || saved.clientId);
    courierService.saveConfig(pid, {
      apiKey: saved.apiKey && !isMaskedSecret(saved.apiKey) ? saved.apiKey : undefined,
      apiSecret: saved.token && !isMaskedSecret(saved.token) ? saved.token : undefined,
      clientId: saved.clientId || '',
      storeId: saved.storeId || '',
      apiUrl: saved.baseUrl || COURIER_ADAPTERS[pid].defaultBaseUrl,
      isConnected: saved.status === 'Active' && hasCreds,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError(isBn ? 'কুরিয়ার সার্ভিসের নাম আবশ্যক।' : 'Courier service name is required.');
      return;
    }
    setFormError('');

    const hasCreds = Boolean(apiKey.trim() || token.trim() || clientId.trim() || (editingId && editingHasCreds));
    const existingCourier = editingId ? couriers.find((c) => c.id === editingId) : undefined;
    const courierData: CourierService = {
      id: editingId ? editingId : Date.now(),
      name: name.trim(),
      courierType,
      providerId: existingCourier?.providerId || inferProviderId(name.trim()),
      contact: contact.trim(),
      serviceCoverage: serviceCoverage.trim(),
      codAvailable,
      isDefault,
      defaultInsideCharge: Math.max(0, defaultInsideCharge),
      defaultOutsideCharge: Math.max(0, defaultOutsideCharge),
      returnCharge: Math.max(0, returnCharge),
      pickupAddress: pickupAddress.trim() || undefined,
      pickupContact: pickupContact.trim() || undefined,
      pickupPhone: pickupPhone.trim() || undefined,
      serviceAreas: serviceAreasText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      webhookUrl: webhookUrl.trim() || undefined,
      webhookVerified: Boolean(webhookUrl.trim()),
      connectionStatus: hasCreds && status === 'Active' ? 'Connected' : 'Disconnected',
      lastSyncAt: hasCreds ? new Date().toISOString() : undefined,
      apiKey: apiKey.trim() || undefined,
      storeId: storeId.trim() || undefined,
      clientId: clientId.trim() || undefined,
      token: token.trim() || undefined,
      baseUrl: baseUrl.trim() || undefined,
      extraParams: extraParams.trim() || undefined,
      hasCredentials: hasCreds,
      status,
    };

    onSaveCourier(courierData);
    syncToCourierService(courierData);
    setIsFormOpen(false);
  };

  const handleToggleActive = (c: CourierService) => {
    const nextStatus = c.status === 'Active' ? 'Inactive' : 'Active';
    const hasCreds = Boolean(c.hasCredentials || c.apiKey || c.token || c.clientId);
    const updated: CourierService = {
      ...c,
      status: nextStatus,
      connectionStatus: nextStatus === 'Active' && hasCreds ? 'Connected' : 'Disconnected',
    };
    onSaveCourier(updated);
    syncToCourierService(updated);
    onNotify?.('info', `${c.name} marked ${nextStatus}.`);
  };

  const handleTestCourierConnection = async (c: CourierService) => {
    setTestingId(c.id);
    const pid = inferProviderId(c.providerId || c.name);
    const res = await courierService.testConnection(pid);
    setTestingId(null);
    onSaveCourier({
      ...c,
      apiKey: isMaskedSecret(c.apiKey) ? undefined : c.apiKey,
      token: isMaskedSecret(c.token) ? undefined : c.token,
      connectionStatus: res.success ? 'Connected' : 'Error',
      lastSyncAt: new Date().toISOString(),
    });
    onNotify?.(res.success ? 'success' : 'error', res.message);
  };

  const handleSetDefault = (c: CourierService) => {
    onSaveCourier({
      ...c,
      apiKey: isMaskedSecret(c.apiKey) ? undefined : c.apiKey,
      token: isMaskedSecret(c.token) ? undefined : c.token,
      isDefault: true,
    });
  };

  return (
    <div className="space-y-5">
      {/* Top Banner with Prominent Add Courier Action */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Truck className="w-5 h-5 text-[var(--admin-text)]" />
            <span>{isBn ? 'কুরিয়ার পার্টনার ও এপিআই কানেকশন' : 'Couriers & API Connections'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'Steadfast, Pathao, REDX, Paperfly, eCourier, Sundarban ও CarryBee সংযোগ, পিকআপ ও চার্জ সেটিংস'
              : 'Add couriers, configure masked API credentials, pickup settings, COD support, and webhook URLs'}
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#0F2342] text-white keep-white cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{isBn ? 'নতুন কুরিয়ার যোগ করুন' : 'Add Courier'}</span>
        </button>
      </div>

      {/* Responsive Couriers Table (Desktop) */}
      <div className="hidden lg:block rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden text-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[11px] font-semibold">
              <tr>
                <th className="py-3 px-4">{isBn ? 'কুরিয়ার' : 'Courier'}</th>
                <th className="py-3 px-3">{isBn ? 'ধরন' : 'Type'}</th>
                <th className="py-3 px-3">{isBn ? 'কভারেজ ও চার্জ' : 'Coverage & Charges'}</th>
                <th className="py-3 px-3">COD</th>
                <th className="py-3 px-3">{isBn ? 'API স্ট্যাটাস' : 'Connection'}</th>
                <th className="py-3 px-3">{isBn ? 'সর্বশেষ সিঙ্ক' : 'Last Sync'}</th>
                <th className="py-3 px-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                <th className="py-3 px-4 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {couriers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-[var(--admin-text-muted)]">
                    No couriers configured. Click Add Courier to connect Steadfast, Pathao, REDX, or Paperfly.
                  </td>
                </tr>
              ) : (
                couriers.map((c) => {
                  const hasCreds = Boolean(c.hasCredentials || c.apiKey || c.token || c.clientId);
                  const connLabel =
                    c.connectionStatus || (hasCreds && c.status === 'Active' ? 'Connected' : 'Disconnected');
                  return (
                    <tr key={c.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <CourierBrandIcon name={c.name} size="md" />
                          <div>
                            <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                              <span>{c.name}</span>
                              {c.isDefault && (
                                <span className="text-[10px] font-semibold text-amber-500 inline-flex items-center gap-0.5">
                                  <Star className="w-3 h-3 fill-amber-500" /> Default
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                              {c.contact || 'No hotline'} · Key: {c.apiKey ? maskSecret(c.apiKey) : 'Not set'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[var(--admin-text)]">
                        {c.courierType || 'Third-Party Courier'}
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-[var(--admin-text)]">{c.serviceCoverage || 'Nationwide'}</div>
                        <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                          In ৳{c.defaultInsideCharge ?? 80} · Out ৳{c.defaultOutsideCharge ?? 150} · Ret ৳{c.returnCharge ?? 0}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-[var(--admin-text)]">
                        {c.codAvailable !== false ? 'Yes' : 'No'}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-semibold ${
                            connLabel === 'Connected'
                              ? 'text-emerald-500'
                              : connLabel === 'Error'
                              ? 'text-rose-500'
                              : 'text-[var(--admin-text-muted)]'
                          }`}
                        >
                          {connLabel}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-[var(--admin-text-muted)]">
                        {c.lastSyncAt ? new Date(c.lastSyncAt).toLocaleString() : '—'}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-semibold ${
                            c.status === 'Active' ? 'text-emerald-500' : 'text-[var(--admin-text-muted)]'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingCourier(c)}
                            className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                            title="View Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={testingId === c.id}
                            onClick={() => handleTestCourierConnection(c)}
                            className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            title="Test API Connection"
                          >
                            <Activity className="w-3 h-3" />
                            <span>{testingId === c.id ? '...' : 'Sync'}</span>
                          </button>
                          {canSuperEdit && (
                            <button
                              type="button"
                              onClick={() => openEdit(c)}
                              className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit2 className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleActive(c)}
                            className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                            title={c.status === 'Active' ? 'Disable Courier' : 'Enable Courier'}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          {!c.isDefault && (
                            <button
                              type="button"
                              onClick={() => handleSetDefault(c)}
                              className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                              title="Set Default"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCourier(c)}
                            className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-rose-500 cursor-pointer"
                            title="Delete Courier"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      {/* Mobile & Tablet Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
        {couriers.map((c) => {
          const hasCreds = Boolean(c.hasCredentials || c.apiKey || c.token || c.clientId);
          return (
            <div
              key={c.id}
              className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <CourierBrandIcon name={c.name} size="md" />
                  <div>
                    <h3 className="font-bold text-[var(--admin-text)] text-sm">
                      {c.name} {c.isDefault ? '· Default' : ''}
                    </h3>
                    <span className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                      {c.courierType || 'Third-Party'} · {hasCreds ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                </div>
                <span className={`font-semibold ${c.status === 'Active' ? 'text-emerald-500' : 'text-[var(--admin-text-muted)]'}`}>
                  {c.status}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-[var(--admin-text-muted)]">Base URL:</span>
                  <span className="text-[var(--admin-text)] truncate max-w-[180px]">{c.baseUrl || 'Not configured'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--admin-text-muted)]">API Key:</span>
                  <span className="text-[var(--admin-text)]">{c.apiKey ? maskSecret(c.apiKey) : 'Not configured'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--admin-text-muted)]">Charges:</span>
                  <span className="text-[var(--admin-text)]">In ৳{c.defaultInsideCharge ?? 80} / Out ৳{c.defaultOutsideCharge ?? 150}</span>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-1.5 pt-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => handleTestCourierConnection(c)}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold text-[var(--admin-text)] cursor-pointer"
                >
                  Sync API
                </button>
                {canSuperEdit && (
                  <button
                    type="button"
                    onClick={() => openEdit(c)}
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold text-[var(--admin-text)] cursor-pointer"
                  >
                    Edit
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setConfirmDeleteCourier(c)}
                  className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* View Courier Details Modal */}
      {viewingCourier && (
        <div
          onClick={() => setViewingCourier(null)}
          className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2 font-bold text-sm text-[var(--admin-text)]">
                <CourierBrandIcon name={viewingCourier.name} size="sm" />
                <span>{viewingCourier.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setViewingCourier(null)}
                className="p-1 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><span className="text-[var(--admin-text-muted)] block">Type</span><span className="font-semibold">{viewingCourier.courierType || 'Third-Party Courier'}</span></div>
              <div><span className="text-[var(--admin-text-muted)] block">Hotline</span><span className="font-mono">{viewingCourier.contact || '—'}</span></div>
              <div><span className="text-[var(--admin-text-muted)] block">Coverage</span><span>{viewingCourier.serviceCoverage || 'Nationwide'}</span></div>
              <div><span className="text-[var(--admin-text-muted)] block">COD Supported</span><span>{viewingCourier.codAvailable !== false ? 'Yes' : 'No'}</span></div>
              <div><span className="text-[var(--admin-text-muted)] block">Pickup Contact</span><span>{viewingCourier.pickupContact || '—'} ({viewingCourier.pickupPhone || '—'})</span></div>
              <div><span className="text-[var(--admin-text-muted)] block">API Key (Masked)</span><span className="font-mono">{viewingCourier.apiKey ? maskSecret(viewingCourier.apiKey) : 'Not set'}</span></div>
            </div>
            {viewingCourier.pickupAddress && (
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <span className="text-[var(--admin-text-muted)] block">Pickup Address</span>
                <span>{viewingCourier.pickupAddress}</span>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              {canSuperEdit && (
                <button
                  type="button"
                  onClick={() => {
                    const c = viewingCourier;
                    setViewingCourier(null);
                    openEdit(c);
                  }}
                  className="px-4 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white font-semibold cursor-pointer"
                >
                  Edit Configuration
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal for Adding/Editing Courier Configuration */}
      {isFormOpen && (
        <div
          onClick={() => setIsFormOpen(false)}
          className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4 text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Truck className="w-5 h-5 text-[var(--admin-text)]" />
                <span>
                  {editingId
                    ? (isBn ? 'কুরিয়ার ও API ক্রেডেনশিয়াল কনফিগারেশন' : 'Edit Courier & API Configuration')
                    : (isBn ? 'নতুন কুরিয়ার সার্ভিস যোগ করুন' : 'Add New Courier Service')}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1 rounded-lg bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-rose-500/40 text-rose-500 text-xs font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {!editingId && (
                <div>
                  <span className="block text-[11px] text-[var(--admin-text-muted)] mb-1.5">
                    {isBn ? 'অফিসিয়াল কুরিয়ার টেমপ্লেট:' : 'Quick Carrier Presets (or enter custom below):'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.values(COURIER_ADAPTERS).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setName(preset.name);
                          setBaseUrl(preset.defaultBaseUrl);
                          setCourierType(preset.courierType);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] cursor-pointer"
                      >
                        <CourierBrandIcon name={preset.name} size="sm" />
                        <span>{preset.name.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Courier Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Steadfast Courier"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Courier Type</label>
                  <select
                    value={courierType}
                    onChange={(e) => setCourierType(e.target.value as typeof courierType)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  >
                    <option value="Third-Party Courier">Third-Party Courier</option>
                    <option value="Express Hub">Express Hub</option>
                    <option value="Personal Delivery">Personal Delivery</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Helpline / Contact</label>
                  <input
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="09612XXXXXX"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Inside Dhaka (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={defaultInsideCharge}
                    onChange={(e) => setDefaultInsideCharge(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Outside Dhaka (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={defaultOutsideCharge}
                    onChange={(e) => setDefaultOutsideCharge(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Return Charge (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={returnCharge}
                    onChange={(e) => setReturnCharge(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'Active' | 'Inactive')}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Pickup Contact</label>
                  <input
                    value={pickupContact}
                    onChange={(e) => setPickupContact(e.target.value)}
                    placeholder="Warehouse Manager"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Pickup Phone</label>
                  <input
                    value={pickupPhone}
                    onChange={(e) => setPickupPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Coverage Summary</label>
                  <input
                    value={serviceCoverage}
                    onChange={(e) => setServiceCoverage(e.target.value)}
                    placeholder="Nationwide (64 Districts)"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Pickup Address</label>
                  <input
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    placeholder="House, Road, Area, Dhaka"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-medium">Service Areas (comma-separated)</label>
                  <input
                    value={serviceAreasText}
                    onChange={(e) => setServiceAreasText(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
                <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5" />
                  <span>{isBn ? 'API ক্রেডেনশিয়ালস (সুরক্ষিত)' : 'API Credentials & Webhook'}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Base URL</label>
                    <input
                      value={baseUrl}
                      onChange={(e) => setBaseUrl(e.target.value)}
                      placeholder="https://portal.steadfast.com.bd/api/v1"
                      className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Webhook Callback URL</label>
                    <input
                      value={webhookUrl}
                      onChange={(e) => setWebhookUrl(e.target.value)}
                      placeholder="/api/webhooks/courier/steadfast"
                      className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">API Key / Access Token</label>
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder={
                        editingId && editingHasCreds
                          ? 'Saved securely on server (enter new to replace)'
                          : 'Enter API Key'
                      }
                      className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">API Secret / Password / Token</label>
                    <input
                      type="password"
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                      placeholder={
                        editingId && editingHasCreds
                          ? 'Saved securely on server (enter new to replace)'
                          : 'Enter Secret Key'
                      }
                      className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Client ID / Username</label>
                    <input
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                      placeholder="Merchant Client ID / Username"
                      className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Store ID / Merchant Code</label>
                    <input
                      value={storeId}
                      onChange={(e) => setStoreId(e.target.value)}
                      placeholder="Store ID"
                      className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={codAvailable} onChange={(e) => setCodAvailable(e.target.checked)} />
                  <span>COD Supported</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
                  <span>Set as Default Courier</span>
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{editingId ? (isBn ? 'আপডেট সেভ করুন' : 'Save Changes') : (isBn ? 'কুরিয়ার যোগ করুন' : 'Add Courier')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {confirmDeleteCourier && (
        <div
          onClick={() => setConfirmDeleteCourier(null)}
          className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm p-5 rounded-2xl bg-[var(--admin-surface)] border border-rose-500/40 space-y-4 text-xs"
          >
            <h4 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'কুরিয়ার সার্ভিস মুছুন' : 'Remove Courier Service'}
            </h4>
            <p className="text-[var(--admin-text-muted)]">
              {isBn
                ? `আপনি কি নিশ্চিত যে "${confirmDeleteCourier.name}" মুছে ফেলতে চান?`
                : `Are you sure you want to remove "${confirmDeleteCourier.name}"?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteCourier(null)}
                className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] text-[var(--admin-text)] font-semibold cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteCourier(confirmDeleteCourier.id);
                  setConfirmDeleteCourier(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
              >
                {isBn ? 'মুছে ফেলুন' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

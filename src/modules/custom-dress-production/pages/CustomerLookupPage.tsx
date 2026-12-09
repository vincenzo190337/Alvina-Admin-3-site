import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, ContactRound, MapPin, Plus, Search, Star } from 'lucide-react';
import type {
  CrmCustomer,
  CustomDressCustomerAddress,
  CustomDressOrder,
  CustomDressStateBundle,
} from '../../../types';
import type { CustomDressPageId } from '../../../app/customDressNavigation';
import { customDressApi, type CustomerLookupResponse } from '../../../services/api/customDressApi';
import { permissionService } from '../../../services/permissions/permissionsService';
import { formatBdt, getStatusBadgeClass } from '../utils/cdpHelpers';

interface CustomerLookupPageProps {
  state: CustomDressStateBundle;
  focusOrderId?: string;
  userRole: string;
  staffGrantedPermissions?: string[];
  onStateUpdated: (next: CustomDressStateBundle) => void;
  onNavigateTab: (tab: CustomDressPageId, focusOrderId?: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const CustomerLookupPage: React.FC<CustomerLookupPageProps> = ({
  state,
  focusOrderId,
  userRole,
  staffGrantedPermissions,
  onStateUpdated,
  onNavigateTab,
  onNotify,
}) => {
  const canManageAddress = permissionService.hasPermission(userRole, 'cdp.customer.address.manage', staffGrantedPermissions);
  const focusedOrder = focusOrderId ? state.orders.find((o) => o.id === focusOrderId) : undefined;

  const [phoneQuery, setPhoneQuery] = useState(focusedOrder?.customerPhone || '');
  const [lookupResult, setLookupResult] = useState<CustomerLookupResponse | null>(null);
  const [searching, setSearching] = useState(false);

  // Manual Address Form
  const [recipientName, setRecipientName] = useState(focusedOrder?.customerName || '');
  const [recipientPhone, setRecipientPhone] = useState(focusedOrder?.customerPhone || '');
  const [label, setLabel] = useState('Home Delivery');
  const [fullAddress, setFullAddress] = useState(focusedOrder?.deliveryAddress || '');
  const [city, setCity] = useState(focusedOrder?.deliveryCity || 'Dhaka');
  const [area, setArea] = useState(focusedOrder?.deliveryArea || '');
  const [deliveryZone, setDeliveryZone] = useState<'dhaka' | 'sub_dhaka' | 'outside'>(focusedOrder?.deliveryZone || 'dhaka');
  const [isDefault, setIsDefault] = useState(true);
  const [selectedOrderId, setSelectedOrderId] = useState(focusedOrder?.id || '');
  const [saving, setSaving] = useState(false);

  const runLookup = async (phoneToLookup: string) => {
    if (!phoneToLookup.trim()) return;
    setSearching(true);
    try {
      const res = await customDressApi.lookupCustomer(phoneToLookup.trim());
      setLookupResult(res);
      if (res.crmMatches.length > 0 && !recipientName) {
        setRecipientName(res.crmMatches[0].name);
      }
      if (!recipientPhone) setRecipientPhone(res.normalizedPhone || phoneToLookup);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Phone lookup failed.');
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (focusedOrder?.customerPhone) {
      setPhoneQuery(focusedOrder.customerPhone);
      setRecipientName(focusedOrder.customerName);
      setRecipientPhone(focusedOrder.customerPhone);
      setSelectedOrderId(focusedOrder.id);
      if (focusedOrder.deliveryAddress) setFullAddress(focusedOrder.deliveryAddress);
      void runLookup(focusedOrder.customerPhone);
    }
  }, [focusOrderId]);

  const handleSaveManualAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim() || !recipientPhone.trim() || !fullAddress.trim()) {
      onNotify?.('error', 'Customer Name, Phone, and Full Manual Address are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await customDressApi.saveCustomerAddress({
        customerPhone: recipientPhone.trim(),
        recipientName: recipientName.trim(),
        recipientPhone: recipientPhone.trim(),
        label,
        fullAddress: fullAddress.trim(),
        city: city.trim(),
        area: area.trim(),
        deliveryZone,
        isDefault,
        source: 'Manual Staff Entry',
        linkToOrderId: selectedOrderId || undefined,
        updateCrmPrimaryAddress: true,
      });
      onStateUpdated(res.state);
      await runLookup(recipientPhone.trim());
      onNotify?.(
        'success',
        selectedOrderId
          ? 'Manual delivery address saved & confirmed on order.'
          : 'Saved manual customer address for future reuse.'
      );
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to save customer address.');
    } finally {
      setSaving(false);
    }
  };

  const handleReuseSavedAddress = async (addr: CustomDressCustomerAddress) => {
    if (!selectedOrderId) {
      setRecipientName(addr.recipientName);
      setRecipientPhone(addr.recipientPhone);
      setFullAddress(addr.fullAddress);
      setCity(addr.city || '');
      setArea(addr.area || '');
      setDeliveryZone(addr.deliveryZone);
      onNotify?.('info', 'Loaded saved address into form. Select an order to confirm it.');
      return;
    }
    try {
      const res = await customDressApi.saveCustomerAddress({
        id: addr.id,
        customerPhone: addr.customerPhone,
        recipientName: addr.recipientName,
        recipientPhone: addr.recipientPhone,
        label: addr.label,
        fullAddress: addr.fullAddress,
        city: addr.city,
        area: addr.area,
        deliveryZone: addr.deliveryZone,
        isDefault: true,
        source: 'Phone Lookup Reuse',
        linkToOrderId: selectedOrderId,
      });
      onStateUpdated(res.state);
      await runLookup(addr.customerPhone);
      onNotify?.('success', 'Reused saved CRM address and confirmed delivery on selected order.');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Could not apply saved address.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <ContactRound className="w-5 h-5 text-pink-600" />
              <span>Customer Lookup & Manual Address Confirmation</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)]">
              Enter customer phone (01XXXXXXXXX or +8801...) to find saved CRM profiles, reusable delivery addresses, and prior designs. Addresses are never invented automatically.
            </p>
          </div>
          {selectedOrderId && (
            <button
              type="button"
              onClick={() => onNavigateTab('cdp_automatic_billing', selectedOrderId)}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
            >
              Proceed to Automatic Billing →
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runLookup(phoneQuery);
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={phoneQuery}
              onChange={(e) => setPhoneQuery(e.target.value)}
              placeholder="Search phone number e.g. 01712345678 or +8801712345678..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)]"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-semibold cursor-pointer"
          >
            {searching ? 'Looking up...' : 'Lookup Phone'}
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: CRM Matches + Saved Addresses + Order History */}
        <div className="lg:col-span-7 space-y-4">
          {lookupResult && (
            <>
              {lookupResult.crmMatches.length > 1 && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>Multiple CRM customer records share phone {lookupResult.normalizedPhone}. Please review before selecting—different customers are never auto-merged.</span>
                </div>
              )}

              <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">Saved Customer Profiles ({lookupResult.crmMatches.length})</h3>
                  <span className="text-xs font-mono text-[var(--admin-text-muted)]">{lookupResult.normalizedPhone}</span>
                </div>
                {lookupResult.crmMatches.length === 0 ? (
                  <p className="text-xs text-[var(--admin-text-muted)]">No existing CRM customer matched this phone. Use the manual entry form on the right to save a new profile & address.</p>
                ) : (
                  <div className="space-y-2">
                    {lookupResult.crmMatches.map((c: CrmCustomer) => (
                      <div key={c.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm">{c.name} <span className="font-mono text-xs text-[var(--admin-text-muted)]">({c.phone})</span></div>
                          <div className="text-[var(--admin-text-muted)] mt-0.5">{c.address || 'No primary address yet'}</div>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="font-semibold">{c.totalOrders} ERP Orders</div>
                          <div className="text-[var(--admin-text-muted)]">{formatBdt(c.totalSpent)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-pink-600" />
                  <span>Reusable Saved Delivery Addresses ({lookupResult.savedAddresses.length})</span>
                </h3>
                {lookupResult.savedAddresses.length === 0 ? (
                  <p className="text-xs text-[var(--admin-text-muted)]">No saved delivery addresses yet for this phone number.</p>
                ) : (
                  <div className="space-y-2">
                    {lookupResult.savedAddresses.map((addr) => (
                      <div key={addr.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 font-bold">
                            <span>{addr.label}</span>
                            {addr.isDefault && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px]">
                                <Star className="w-2.5 h-2.5" /> Default
                              </span>
                            )}
                            <span className="text-[10px] font-normal text-[var(--admin-text-muted)]">{addr.source}</span>
                          </div>
                          <div>{addr.recipientName} · <span className="font-mono">{addr.recipientPhone}</span></div>
                          <div className="text-[var(--admin-text-muted)]">{addr.fullAddress} {addr.city ? `(${addr.city})` : ''}</div>
                        </div>
                        {canManageAddress && (
                          <button
                            type="button"
                            onClick={() => handleReuseSavedAddress(addr)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-pink-600 text-white font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{selectedOrderId ? 'Use on Selected Order' : 'Load to Form'}</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-bold">Previous Custom Dress Orders ({lookupResult.orderHistory.length})</h3>
                {lookupResult.orderHistory.length === 0 ? (
                  <p className="text-xs text-[var(--admin-text-muted)]">No previous Custom Dress orders found for this number.</p>
                ) : (
                  <div className="space-y-2">
                    {lookupResult.orderHistory.map((ord) => (
                      <div key={ord.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-bold">{ord.orderCode}</span> · {ord.orderDate} · {ord.items.map((i) => `${i.designCode} (${i.quantity})`).join(', ')}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold tabular-nums">{formatBdt(ord.grandTotal)}</span>
                          <span className={`px-2 py-0.5 rounded-md font-semibold ${getStatusBadgeClass(ord.status)}`}>{ord.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Right: Manual Address Entry & Order Confirmation */}
        <div className="lg:col-span-5">
          <form onSubmit={handleSaveManualAddress} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3 text-xs">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-pink-600" />
              <span>Enter / Confirm Manual Full Address</span>
            </h3>

            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Confirm Delivery For Order (Optional)</label>
              <select
                value={selectedOrderId}
                onChange={(e) => {
                  const ord = state.orders.find((o) => o.id === e.target.value);
                  setSelectedOrderId(e.target.value);
                  if (ord) {
                    setRecipientName(ord.customerName);
                    setRecipientPhone(ord.customerPhone);
                    if (ord.deliveryAddress) setFullAddress(ord.deliveryAddress);
                  }
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="">Save Address to CRM Only</option>
                {state.orders
                  .filter((o) => o.status !== 'Cancelled')
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.orderCode} — {o.customerName} ({o.customerPhone}) {o.addressConfirmed ? '✓ Confirmed' : '• Needs Address'}
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Recipient Name *</label>
                <input required value={recipientName} onChange={(e) => setRecipientName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Phone *</label>
                <input required value={recipientPhone} onChange={(e) => setRecipientPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Address Label</label>
                <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Home / Office / Gift" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Delivery Zone</label>
                <select value={deliveryZone} onChange={(e) => setDeliveryZone(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="dhaka">Inside Dhaka</option>
                  <option value="sub_dhaka">Sub Dhaka</option>
                  <option value="outside">Outside Dhaka</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Full Manual Delivery Address *</label>
              <textarea
                required
                rows={3}
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="House No, Flat/Floor, Road, Block/Sector, Thana, District..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">City / District</label>
                <input value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Area / Thana</label>
                <input value={area} onChange={(e) => setArea(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
              <span>Set as default reusable delivery address</span>
            </label>

            {canManageAddress && (
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-pink-600 text-white font-semibold cursor-pointer"
              >
                {saving ? 'Saving Address...' : selectedOrderId ? 'Save & Confirm Order Address' : 'Save Customer Address'}
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

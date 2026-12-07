import React, { useState } from 'react';
import {
  RotateCcw,
  AlertCircle,
  AlertTriangle,
  Plus,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import {
  CourierReturnRecord,
  DeliveryExceptionRecord,
  DeliveryExceptionType,
  FailedDeliveryCase,
  Language,
  Order,
  ShipmentRecord,
  StaffMember,
} from '../../types';
import { courierService } from '../../integrations/couriers/courierService';

interface CourierReturnsViewProps {
  returns: CourierReturnRecord[];
  failedDeliveries: FailedDeliveryCase[];
  exceptions: DeliveryExceptionRecord[];
  shipments: ShipmentRecord[];
  orders: Order[];
  staff?: StaffMember[];
  actorName: string;
  initialTab?: string;
  onRefreshData: () => void;
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info', message: string) => void;
  lang?: Language;
}

type ReturnsTab = 'returns' | 'failed' | 'exceptions';

const EXCEPTION_TYPES: DeliveryExceptionType[] = [
  'Delayed Parcel',
  'Incorrect Address',
  'Customer Unavailable',
  'Customer Refused',
  'Courier Pickup Failure',
  'Delivery Attempt Failure',
  'Parcel Lost',
  'Parcel Damaged',
  'Unusual Tracking Status',
  'Return Delay',
  'API Error',
  'COD Mismatch',
];

export const CourierReturnsView: React.FC<CourierReturnsViewProps> = ({
  returns,
  failedDeliveries,
  exceptions,
  shipments,
  orders,
  staff = [],
  actorName,
  initialTab,
  onRefreshData,
  onNavigate,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<ReturnsTab>(() => {
    if (initialTab === 'failed') return 'failed';
    if (initialTab === 'exceptions') return 'exceptions';
    return 'returns';
  });

  // New Return Form
  const [showReturnForm, setShowReturnForm] = useState(false);
  const [retShipmentId, setRetShipmentId] = useState('');
  const [retReason, setRetReason] = useState('Customer requested return / exchange');
  const [retConsignment, setRetConsignment] = useState('');
  const [retStaff, setRetStaff] = useState(staff[0]?.name || actorName || 'Warehouse Staff');

  // New Exception Form
  const [showExceptionForm, setShowExceptionForm] = useState(false);
  const [excOrderNumber, setExcOrderNumber] = useState('');
  const [excCourier, setExcCourier] = useState('Steadfast Courier');
  const [excType, setExcType] = useState<DeliveryExceptionType>('Delayed Parcel');
  const [excDesc, setExcDesc] = useState('');
  const [excStaff, setExcStaff] = useState(staff[0]?.name || actorName || 'Delivery Manager');

  const handleCreateReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    const shp = shipments.find((s) => s.id === retShipmentId);
    if (!shp) {
      onNotify?.('error', 'Select a valid shipment to initiate return.');
      return;
    }
    const res = await courierService.createCourierReturn({
      orderId: shp.orderId,
      orderNumber: shp.orderNumber,
      shipmentId: shp.id,
      courierName: shp.courierName,
      originalConsignmentId: shp.consignmentId,
      returnConsignmentId: retConsignment.trim() || undefined,
      customerName: shp.customerName,
      customerPhone: shp.customerPhone,
      returnReason: retReason,
      assignedReceivingStaff: retStaff,
      linkedExchangeId: shp.linkedExchangeId,
      actor: actorName,
    });
    if (!res.success || !res.courierReturn) {
      onNotify?.('error', res.message || 'Failed to create return shipment.');
      return;
    }
    setShowReturnForm(false);
    setRetShipmentId('');
    setRetConsignment('');
    onRefreshData();
    onNotify?.('success', `Return ${res.courierReturn.returnCode} created (Separate Return CN: ${res.courierReturn.returnConsignmentId}).`);
  };

  const handleCreateException = async (e: React.FormEvent) => {
    e.preventDefault();
    const ord = orders.find(
      (o) => String(o.id) === excOrderNumber.replace('#', '') || o.orderNumber === excOrderNumber
    );
    const res = await courierService.createDeliveryException({
      orderId: ord?.id || 0,
      orderNumber: excOrderNumber.trim() || 'UNLINKED',
      courierName: excCourier,
      exceptionType: excType,
      description: excDesc.trim() || `${excType} reported`,
      assignedStaff: excStaff,
    });
    if (!res.success) {
      onNotify?.('error', res.message || 'Failed to log delivery exception.');
      return;
    }
    setShowExceptionForm(false);
    setExcOrderNumber('');
    setExcDesc('');
    onRefreshData();
    onNotify?.('info', 'Delivery exception logged and alerted.');
  };

  return (
    <div className="space-y-5">
      {/* Header & Tabs */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-[var(--admin-text)]" />
              <span>{isBn ? 'রিটার্ন, ব্যর্থ ডেলিভারি ও ব্যতিক্রম ম্যানেজমেন্ট' : 'Returns, Failed Deliveries & Exception Handling'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              {isBn
                ? 'কুরিয়ার রিটার্ন ট্র্যাকিং, ব্যর্থ ডেলিভারি ফলো-আপ (স্বয়ংক্রিয় বাতিল ছাড়া) ও ডেলিভারি ব্যতিক্রম সমাধান'
                : 'Track return consignments, follow up failed delivery attempts safely, and resolve exceptions'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('exchange_requests')}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] cursor-pointer"
            >
              {isBn ? 'টু-ওয়ে এক্সচেঞ্জ কনসোল' : 'Open Exchange Console'}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('returns');
                setShowReturnForm((v) => !v);
              }}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] text-white keep-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'রিটার্ন শিপমেন্ট তৈরি' : 'Initiate Return'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--admin-border)] text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('returns')}
            className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer ${
              activeTab === 'returns'
                ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
            }`}
          >
            Return Shipments ({returns.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('failed')}
            className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer ${
              activeTab === 'failed'
                ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
            }`}
          >
            Failed Deliveries ({failedDeliveries.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('exceptions')}
            className={`px-3 py-1.5 rounded-xl font-semibold border cursor-pointer ${
              activeTab === 'exceptions'
                ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
            }`}
          >
            Delivery Exceptions ({exceptions.length})
          </button>
        </div>
      </div>

      {/* TAB 1: RETURN SHIPMENTS */}
      {activeTab === 'returns' && (
        <div className="space-y-4 text-xs">
          {showReturnForm && (
            <form
              onSubmit={handleCreateReturn}
              className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
            >
              <select
                required
                value={retShipmentId}
                onChange={(e) => setRetShipmentId(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="">-- Select Original Shipment --</option>
                {shipments.map((s) => (
                  <option key={s.id} value={s.id}>
                    #{s.orderNumber} · {s.consignmentId} ({s.courierName})
                  </option>
                ))}
              </select>
              <input
                value={retConsignment}
                onChange={(e) => setRetConsignment(e.target.value)}
                placeholder="Return CN (auto-generated if blank)"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
              <input
                required
                value={retReason}
                onChange={(e) => setRetReason(e.target.value)}
                placeholder="Return Reason"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
              <div className="flex gap-2">
                <input
                  value={retStaff}
                  onChange={(e) => setRetStaff(e.target.value)}
                  placeholder="Receiving Staff"
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          )}

          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[11px]">
                  <tr>
                    <th className="p-3">Return ID / Order</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Courier & Consignments (Separated)</th>
                    <th className="p-3">Reason</th>
                    <th className="p-3">Receiving Staff</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Update Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {returns.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-[var(--admin-text-muted)]">
                        No return shipments recorded.
                      </td>
                    </tr>
                  ) : (
                    returns.map((r) => (
                      <tr key={r.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="p-3 font-mono">
                          <div className="font-bold text-[var(--admin-text)]">{r.returnCode}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">
                            Order #{r.orderNumber} · {r.returnDate}
                          </div>
                          {r.linkedExchangeId && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-amber-500 font-semibold mt-0.5">
                              <Lock className="w-3 h-3" /> Exchange Linked
                            </span>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-[var(--admin-text)]">{r.customerName}</div>
                          <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">{r.customerPhone}</div>
                        </td>
                        <td className="p-3 font-mono text-[11px]">
                          <div className="font-sans font-semibold text-[var(--admin-text)]">{r.courierName}</div>
                          <div className="text-[var(--admin-text-muted)]">Orig CN: {r.originalConsignmentId}</div>
                          <div className="text-[var(--admin-text)]">Ret CN: {r.returnConsignmentId}</div>
                        </td>
                        <td className="p-3 max-w-[200px] text-[var(--admin-text-muted)]">{r.returnReason}</td>
                        <td className="p-3">
                          <div className="text-[var(--admin-text)]">{r.assignedReceivingStaff || 'Unassigned'}</div>
                          {r.receivedBy && (
                            <div className="text-[10px] text-emerald-500">Received by {r.receivedBy}</div>
                          )}
                        </td>
                        <td className="p-3 font-semibold text-[var(--admin-text)]">{r.returnStatus}</td>
                        <td className="p-3 text-right">
                          <select
                            value={r.returnStatus}
                            onChange={async (e) => {
                              const nextSt = e.target.value as CourierReturnRecord['returnStatus'];
                              const res = await courierService.updateReturnStatus(
                                r.id,
                                nextSt,
                                actorName,
                                `Updated from Returns Manager`
                              );
                              if (!res.success) {
                                onNotify?.('error', res.message || 'Failed to update return status.');
                                return;
                              }
                              onRefreshData();
                              onNotify?.('success', `Return ${r.returnCode} updated to ${nextSt}`);
                            }}
                            className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px]"
                          >
                            <option value="Initiated">Initiated</option>
                            <option value="In Transit">In Transit</option>
                            <option value="Arrived Hub">Arrived Hub</option>
                            <option value="Pending Receipt">Pending Receipt</option>
                            <option value="Received at Warehouse">Received at Warehouse</option>
                            <option value="Inspected">Inspected</option>
                            <option value="Closed">Closed</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FAILED DELIVERY MANAGEMENT */}
      {activeTab === 'failed' && (
        <div className="space-y-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center gap-2 text-[var(--admin-text-muted)]">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              Failed delivery attempts never auto-cancel orders. Contact the customer, schedule a reattempt, reassign courier, or initiate a return manually.
            </span>
          </div>

          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[11px]">
                  <tr>
                    <th className="p-3">Order & Attempt</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Courier & Reason</th>
                    <th className="p-3">Contact Status</th>
                    <th className="p-3">Next Action</th>
                    <th className="p-3 text-right">Follow-Up</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {failedDeliveries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-[var(--admin-text-muted)]">
                        No failed delivery cases pending follow-up.
                      </td>
                    </tr>
                  ) : (
                    failedDeliveries.map((f) => (
                      <tr key={f.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="p-3 font-mono">
                          <div className="font-bold text-[var(--admin-text)]">#{f.orderNumber}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">
                            Attempts: {f.attemptCount} · {f.lastAttemptDate}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-[var(--admin-text)]">{f.customerName}</div>
                          <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">{f.customerPhone}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-[var(--admin-text)]">{f.courierName}</div>
                          <div className="text-[11px] text-rose-500">{f.failedReason}</div>
                        </td>
                        <td className="p-3">
                          <select
                            value={f.customerContactStatus}
                            onChange={async (e) => {
                              const res = await courierService.updateFailedDeliveryCase(f.id, {
                                customerContactStatus: e.target.value as FailedDeliveryCase['customerContactStatus'],
                              });
                              if (!res.success) {
                                onNotify?.('error', res.message || 'Failed to update contact status.');
                                return;
                              }
                              onRefreshData();
                            }}
                            className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px]"
                          >
                            <option value="Not Contacted">Not Contacted</option>
                            <option value="Contacted - Rescheduled">Contacted - Rescheduled</option>
                            <option value="No Answer">No Answer</option>
                            <option value="Confirmed Return">Confirmed Return</option>
                            <option value="Resolved">Resolved</option>
                          </select>
                        </td>
                        <td className="p-3">
                          <select
                            value={f.nextAction}
                            onChange={async (e) => {
                              const res = await courierService.updateFailedDeliveryCase(f.id, {
                                nextAction: e.target.value as FailedDeliveryCase['nextAction'],
                              });
                              if (!res.success) {
                                onNotify?.('error', res.message || 'Failed to update next action.');
                                return;
                              }
                              onRefreshData();
                            }}
                            className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px]"
                          >
                            <option value="Contact Customer">Contact Customer</option>
                            <option value="Retry Delivery">Retry Delivery</option>
                            <option value="Reschedule Delivery">Reschedule Delivery</option>
                            <option value="Change Courier">Change Courier</option>
                            <option value="Initiate Return">Initiate Return</option>
                            <option value="Manual Follow-up">Manual Follow-up</option>
                          </select>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              const retRes = await courierService.createCourierReturn({
                                orderId: f.orderId,
                                orderNumber: f.orderNumber,
                                shipmentId: f.shipmentId,
                                courierName: f.courierName,
                                originalConsignmentId: f.shipmentId || `CN-${f.orderNumber}`,
                                customerName: f.customerName,
                                customerPhone: f.customerPhone,
                                returnReason: f.failedReason,
                                actor: actorName,
                              });
                              if (!retRes.success) {
                                onNotify?.('error', retRes.message || 'Failed to initiate return.');
                                return;
                              }
                              await courierService.updateFailedDeliveryCase(f.id, {
                                customerContactStatus: 'Confirmed Return',
                                nextAction: 'Initiate Return',
                              });
                              onRefreshData();
                              setActiveTab('returns');
                              onNotify?.('info', `Return initiated for Order #${f.orderNumber}`);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold text-[var(--admin-text)] cursor-pointer"
                          >
                            Convert to Return
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DELIVERY EXCEPTIONS */}
      {activeTab === 'exceptions' && (
        <div className="space-y-4 text-xs">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowExceptionForm((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Log Delivery Exception</span>
            </button>
          </div>

          {showExceptionForm && (
            <form
              onSubmit={handleCreateException}
              className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
            >
              <input
                required
                value={excOrderNumber}
                onChange={(e) => setExcOrderNumber(e.target.value)}
                placeholder="Order #"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
              <input
                required
                value={excCourier}
                onChange={(e) => setExcCourier(e.target.value)}
                placeholder="Courier Name"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
              <select
                value={excType}
                onChange={(e) => setExcType(e.target.value as DeliveryExceptionType)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                {EXCEPTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                required
                value={excDesc}
                onChange={(e) => setExcDesc(e.target.value)}
                placeholder="Exception Description"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
              <div className="flex gap-2">
                <input
                  value={excStaff}
                  onChange={(e) => setExcStaff(e.target.value)}
                  placeholder="Assigned Staff"
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-semibold cursor-pointer"
                >
                  Log
                </button>
              </div>
            </form>
          )}

          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[11px]">
                  <tr>
                    <th className="p-3">Exception ID & Date</th>
                    <th className="p-3">Order & Courier</th>
                    <th className="p-3">Type & Description</th>
                    <th className="p-3">Assigned Staff</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Resolution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {exceptions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-[var(--admin-text-muted)]">
                        No delivery exceptions logged.
                      </td>
                    </tr>
                  ) : (
                    exceptions.map((ex) => (
                      <tr key={ex.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="p-3 font-mono">
                          <div className="font-bold text-[var(--admin-text)]">{ex.exceptionCode}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">{ex.createdDate}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-mono font-bold text-[var(--admin-text)]">#{ex.orderNumber}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">{ex.courierName}</div>
                        </td>
                        <td className="p-3 max-w-xs">
                          <div className="font-semibold text-amber-500">{ex.exceptionType}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">{ex.description}</div>
                        </td>
                        <td className="p-3 text-[var(--admin-text)]">{ex.assignedStaff}</td>
                        <td className="p-3 font-semibold text-[var(--admin-text)]">{ex.resolutionStatus}</td>
                        <td className="p-3 text-right">
                          {ex.resolutionStatus !== 'Resolved' ? (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await courierService.updateDeliveryException(
                                  ex.id,
                                  'Resolved',
                                  actorName,
                                  `Resolved by ${actorName}`
                                );
                                if (!res.success) {
                                  onNotify?.('error', res.message || 'Failed to resolve exception.');
                                  return;
                                }
                                onRefreshData();
                                onNotify?.('success', `Exception ${ex.exceptionCode} resolved.`);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#0F2342] text-white keep-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Mark Resolved</span>
                            </button>
                          ) : (
                            <span className="text-emerald-500 font-semibold">Resolved</span>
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
      )}
    </div>
  );
};

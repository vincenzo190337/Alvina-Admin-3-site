import React, { useMemo, useState } from 'react';
import {
  CrmCustomer,
  GuestCartSession,
  Language,
  MarketingAudience,
  MarketingAutomation,
  MarketingAutomationStep,
  Order,
  PromoCode,
  RegisteredWebCustomer,
} from '../../../../types';
import {
  AlertTriangle,
  Copy,
  Edit3,
  Pause,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Workflow,
  X,
} from 'lucide-react';

const AUTOMATION_TEMPLATES: {
  key: string;
  name: string;
  trigger: MarketingAutomation['triggerType'];
  channel: MarketingAutomation['channel'];
  actionSummary: string;
}[] = [
  { key: 'welcome_series', name: 'Welcome Series', trigger: 'Customer Signed Up', channel: 'Email', actionSummary: 'Send Welcome Email + Offer Code' },
  { key: 'first_order_followup', name: 'First-Order Follow-up', trigger: 'First Order Placed', channel: 'WhatsApp', actionSummary: 'Send Order Confirmation & Care Tips' },
  { key: 'abandoned_cart', name: 'Abandoned Cart Recovery', trigger: 'Cart Abandoned', channel: 'WhatsApp', actionSummary: 'Send Cart Reminder After 2 Hours' },
  { key: 'abandoned_checkout', name: 'Abandoned Checkout Reminder', trigger: 'Checkout Abandoned', channel: 'SMS', actionSummary: 'Send Checkout Link + Free Shipping Note' },
  { key: 'post_purchase_thanks', name: 'Post-Purchase Thank You', trigger: 'Order Delivered', channel: 'Email', actionSummary: 'Send Thank You & Styling Guide' },
  { key: 'review_request', name: 'Review Request Automation', trigger: 'Order Delivered', channel: 'Notification', actionSummary: 'Ask for Product Review After 3 Days' },
  { key: 'repeat_offer', name: 'Repeat Customer Offer', trigger: 'Order Delivered', channel: 'Email', actionSummary: 'Assign Repeat Buyer Discount Code' },
  { key: 'winback_inactive', name: 'Win-Back Inactive Customer', trigger: 'Customer Inactive', channel: 'Multi-Channel', actionSummary: 'Send 60-Day Win-Back Promo' },
  { key: 'vip_milestone', name: 'VIP Milestone Reward', trigger: 'Joined VIP Tier', channel: 'Email', actionSummary: 'Grant VIP Tier Perk & Exclusive Access' },
  { key: 'birthday_offer', name: 'Birthday Offer', trigger: 'Birthday Reached', channel: 'Email', actionSummary: 'Send Birthday Gift Voucher' },
  { key: 'anniversary_offer', name: 'Anniversary Offer', trigger: 'Anniversary Reached', channel: 'Email', actionSummary: 'Send Anniversary Special Offer' },
  { key: 'back_in_stock', name: 'Back-in-Stock Alert', trigger: 'Product Back in Stock', channel: 'Notification', actionSummary: 'Notify Waitlist Shoppers Instantly' },
  { key: 'low_stock_alert', name: 'Low-Stock Urgent Alert', trigger: 'Cart Abandoned', channel: 'Email', actionSummary: 'Notify Cart Holders of Low Stock' },
  { key: 'flash_sale_countdown', name: 'Flash Sale Countdown Alert', trigger: 'Customer Signed Up', channel: 'Multi-Channel', actionSummary: 'Notify Audience Before Sale Ends' },
  { key: 'newsletter_onboarding', name: 'Newsletter Onboarding', trigger: 'Customer Signed Up', channel: 'Email', actionSummary: 'Send Brand Lookbook & Collection Intro' },
  { key: 'referral_reward', name: 'Referral Reward Notification', trigger: 'First Order Placed', channel: 'Notification', actionSummary: 'Notify Referrer When Reward Unlocks' },
];

const TRIGGERS: MarketingAutomation['triggerType'][] = [
  'Customer Signed Up',
  'First Order Placed',
  'Order Delivered',
  'Cart Abandoned',
  'Checkout Abandoned',
  'Customer Inactive',
  'Birthday Reached',
  'Anniversary Reached',
  'Joined VIP Tier',
  'Product Back in Stock',
];

const ACTION_TYPES = [
  'Send Email',
  'Send SMS',
  'Send WhatsApp Message',
  'Send Website Notification',
  'Assign Promo Code',
  'Add Customer Tag',
  'Add to Audience / Segment',
  'Remove from Audience / Segment',
  'Notify Admin Staff',
  'Trigger Webhook / Campaign Action',
];

interface MarketingAutomationsViewProps {
  automations: MarketingAutomation[];
  onSaveAutomations: (next: MarketingAutomation[]) => void;
  audiences: MarketingAudience[];
  coupons: PromoCode[];
  customers: CrmCustomer[];
  registeredCustomers: RegisteredWebCustomer[];
  orders: Order[];
  guestCartSessions: GuestCartSession[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  lang: Language;
}

export const MarketingAutomationsView: React.FC<MarketingAutomationsViewProps> = ({
  automations,
  onSaveAutomations,
  audiences,
  coupons,
  customers,
  registeredCustomers,
  orders,
  guestCartSessions,
  onNotify,
  lang,
}) => {
  const isBn = lang === 'bn';
  const [statusTab, setStatusTab] = useState<'All' | 'Active' | 'Draft' | 'Paused' | 'Failed'>('All');
  const [showTemplates, setShowTemplates] = useState(false);
  const [editing, setEditing] = useState<MarketingAutomation | null>(null);
  const [testPreview, setTestPreview] = useState<{ wf: MarketingAutomation; eligibleCount: number; sampleNames: string[] } | null>(null);

  const filtered = useMemo(() => {
    if (statusTab === 'All') return automations;
    return automations.filter((a) => a.status === statusTab);
  }, [automations, statusTab]);

  const computeEligiblePreview = (wf: MarketingAutomation) => {
    const validOrders = orders.filter((o) => !o.deletedAt && o.status !== 'Cancelled');
    let matches: string[] = [];
    if (wf.triggerType === 'Cart Abandoned' || wf.triggerType === 'Checkout Abandoned') {
      matches = guestCartSessions
        .filter((s) => s.activityType !== 'Converted' && s.activityType !== 'Cleared')
        .map((s) => s.customerName || s.customerPhone || s.customerEmail || s.sessionId);
    } else if (wf.triggerType === 'Customer Signed Up') {
      matches = registeredCustomers.map((r) => r.name || r.phone);
    } else if (wf.triggerType === 'Order Delivered') {
      matches = validOrders.filter((o) => o.status === 'Delivered').map((o) => o.customer);
    } else if (wf.triggerType === 'First Order Placed') {
      matches = validOrders.map((o) => o.customer);
    } else {
      matches = customers.map((c) => c.name);
    }
    return {
      eligibleCount: matches.length,
      sampleNames: Array.from(new Set(matches)).slice(0, 6),
    };
  };

  const openFromTemplate = (tpl?: typeof AUTOMATION_TEMPLATES[number]) => {
    const now = new Date().toISOString();
    const base: MarketingAutomation = {
      id: `auto-${Date.now()}`,
      name: tpl ? tpl.name : 'New Automation Workflow',
      templateKey: tpl?.key,
      description: tpl ? `Automated workflow triggered by ${tpl.trigger}` : '',
      triggerType: tpl?.trigger || 'Customer Signed Up',
      channel: tpl?.channel || 'Email',
      audienceId: audiences[0]?.id,
      promoCode: '',
      steps: [
        {
          id: `st-1`,
          stepType: 'Trigger',
          title: tpl?.trigger || 'Customer Signed Up',
          configSummary: `Starts when ${tpl?.trigger || 'Customer Signed Up'} occurs`,
        },
        {
          id: `st-2`,
          stepType: 'Wait',
          title: 'Wait Delay',
          configSummary: 'Wait 2 hours before evaluating condition',
          waitHours: 2,
        },
        {
          id: `st-3`,
          stepType: 'Condition',
          title: 'Check Order / Consent',
          configSummary: 'Continue only if customer did not convert during wait window',
          conditionRule: 'No order placed in wait window',
        },
        {
          id: `st-4`,
          stepType: 'Action',
          title: tpl?.actionSummary || 'Send Email',
          configSummary: tpl?.actionSummary || 'Send automated message with offer',
          actionType: ACTION_TYPES[0],
        },
        {
          id: `st-5`,
          stepType: 'End',
          title: 'End Workflow',
          configSummary: 'Exit workflow & record completion',
        },
      ],
      status: 'Draft',
      enteredCount: 0,
      completedCount: 0,
      inProgressCount: 0,
      failedCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    setEditing(base);
    setShowTemplates(false);
  };

  const saveWorkflow = (wf: MarketingAutomation, nextStatus?: MarketingAutomation['status']) => {
    const updated: MarketingAutomation = {
      ...wf,
      status: nextStatus || wf.status,
      updatedAt: new Date().toISOString(),
    };
    const exists = automations.some((a) => a.id === updated.id);
    const next = exists ? automations.map((a) => (a.id === updated.id ? updated : a)) : [updated, ...automations];
    onSaveAutomations(next);
    setEditing(null);
    onNotify?.('success', `Automation "${updated.name}" saved as ${updated.status}.`);
  };

  const toggleStatus = (wf: MarketingAutomation, status: MarketingAutomation['status']) => {
    onSaveAutomations(
      automations.map((a) => (a.id === wf.id ? { ...a, status, updatedAt: new Date().toISOString() } : a))
    );
    onNotify?.('info', `"${wf.name}" is now ${status}.`);
  };

  const addStep = (stepType: MarketingAutomationStep['stepType']) => {
    if (!editing) return;
    const newStep: MarketingAutomationStep = {
      id: `st-${Date.now()}`,
      stepType,
      title: `${stepType} Step`,
      configSummary:
        stepType === 'Wait'
          ? 'Wait 24 hours'
          : stepType === 'Condition'
          ? 'Customer spent >= ৳2000'
          : stepType === 'Branch'
          ? 'Split: VIP vs Standard'
          : stepType === 'End'
          ? 'Exit workflow'
          : 'Send Email',
      waitHours: stepType === 'Wait' ? 24 : undefined,
      actionType: stepType === 'Action' ? ACTION_TYPES[0] : undefined,
    };
    setEditing({ ...editing, steps: [...editing.steps, newStep] });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Workflow className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'মার্কেটিং অটোমেশন' : 'Marketing Automations'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            Build trigger-based customer journeys with real execution tracking (no fabricated analytics).
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => setShowTemplates((v) => !v)}
            className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#EC4899]" />
            <span>Templates ({AUTOMATION_TEMPLATES.length})</span>
          </button>
          <button
            type="button"
            onClick={() => openFromTemplate()}
            className="px-4 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white keep-white font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Create Workflow</span>
          </button>
        </div>
      </div>

      {/* Template Gallery */}
      {showTemplates && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Ready-to-Use Automation Templates</h3>
            <button type="button" onClick={() => setShowTemplates(false)} className="text-xs text-[var(--admin-text-muted)] cursor-pointer">
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {AUTOMATION_TEMPLATES.map((tpl) => (
              <button
                key={tpl.key}
                type="button"
                onClick={() => openFromTemplate(tpl)}
                className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] hover:border-[#EC4899] text-left cursor-pointer space-y-1.5"
              >
                <div className="font-bold text-[var(--admin-text)]">{tpl.name}</div>
                <div className="text-[11px] text-[#EC4899] font-medium">Trigger: {tpl.trigger}</div>
                <div className="text-[11px] text-[var(--admin-text-muted)]">{tpl.actionSummary}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2 text-xs">
        {(['All', 'Active', 'Draft', 'Paused', 'Failed'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusTab(tab)}
            className={`px-3.5 py-1.5 rounded-xl font-semibold cursor-pointer ${
              statusTab === tab
                ? 'bg-[#EC4899] text-white keep-white'
                : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]'
            }`}
          >
            {tab} ({tab === 'All' ? automations.length : automations.filter((a) => a.status === tab).length})
          </button>
        ))}
      </div>

      {/* Automations List */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center space-y-3 text-xs">
          <p className="text-[var(--admin-text-muted)]">
            No workflows in this view yet. Pick one of the 16 templates or build a custom automation.
          </p>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => setShowTemplates(true)}
              className="px-4 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
            >
              Browse 16 Templates
            </button>
            <button
              type="button"
              onClick={() => openFromTemplate()}
              className="px-4 py-2 rounded-xl bg-[#EC4899] text-white keep-white font-bold cursor-pointer"
            >
              Create Custom Workflow
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          {filtered.map((wf) => (
            <div key={wf.id} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[var(--admin-text)]">{wf.name}</h3>
                  <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                    Trigger: <strong className="text-[var(--admin-text)]">{wf.triggerType}</strong> · Channel: {wf.channel}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    wf.status === 'Active'
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : wf.status === 'Paused'
                      ? 'bg-amber-500/15 text-amber-500'
                      : wf.status === 'Failed'
                      ? 'bg-rose-500/15 text-rose-500'
                      : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)]'
                  }`}
                >
                  {wf.status}
                </span>
              </div>

              {/* Steps Flow Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {wf.steps.map((st, idx) => (
                  <React.Fragment key={st.id}>
                    <span className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px] font-semibold text-[var(--admin-text)]">
                      {st.stepType}: {st.title}
                    </span>
                    {idx < wf.steps.length - 1 && <span className="text-[var(--admin-text-muted)]">→</span>}
                  </React.Fragment>
                ))}
              </div>

              {/* Real Execution Metrics */}
              <div className="grid grid-cols-4 gap-2 p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[11px]">
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Entered</div>
                  <div className="font-bold text-[var(--admin-text)] tabular-nums">{wf.enteredCount}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Completed</div>
                  <div className="font-bold text-emerald-500 tabular-nums">{wf.completedCount}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">In Progress</div>
                  <div className="font-bold text-sky-500 tabular-nums">{wf.inProgressCount}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Failed</div>
                  <div className="font-bold text-rose-500 tabular-nums">{wf.failedCount}</div>
                </div>
              </div>

              {wf.lastError && (
                <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 flex items-center gap-1.5 text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{wf.lastError}</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => {
                    const preview = computeEligiblePreview(wf);
                    setTestPreview({ wf, ...preview });
                  }}
                  className="px-3 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
                >
                  Test Match Preview
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditing(wf)}
                    className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                    title="Edit Workflow"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const copy: MarketingAutomation = {
                        ...wf,
                        id: `auto-${Date.now()}`,
                        name: `${wf.name} (Copy)`,
                        status: 'Draft',
                        enteredCount: 0,
                        completedCount: 0,
                        inProgressCount: 0,
                        failedCount: 0,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                      };
                      onSaveAutomations([copy, ...automations]);
                    }}
                    className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                    title="Duplicate"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  {wf.status === 'Active' ? (
                    <button
                      type="button"
                      onClick={() => toggleStatus(wf, 'Paused')}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-500 font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Pause className="w-3 h-3" /> Pause
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleStatus(wf, 'Active')}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Play className="w-3 h-3" /> Activate
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSaveAutomations(automations.filter((a) => a.id !== wf.id))}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Dry-run Test Modal */}
      {testPreview && (
        <div onClick={() => setTestPreview(null)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2">
              <h3 className="font-bold text-sm text-[var(--admin-text)]">Workflow Dry-Run Preview</h3>
              <button type="button" onClick={() => setTestPreview(null)} className="cursor-pointer text-[var(--admin-text-muted)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[var(--admin-text-muted)]">
              Evaluated against live ALVINA records for trigger <strong className="text-[var(--admin-text)]">{testPreview.wf.triggerType}</strong> without modifying execution counters:
            </p>
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono">
              Eligible contacts currently matching: <strong className="text-[#EC4899]">{testPreview.eligibleCount}</strong>
            </div>
            {testPreview.sampleNames.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {testPreview.sampleNames.map((n) => (
                  <span key={n} className="px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                    {n}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Builder Modal */}
      {editing && (
        <div onClick={() => setEditing(null)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="font-bold text-base text-[var(--admin-text)]">Automation Workflow Builder</h3>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer text-[var(--admin-text-muted)]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Workflow Name *</label>
                <input
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Trigger Event</label>
                <select
                  value={editing.triggerType}
                  onChange={(e) => setEditing({ ...editing, triggerType: e.target.value as MarketingAutomation['triggerType'] })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                >
                  {TRIGGERS.map((tr) => (
                    <option key={tr} value={tr}>
                      {tr}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Primary Channel</label>
                <select
                  value={editing.channel}
                  onChange={(e) => setEditing({ ...editing, channel: e.target.value as MarketingAutomation['channel'] })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                >
                  {['Email', 'WhatsApp', 'SMS', 'Notification', 'Multi-Channel'].map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Promo Code Reward (Optional)</label>
                <select
                  value={editing.promoCode || ''}
                  onChange={(e) => setEditing({ ...editing, promoCode: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                >
                  <option value="">None</option>
                  {coupons.map((c) => (
                    <option key={c.id} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Steps List */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[var(--admin-text)]">Workflow Steps ({editing.steps.length})</span>
                <div className="flex flex-wrap gap-1">
                  {(['Condition', 'Wait', 'Action', 'Branch', 'End'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => addStep(t)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
                    >
                      + {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                {editing.steps.map((step, i) => (
                  <div key={step.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                    <span className="px-2 py-0.5 rounded-lg bg-pink-500/15 text-[#EC4899] font-bold text-[10px] shrink-0">
                      #{i + 1} {step.stepType}
                    </span>
                    <input
                      value={step.title}
                      onChange={(e) => {
                        const next = editing.steps.map((s) => (s.id === step.id ? { ...s, title: e.target.value } : s));
                        setEditing({ ...editing, steps: next });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] w-full sm:w-40"
                    />
                    {step.stepType === 'Action' ? (
                      <select
                        value={step.actionType || ACTION_TYPES[0]}
                        onChange={(e) => {
                          const next = editing.steps.map((s) =>
                            s.id === step.id ? { ...s, actionType: e.target.value, configSummary: e.target.value } : s
                          );
                          setEditing({ ...editing, steps: next });
                        }}
                        className="flex-1 px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                      >
                        {ACTION_TYPES.map((act) => (
                          <option key={act} value={act}>
                            {act}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        value={step.configSummary}
                        onChange={(e) => {
                          const next = editing.steps.map((s) => (s.id === step.id ? { ...s, configSummary: e.target.value } : s));
                          setEditing({ ...editing, steps: next });
                        }}
                        className="flex-1 px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                      />
                    )}
                    {editing.steps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setEditing({ ...editing, steps: editing.steps.filter((s) => s.id !== step.id) })}
                        className="text-rose-500 cursor-pointer p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => saveWorkflow(editing, 'Draft')}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => saveWorkflow(editing, 'Active')}
                className="px-5 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white keep-white font-bold cursor-pointer"
              >
                Save & Activate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

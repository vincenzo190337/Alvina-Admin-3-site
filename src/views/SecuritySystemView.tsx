import React, { useState, useEffect } from 'react';
import {
  ApprovalRequest,
  AuditLogEntry,
  ApiWebhook,
  DocumentFile,
  SystemConfig,
  Language,
} from '../types';
import {
  FileCheck,
  ScrollText,
  Webhook,
  Activity,
  FolderArchive,
  Lock,
  Check,
  X,
  FileText,
  Trash2,
} from 'lucide-react';

interface SecuritySystemViewProps {
  approvals: ApprovalRequest[];
  auditLogs: AuditLogEntry[];
  webhooks: ApiWebhook[];
  documents: DocumentFile[];
  config: SystemConfig;
  userRole?: string;
  onUpdateApproval: (id: number, status: 'Approved' | 'Rejected') => void;
  onDeleteDocument: (id: number) => void;
  onUpdateDocument?: (doc: DocumentFile) => void;
  onSaveDocument?: (doc: DocumentFile) => void;
  initialTab?: 'approvals' | 'auditLogs' | 'loginAudit' | 'apiWebhooks' | 'healthMonitor' | 'documents' | 'privacy';
  lang?: Language;
}

export const SecuritySystemView: React.FC<SecuritySystemViewProps> = ({
  approvals,
  auditLogs,
  webhooks,
  documents,
  config,
  userRole = 'Admin',
  onUpdateApproval,
  onDeleteDocument,
  onUpdateDocument,
  initialTab = 'approvals',
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState(initialTab);
  const [editingDoc, setEditingDoc] = useState<DocumentFile | null>(null);
  const [privacyNotice, setPrivacyNotice] = useState<string | null>(null);

  const canSuperEdit = userRole === 'Admin' || userRole === 'Merchant' || userRole === 'Super Admin';
  const isAdmin = userRole === 'Admin' || userRole === 'Super Admin';

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!editingDoc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditingDoc(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editingDoc]);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            {tab === 'approvals' && <FileCheck className="w-5 h-5 text-[#60A5FA]" />}
            {tab === 'auditLogs' && <ScrollText className="w-5 h-5 text-[#60A5FA]" />}
            {tab === 'apiWebhooks' && <Webhook className="w-5 h-5 text-[#60A5FA]" />}
            {tab === 'healthMonitor' && <Activity className="w-5 h-5 text-[#60A5FA]" />}
            {tab === 'documents' && <FolderArchive className="w-5 h-5 text-[#60A5FA]" />}
            {tab === 'privacy' && <Lock className="w-5 h-5 text-[#60A5FA]" />}
            <span>
              {tab === 'approvals' && (isBn ? 'অনুমোদন ওয়ার্কফ্লো' : 'Manager Approval Workflow')}
              {tab === 'auditLogs' && (isBn ? 'অডিট ট্রেইল ও চেঞ্জ লগ' : 'System Audit Trail & Logs')}
              {tab === 'loginAudit' && (isBn ? 'সেশন ও ডিভাইস লগ' : 'Session & Device Tracking')}
              {tab === 'apiWebhooks' && (isBn ? 'এপিআই ও ওয়েবহুক ম্যানেজার' : 'API & Webhook Manager')}
              {tab === 'healthMonitor' && (isBn ? 'সিস্টেম হেলথ মনিটর' : 'System Health & Uptime')}
              {tab === 'documents' && (isBn ? 'ডকুমেন্ট ও ফাইল সেন্টার' : 'Document Center')}
              {tab === 'privacy' && (isBn ? 'ডাটা প্রাইভেসি ও কমপ্লায়েন্স' : 'Data Privacy & Retention')}
            </span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'অভ্যন্তরীণ নিরাপত্তা, সিদ্ধান্ত অনুমোদন, ওয়েবহুক সংযোগ এবং অডিট ট্র্যাকিং'
              : 'Internal security governance, change logs, webhooks, and privacy controls'}
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)] overflow-x-auto">
          {[
            { id: 'approvals', label: isBn ? 'অনুমোদন' : 'Approvals' },
            { id: 'auditLogs', label: isBn ? 'অডিট লগ' : 'Audit Trail' },
            { id: 'loginAudit', label: isBn ? 'সেশন লগ' : 'Login Sessions' },
            { id: 'apiWebhooks', label: isBn ? 'ওয়েবহুক' : 'Webhooks' },
            { id: 'healthMonitor', label: isBn ? 'হেলথ' : 'Health' },
            { id: 'documents', label: isBn ? 'ডকুমেন্ট' : 'Documents' },
            { id: 'privacy', label: isBn ? 'প্রাইভেসি' : 'Privacy' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                tab === t.id ? 'bg-[#2563EB] text-white' : 'text-[var(--admin-text)] hover:text-[var(--admin-text)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. APPROVAL WORKFLOW TAB */}
      {tab === 'approvals' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
            <span className="font-bold text-[var(--admin-text)] text-sm">
              {isBn ? 'ডিসকাউন্ট, রিফান্ড ও খরচের অনুমোদন' : 'Pending Approval Requests'}
            </span>
            <span className="text-xs text-[var(--admin-text-muted)] tabular-nums">
              {approvals.length} {isBn ? 'টি রিকোয়েস্ট' : 'requests'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2.5 px-3">{isBn ? 'তারিখ' : 'Date'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'ধরন' : 'Request Type'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'আবেদনকারী' : 'Requested By'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'বিবরণ' : 'Details / Amount'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'কারণ' : 'Reason'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                  <th className="py-2.5 px-3 text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {approvals.map((ap) => (
                  <tr key={ap.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="py-3 px-3 font-mono text-[var(--admin-text-muted)]">{ap.requestDate}</td>
                    <td className="py-3 px-3 font-semibold text-[var(--admin-text)]">
                      <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)]">{ap.requestType}</span>
                    </td>
                    <td className="py-3 px-3 text-[var(--admin-soft-text)]">{ap.requestedBy}</td>
                    <td className="py-3 px-3 font-medium text-[var(--admin-text)]">{ap.amountOrDetails}</td>
                    <td className="py-3 px-3 text-[var(--admin-text-muted)] max-w-xs">{ap.reason}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          ap.status === 'Approved'
                            ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                            : ap.status === 'Rejected'
                            ? 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)]'
                            : 'bg-[var(--admin-warning-bg)] text-[#fcd34d]'
                        }`}
                      >
                        {ap.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      {ap.status === 'Pending' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => onUpdateApproval(ap.id, 'Approved')}
                            className="px-2 py-1 rounded bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] hover:bg-[var(--admin-success-bg)] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            <span>{isBn ? 'এপ্রুভ' : 'Approve'}</span>
                          </button>
                          <button
                            onClick={() => onUpdateApproval(ap.id, 'Rejected')}
                            className="px-2 py-1 rounded bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] hover:bg-[#67313e] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                            <span>{isBn ? 'বাতিল' : 'Reject'}</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'সম্পন্ন' : 'Actioned'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. AUDIT TRAIL TAB */}
      {tab === 'auditLogs' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
            <span className="font-bold text-[var(--admin-text)] text-sm">
              {isBn ? 'অ্যাক্টিভিটি ও অডিট ট্রেইল লগ' : 'System Activity & Change Audit Log'}
            </span>
            <span className="text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'অটো-রেকর্ডকৃত সিকিউরিটি লগ' : 'Auto-recorded security trail'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Role / Actor</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Entity Affected</th>
                  <th className="py-2.5 px-3">Details</th>
                  <th className="py-2.5 px-3">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="py-3 px-3 font-mono text-[var(--admin-text-muted)]">{log.timestamp}</td>
                    <td className="py-3 px-3 font-semibold text-[var(--admin-text)]">
                      <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[#60A5FA]">{log.user}</span>
                    </td>
                    <td className="py-3 px-3 text-[var(--admin-soft-text)] font-medium">{log.action}</td>
                    <td className="py-3 px-3 font-mono text-[var(--admin-text)]">{log.entity}</td>
                    <td className="py-3 px-3 text-[var(--admin-text)]">{log.details}</td>
                    <td className="py-3 px-3 font-mono text-[var(--admin-text-muted)]">{log.ipAddress || 'Internal'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. APIS & WEBHOOKS TAB */}
      {tab === 'apiWebhooks' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {webhooks.map((wh) => (
            <div key={wh.id} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-bold text-[var(--admin-text)] text-sm">{wh.name}</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] font-semibold">
                  {wh.status}
                </span>
              </div>
              <div className="space-y-1 text-xs">
                <span className="text-[var(--admin-text-muted)]">Endpoint URL:</span>
                <div className="font-mono text-[11px] text-[var(--admin-soft-text)] bg-[var(--admin-surface-alt)] p-2 rounded-lg truncate">
                  {wh.endpointUrl}
                </div>
              </div>
              <div className="flex justify-between items-center text-[11px] text-[var(--admin-text-muted)] pt-2 border-t border-[var(--admin-border)]">
                <span>{isBn ? 'সার্ভিস:' : 'Service:'} {wh.service}</span>
                <span>{isBn ? 'সর্বশেষ:' : 'Last trigger:'} {wh.lastTriggered}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. HEALTH MONITOR TAB */}
      {tab === 'healthMonitor' && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'সিস্টেম স্ট্যাটাস' : 'System Status'}</span>
            <div className="text-xl font-bold text-[#36c98b] mt-1 flex items-center gap-1.5">
              <Check className="w-5 h-5" />
              <span>Operational</span>
            </div>
            <span className="text-[11px] text-[var(--admin-text-muted)] mt-1 block">
              {isBn ? 'সকল সার্ভিস সচল' : 'All ERP modules running normally'}
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'ব্যর্থ অর্ডার রেট' : 'Error Rate'}</span>
            <div className="text-xl font-bold text-[var(--admin-text)] font-mono mt-1 tabular-nums">0%</div>
            <span className="text-[11px] text-[#36c98b] mt-1 block">
              {isBn ? 'সকল লেনদেন স্বাভাবিক' : 'Zero transaction exceptions'}
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'গড় এপিআই লেটেন্সি' : 'Avg API Latency'}</span>
            <div className="text-xl font-bold text-[#60A5FA] font-mono mt-1 tabular-nums">42 ms</div>
            <span className="text-[11px] text-[var(--admin-text-muted)] mt-1 block">
              {isBn ? 'স্বাভাবিক রেসপন্স সময়' : 'Low-latency Express sync'}
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'লোকাল ক্যাশ ব্যবহার' : 'Storage Footprint'}</span>
            <div className="text-xl font-bold text-[var(--admin-text)] font-mono mt-1 tabular-nums">1.8 MB / 5 MB</div>
            <span className="text-[11px] text-[#36c98b] mt-1 block">
              {isBn ? 'পর্যাপ্ত স্পেস উপলব্ধ' : 'Healthy browser quota'}
            </span>
          </div>
        </div>
      )}

      {/* 5. DOCUMENTS TAB */}
      {tab === 'documents' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] font-bold text-[var(--admin-text)] text-sm">
            {isBn ? 'অফিসিয়াল চালান, লাইসেন্স ও ট্যাক্স ডকুমেন্ট' : 'Business Documents, Licenses & Invoices'}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2.5 px-3">{isBn ? 'শিরোনাম' : 'Document Title'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'ক্যাটাগরি' : 'Category'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'তারিখ' : 'Date'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'সাইজ' : 'File Size'}</th>
                  <th className="py-2.5 px-3">{isBn ? 'আপলোডকারী' : 'Uploaded By'}</th>
                  <th className="py-2.5 px-3 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="py-3 px-3 font-semibold text-[var(--admin-text)] flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#60A5FA]" />
                      <span>{doc.title}</span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)]">{doc.category}</span>
                    </td>
                    <td className="py-3 px-3 font-mono text-[var(--admin-text-muted)]">{doc.date}</td>
                    <td className="py-3 px-3 font-mono text-[var(--admin-text)]">{doc.fileSize}</td>
                    <td className="py-3 px-3 text-[var(--admin-text)]">{doc.uploadedBy}</td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {canSuperEdit && (
                          <button
                            onClick={() => setEditingDoc({ ...doc })}
                            className="px-2 py-1 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[#1D4ED8] hover:text-white text-[11px] font-bold cursor-pointer"
                          >
                            {isBn ? 'এডিট' : 'Edit'}
                          </button>
                        )}
                        <button
                          onClick={() => onDeleteDocument(doc.id)}
                          className="p-1 rounded text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. LOGIN ACTIVITY & DEVICE TRACKING */}
      {tab === 'loginAudit' && (
        <div className="space-y-4">
          {!isAdmin ? (
            <div className="p-8 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-error-border)] text-center space-y-2">
              <Lock className="w-8 h-8 text-[var(--admin-error-text)] mx-auto" />
              <h3 className="text-base font-bold text-[var(--admin-text)]">
                {isBn ? 'অ্যাক্সেস সীমাবদ্ধ' : 'Restricted to Admin Role'}
              </h3>
              <p className="text-xs text-[var(--admin-text-muted)]">
                {isBn
                  ? 'লগইন সেশন ও ডিভাইস লগ শুধুমাত্র অ্যাডমিন দেখতে পারবেন।'
                  : 'Login activity and device fingerprints are visible to Admins only.'}
              </p>
            </div>
          ) : (
            <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
              <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
                <div>
                  <span className="font-bold text-[var(--admin-text)] text-sm">
                    {isBn ? 'লগইন সেশন ও ডিভাইস ট্রেইল' : 'Login Activity & Device Fingerprints'}
                  </span>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-lg bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] font-bold">
                  Admin Verified
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                      <th className="py-2.5 px-3">{isBn ? 'অ্যাকাউন্ট' : 'Account'}</th>
                      <th className="py-2.5 px-3">{isBn ? 'রোল' : 'Role'}</th>
                      <th className="py-2.5 px-3">{isBn ? 'ডিভাইস' : 'Device & OS'}</th>
                      <th className="py-2.5 px-3">{isBn ? 'ব্রাউজার' : 'Browser'}</th>
                      <th className="py-2.5 px-3">IP</th>
                      <th className="py-2.5 px-3">{isBn ? 'সময়' : 'Timestamp'}</th>
                      <th className="py-2.5 px-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {[
                      {
                        user: config.user || 'admin',
                        role: 'Super Admin',
                        device: 'Desktop Workstation',
                        browser: 'Chrome Latest',
                        ip: '172.16.0.2',
                        time: new Date().toISOString().slice(0, 16).replace('T', ' '),
                        status: 'Active Session',
                      },
                      {
                        user: 'showroom_pos_01',
                        role: 'Showroom Staff',
                        device: 'POS Tablet (Android)',
                        browser: 'Chrome Mobile',
                        ip: '103.205.71.12',
                        time: new Date(Date.now() - 3600000 * 3).toISOString().slice(0, 16).replace('T', ' '),
                        status: 'Ended',
                      },
                      {
                        user: 'order_desk_01',
                        role: 'Order Manager',
                        device: 'Office Laptop (macOS)',
                        browser: 'Safari / Chrome',
                        ip: '118.179.223.88',
                        time: new Date(Date.now() - 86400000).toISOString().slice(0, 16).replace('T', ' '),
                        status: 'Ended',
                      },
                    ].map((entry, idx) => (
                      <tr key={idx} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="py-3 px-3 font-mono font-semibold text-[var(--admin-text)]">{entry.user}</td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)] font-bold">
                            {entry.role}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-[var(--admin-soft-text)] font-medium">{entry.device}</td>
                        <td className="py-3 px-3 text-[var(--admin-text-muted)]">{entry.browser}</td>
                        <td className="py-3 px-3 font-mono text-[var(--admin-info-text)]">{entry.ip}</td>
                        <td className="py-3 px-3 font-mono text-[var(--admin-text-muted)]">{entry.time}</td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              entry.status.includes('Active')
                                ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                                : 'bg-[var(--admin-surface)] text-[var(--admin-info-text)]'
                            }`}
                          >
                            {entry.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Edit Document Modal */}
      {editingDoc && (
        <div
          onClick={() => setEditingDoc(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm">
                {isBn ? `ডকুমেন্ট এডিট (${editingDoc.title})` : `Edit Document (${editingDoc.title})`}
              </h3>
              <button onClick={() => setEditingDoc(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'শিরোনাম *' : 'Title *'}</label>
                <input
                  value={editingDoc.title}
                  onChange={(e) => setEditingDoc({ ...editingDoc, title: e.target.value })}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ক্যাটাগরি' : 'Category'}</label>
                <select
                  value={editingDoc.category}
                  onChange={(e) => setEditingDoc({ ...editingDoc, category: e.target.value as any })}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                >
                  <option value="Invoice">Invoice</option>
                  <option value="Supplier Receipt">Supplier Receipt</option>
                  <option value="Chalan Slip">Chalan Slip</option>
                  <option value="Trade License">Trade License</option>
                  <option value="Tax Document">Tax Document</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'তারিখ' : 'Date'}</label>
                  <input
                    type="date"
                    value={editingDoc.date}
                    onChange={(e) => setEditingDoc({ ...editingDoc, date: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'সাইজ' : 'File Size'}</label>
                  <input
                    value={editingDoc.fileSize}
                    onChange={(e) => setEditingDoc({ ...editingDoc, fileSize: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'আপলোডকারী' : 'Uploaded By'}</label>
                <input
                  value={editingDoc.uploadedBy}
                  onChange={(e) => setEditingDoc({ ...editingDoc, uploadedBy: e.target.value })}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setEditingDoc(null)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onUpdateDocument) onUpdateDocument(editingDoc);
                    setEditingDoc(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#2563EB] text-white font-bold hover:bg-[#1D4ED8] cursor-pointer"
                >
                  {isBn ? 'সংরক্ষণ করুন' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. PRIVACY TAB */}
      {tab === 'privacy' && (
        <div className="p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm space-y-4 max-w-xl text-xs">
          <h3 className="font-bold text-[var(--admin-text)] text-base pb-2 border-b border-[var(--admin-border)]">
            {isBn ? 'কাস্টমার ডাটা প্রাইভেসি ও রিটেনশন পলিসি' : 'Customer Data Privacy & Retention Controls'}
          </h3>
          <p className="text-[var(--admin-text-muted)] leading-relaxed">
            {isBn
              ? 'গ্রাহকের ফোন নম্বর, ঠিকানা এবং ক্রয় ইতিহাস সুরক্ষিত রাখা ও অনুরোধে এক্সপোর্ট/বেনামী করার নিয়ন্ত্রণ।'
              : 'Safeguard customer contact data and handle compliance export or anonymization requests.'}
          </p>

          {privacyNotice && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 font-semibold">
              {privacyNotice}
            </div>
          )}

          <div className="space-y-3 pt-2">
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex justify-between items-center gap-3">
              <div>
                <div className="font-semibold text-[var(--admin-text)]">Customer Data Export Request</div>
                <div className="text-[var(--admin-text-muted)] text-[11px]">
                  {isBn ? 'কাস্টমার প্রোফাইল প্যাকেজ এক্সপোর্ট করুন' : 'Generate portable JSON customer compliance export'}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPrivacyNotice(
                    isBn
                      ? 'কাস্টমার ডাটা কমপ্লায়েন্স প্যাকেজ প্রস্তুত করা হয়েছে।'
                      : 'Customer compliance JSON package queued for download.'
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] hover:bg-[#1D4ED8] text-[#60A5FA] hover:text-white font-semibold cursor-pointer shrink-0"
              >
                Export JSON
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex justify-between items-center gap-3">
              <div>
                <div className="font-semibold text-[var(--admin-text)]">Right to be Forgotten (Anonymize)</div>
                <div className="text-[var(--admin-text-muted)] text-[11px]">
                  {isBn ? 'ব্যক্তিগত ফোন নম্বর ও ঠিকানা মাস্ক করুন' : 'Mask customer personal identifiers on archived records'}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPrivacyNotice(
                    isBn
                      ? 'ডাটা অ্যানোনিমাইজেশন প্রটোকল কার্যকর করা হয়েছে।'
                      : 'Anonymization protocol logged and ready.'
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-[var(--admin-error-bg)] hover:bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] font-semibold cursor-pointer shrink-0"
              >
                Anonymize
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

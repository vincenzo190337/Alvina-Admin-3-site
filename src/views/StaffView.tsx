import React, { useState, useEffect } from 'react';
import { StaffMember, MerchantDocument, StaffActivityNotification, Language } from '../types';
import { MAIN_MENUS } from '../app/navigation';
import {
  EXCHANGE_PERMISSION_KEYS,
  ERP_GRANULAR_PERMISSION_KEYS,
  GRANULAR_PERMISSION_LABELS,
} from '../services/permissions/permissionsService';
import {
  Users,
  Plus,
  Edit2,
  Trash2,
  X,
  ShieldCheck,
  Check,
  KeyRound,
  Eye,
  EyeOff,
  Phone,
  Mail,
  FileText,
  Upload,
  Send,
  Bell,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Power,
  Lock,
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';

interface StaffViewProps {
  staff: StaffMember[];
  onSaveStaff: (member: StaffMember) => void;
  onDeleteStaff: (id: number) => void;
  staffNotifications?: StaffActivityNotification[];
  onClearNotifications?: () => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  initialOpenAdd?: boolean;
  lang?: Language;
}

export const StaffView: React.FC<StaffViewProps> = ({
  staff,
  onSaveStaff,
  onDeleteStaff,
  staffNotifications = [],
  onClearNotifications,
  onNotify,
  initialOpenAdd = false,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';

  const [activeTab, setActiveTab] = useState<'staffList' | 'activityLogs'>('staffList');
  const [isFormOpen, setIsFormOpen] = useState(initialOpenAdd);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteMember, setConfirmDeleteMember] = useState<StaffMember | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<StaffMember['role']>('Staff');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [salaryAmount, setSalaryAmount] = useState<number>(25000);
  const [isVerified, setIsVerified] = useState(true);
  const [verificationCode, setVerificationCode] = useState('');
  const [codeSentMessage, setCodeSentMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Granular Permissions
  const [canEditOrders, setCanEditOrders] = useState(true);
  const [canDeleteOrders, setCanDeleteOrders] = useState(false);
  const [canApproveRefund, setCanApproveRefund] = useState(false);
  const [canViewProfit, setCanViewProfit] = useState(false);
  const [canManageProducts, setCanManageProducts] = useState(true);
  const [canShowroomPOS, setCanShowroomPOS] = useState(false);
  const [canCourierSend, setCanCourierSend] = useState(true);
  const [canExportData, setCanExportData] = useState(false);

  // Per-staff sidebar page whitelist & granular permission overrides
  const [allowedPageIds, setAllowedPageIds] = useState<string[]>([]);
  const [grantedPermissions, setGrantedPermissions] = useState<string[]>([]);

  // Manual Document Attachment
  const [documents, setDocuments] = useState<MerchantDocument[]>([]);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocType, setNewDocType] = useState<MerchantDocument['type']>('NID/Passport');

  useEffect(() => {
    if (initialOpenAdd) {
      openAdd();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOpenAdd]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDeleteMember) {
          setConfirmDeleteMember(null);
        } else if (isFormOpen) {
          setIsFormOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [confirmDeleteMember, isFormOpen]);

  const coreRoles = [
    {
      id: 'Super Admin',
      label: isBn ? 'সুপার অ্যাডমিন (পূর্ণ নিয়ন্ত্রণ)' : 'Super Admin (Full Governance Control)',
    },
    {
      id: 'Admin',
      label: isBn ? 'অ্যাডমিন (সকল অপারেশন)' : 'Admin (All Business Operations)',
    },
    {
      id: 'Manager',
      label: isBn ? 'ম্যানেজার (অর্ডার ও স্টক)' : 'Manager (Orders & Inventory)',
    },
    {
      id: 'Staff',
      label: isBn ? 'স্টাফ (অর্ডার ও প্যাকিং)' : 'Staff (Order Processing & Packing)',
    },
    {
      id: 'Showroom Staff',
      label: isBn ? 'শোরুম স্টাফ (POS ক্যাশিয়ার)' : 'Showroom Staff (Counter POS Cashier)',
    },
  ];

  const optionalRoles = [
    { id: 'Order Manager', label: isBn ? 'অর্ডার ম্যানেজার' : 'Order Manager' },
    { id: 'Product Manager', label: isBn ? 'প্রোডাক্ট ম্যানেজার' : 'Product Manager' },
    { id: 'Inventory & Stock Manager', label: isBn ? 'ইনভেন্টরি ও স্টক ম্যানেজার' : 'Inventory & Stock Manager' },
    { id: 'Delivery & Courier Manager', label: isBn ? 'ডেলিভারি ও কুরিয়ার ম্যানেজার' : 'Delivery & Courier Manager' },
    { id: 'Customer Support Executive', label: isBn ? 'কাস্টমার সাপোর্ট এক্সিকিউটিভ' : 'Customer Support Executive' },
    { id: 'Marketing & Growth', label: isBn ? 'মার্কেটিং ও গ্রোথ' : 'Marketing & Growth' },
    { id: 'Accounts Manager', label: isBn ? 'অ্যাকাউন্টস ম্যানেজার' : 'Accounts Manager' },
    { id: 'Merchant', label: isBn ? 'মার্চেন্ট ও আউটলেট' : 'Merchant & Outlet Owner' },
  ];

  const applyDefaultRolePermissions = (selectedRole: StaffMember['role']) => {
    setRole(selectedRole);
    if (selectedRole === 'Super Admin' || selectedRole === 'Admin') {
      setCanEditOrders(true);
      setCanDeleteOrders(true);
      setCanApproveRefund(true);
      setCanViewProfit(true);
      setCanManageProducts(true);
      setCanShowroomPOS(true);
      setCanCourierSend(true);
      setCanExportData(true);
    } else if (selectedRole === 'Manager') {
      setCanEditOrders(true);
      setCanDeleteOrders(false);
      setCanApproveRefund(true);
      setCanViewProfit(true);
      setCanManageProducts(true);
      setCanShowroomPOS(true);
      setCanCourierSend(true);
      setCanExportData(true);
    } else if (selectedRole === 'Showroom Staff') {
      setCanEditOrders(false);
      setCanDeleteOrders(false);
      setCanApproveRefund(false);
      setCanViewProfit(false);
      setCanManageProducts(false);
      setCanShowroomPOS(true);
      setCanCourierSend(false);
      setCanExportData(false);
    } else {
      setCanEditOrders(true);
      setCanDeleteOrders(false);
      setCanApproveRefund(false);
      setCanViewProfit(false);
      setCanManageProducts(true);
      setCanShowroomPOS(false);
      setCanCourierSend(true);
      setCanExportData(false);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setName('');
    setEmail('');
    setPhone('');
    setPassword('alvina#' + Math.floor(1000 + Math.random() * 9000));
    applyDefaultRolePermissions('Staff');
    setStatus('Active');
    setSalaryAmount(25000);
    setIsVerified(true);
    setVerificationCode('');
    setCodeSentMessage(null);
    setFormError(null);
    setDocuments([]);
    setAllowedPageIds([]);
    setGrantedPermissions([]);
    setIsFormOpen(true);
  };

  const openEdit = (s: StaffMember) => {
    setEditingId(s.id);
    setName(s.name);
    setEmail(s.email);
    setPhone(s.phone || '');
    setPassword(s.password || 'staff#2026');
    setRole(s.role);
    setStatus(s.status);
    setSalaryAmount(s.salaryAmount ?? 25000);
    setIsVerified(s.isVerified ?? true);
    setVerificationCode(s.verificationCode || '');
    setCodeSentMessage(null);
    setFormError(null);
    setDocuments(s.documents ? [...s.documents] : []);
    setAllowedPageIds(s.allowedPageIds ? [...s.allowedPageIds] : []);
    setGrantedPermissions(s.grantedPermissions ? [...s.grantedPermissions] : []);
    setCanEditOrders(s.permissions?.canEditOrders ?? true);
    setCanDeleteOrders(s.permissions?.canDeleteOrders ?? false);
    setCanApproveRefund(s.permissions?.canApproveRefund ?? false);
    setCanViewProfit(s.permissions?.canViewProfit ?? false);
    setCanManageProducts(s.permissions?.canManageProducts ?? false);
    setCanShowroomPOS(s.permissions?.canShowroomPOS ?? false);
    setCanCourierSend(s.permissions?.canCourierSend ?? true);
    setCanExportData(s.permissions?.canExportData ?? false);
    setIsFormOpen(true);
  };

  const toggleAllowedPage = (pageId: string) => {
    setAllowedPageIds((prev) =>
      prev.includes(pageId) ? prev.filter((id) => id !== pageId) : [...prev, pageId]
    );
  };

  const toggleGrantedPermission = (permKey: string) => {
    setGrantedPermissions((prev) =>
      prev.includes(permKey) ? prev.filter((k) => k !== permKey) : [...prev, permKey]
    );
  };

  const handleToggleQuickStatus = (s: StaffMember) => {
    const nextStatus: 'Active' | 'Inactive' = s.status === 'Active' ? 'Inactive' : 'Active';
    const nowIso = new Date().toLocaleString();
    const updated: StaffMember = {
      ...s,
      status: nextStatus,
      isActiveStatus: nextStatus === 'Active',
      lastActiveAt: nextStatus === 'Active' ? nowIso : s.lastActiveAt,
      lastInactiveAt: nextStatus === 'Inactive' ? nowIso : s.lastInactiveAt,
    };
    sounds.playBeep();
    onSaveStaff(updated);
    onNotify?.(
      'info',
      isBn
        ? `${s.name} এখন ${nextStatus === 'Active' ? 'সক্রিয়' : 'নিষ্ক্রিয়'} (${nowIso})`
        : `${s.name} marked ${nextStatus} (${nowIso})`
    );
  };

  const handleSendVerificationCode = () => {
    const generated = Math.floor(100000 + Math.random() * 900000).toString();
    setVerificationCode(generated);
    sounds.playBeep();
    setCodeSentMessage(
      isBn
        ? `৬ সংখ্যার কোড [${generated}] ${phone || 'মোবাইল'} ও ইমেইলে প্রস্তুত`
        : `6-digit confirmation code [${generated}] prepared for ${phone || 'registered phone'}`
    );
    setTimeout(() => setCodeSentMessage(null), 8000);
  };

  const handleAddDocument = () => {
    if (!newDocTitle.trim()) {
      setFormError(isBn ? 'ডকুমেন্টের শিরোনাম লিখুন।' : 'Please enter a document title.');
      return;
    }
    setFormError(null);
    const newDoc: MerchantDocument = {
      id: Date.now(),
      title: newDocTitle.trim(),
      type: newDocType,
      date: new Date().toISOString().slice(0, 10),
      fileSize: '1.4 MB',
    };
    setDocuments((prev) => [...prev, newDoc]);
    setNewDocTitle('');
    sounds.playCashRegister();
  };

  const handleRemoveDocument = (id: number) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setFormError(isBn ? 'স্টাফের নাম ও ইমেইল আবশ্যক।' : 'Staff display title and email are required.');
      return;
    }
    setFormError(null);

    const existing = staff.find((s) => s.id === editingId);
    const nowIso = new Date().toLocaleString();
    const member: StaffMember = {
      id: editingId ? editingId : Date.now(),
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password: password.trim() || 'staff#2026',
      role,
      salaryAmount: Math.max(0, Number(salaryAmount) || 0),
      permissions: {
        canEditOrders,
        canDeleteOrders,
        canApproveRefund,
        canViewProfit,
        canManageProducts,
        canShowroomPOS,
        canCourierSend,
        canExportData,
      },
      status,
      isActiveStatus: status === 'Active',
      lastActiveAt: status === 'Active' ? existing?.lastActiveAt || nowIso : existing?.lastActiveAt,
      lastInactiveAt: status === 'Inactive' ? existing?.lastInactiveAt || nowIso : existing?.lastInactiveAt,
      allowedPageIds,
      grantedPermissions,
      isVerified,
      verificationCode,
      documents,
    };

    sounds.playCashRegister();
    onSaveStaff(member);
    onNotify?.(
      'success',
      isBn ? `${member.name} সংরক্ষণ করা হয়েছে` : `${member.name} saved successfully`
    );
    setIsFormOpen(false);
  };

  const unreadCount = staffNotifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-5">
      {/* Top Header & Navigation Tabs */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#60A5FA]" />
            <h2 className="text-base font-bold text-[var(--admin-text)]">
              {isBn ? 'স্টাফ ও রোল পারমিশন ম্যানেজমেন্ট' : 'Staff & Role Permissions Management'}
            </h2>
          </div>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'সুপার অ্যাডমিন, অ্যাডমিন, ম্যানেজার ও স্টাফদের আলাদা পাসওয়ার্ড এবং পেজ অ্যাক্সেস নির্ধারণ করুন'
              : 'Configure role credentials, salary, Active/Inactive status logs, and page-level access'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
            <button
              type="button"
              onClick={() => setActiveTab('staffList')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'staffList'
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-[var(--admin-text)] hover:text-[var(--admin-text)]'
              }`}
            >
              {isBn ? `স্টাফ তালিকা (${staff.length})` : `Staff List (${staff.length})`}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('activityLogs')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'activityLogs'
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-[var(--admin-text)] hover:text-[var(--admin-text)]'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{isBn ? 'অ্যাডমিন অ্যালার্ট' : 'Admin Alerts'}</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-mono">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isBn ? 'নতুন স্টাফ যোগ' : 'Add Staff Member'}</span>
          </button>
        </div>
      </div>

      {/* Staff Add/Edit Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#070B12]/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsFormOpen(false)}
        >
          <div
            className="w-full max-w-4xl my-6 p-5 sm:p-6 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#60A5FA]" />
                <h3 className="text-base font-bold text-[var(--admin-text)]">
                  {editingId
                    ? isBn
                      ? 'স্টাফ অ্যাকাউন্ট ও পারমিশন এডিট'
                      : 'Edit Staff Account & Permissions'
                    : isBn
                    ? 'নতুন স্টাফ অ্যাকাউন্ট সেটআপ'
                    : 'New Staff Role & Access Setup'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Step 1: Personal & Login Credentials */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1.5 font-medium">
                    {isBn ? 'পদবী / ডিসপ্লে নাম *' : 'Display Role / Desk Title *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isBn ? 'যেমন: অর্ডার ম্যানেজার ডেস্ক' : 'e.g. Order Desk 01'}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[var(--admin-text)] mb-1.5 font-medium">
                    {isBn ? 'মোবাইল নম্বর' : 'Phone Number'}
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full pl-8 pr-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[var(--admin-text)] mb-1.5 font-medium">
                    {isBn ? 'ইমেইল ঠিকানা *' : 'Email Address *'}
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="desk@alvina.com.bd"
                      className="w-full pl-8 pr-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[var(--admin-text)] mb-1.5 font-medium">
                    {isBn ? 'মাসিক বেতন (৳)' : 'Monthly Salary (৳)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={salaryAmount}
                    onChange={(e) => setSalaryAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-[var(--admin-text)] mb-1.5 font-medium">
                    {isBn ? 'লগইন পাসওয়ার্ড *' : 'Login Password *'}
                  </label>
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 text-[#60A5FA] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isBn ? 'পাসওয়ার্ড লিখুন' : 'Enter password'}
                      className="w-full pl-8 pr-8 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Step 2: Role Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1.5 font-medium">
                    {isBn ? 'প্রধান ৫টি রোল' : 'Primary 5 Roles'}
                  </label>
                  <div className="grid grid-cols-1 gap-1.5">
                    {coreRoles.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => applyDefaultRolePermissions(r.id as StaffMember['role'])}
                        className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                          role === r.id
                            ? 'bg-[var(--admin-surface)] border-[#2563EB] text-[var(--admin-text)] font-bold'
                            : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]'
                        }`}
                      >
                        <span>{r.label}</span>
                        {role === r.id && <Check className="w-4 h-4 text-[#60A5FA]" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[var(--admin-text)] mb-1.5 font-medium">
                      {isBn ? 'স্পেশালাইজড রোল (ঐচ্ছিক)' : 'Specialized Functional Roles'}
                    </label>
                    <select
                      value={optionalRoles.some((o) => o.id === role) ? role : ''}
                      onChange={(e) => {
                        if (e.target.value) {
                          applyDefaultRolePermissions(e.target.value as StaffMember['role']);
                        }
                      }}
                      className="w-full px-3 py-2.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
                    >
                      <option value="">
                        {isBn ? '-- স্পেশাল রোল নির্বাচন করুন --' : '-- Select Specialized Role --'}
                      </option>
                      {optionalRoles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
                    <div className="text-[11px] font-bold text-[var(--admin-text)] flex items-center justify-between">
                      <span>{isBn ? 'অ্যাকাউন্ট স্ট্যাটাস:' : 'Account Status:'}</span>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as 'Active' | 'Inactive')}
                        className="px-2.5 py-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] outline-none"
                      >
                        <option value="Active">{isBn ? 'সক্রিয়' : 'Active'}</option>
                        <option value="Inactive">{isBn ? 'নিষ্ক্রিয়' : 'Inactive'}</option>
                      </select>
                    </div>

                    <div className="pt-2 border-t border-[var(--admin-border)]">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-[var(--admin-text-muted)]">
                          {isBn ? 'মোবাইল / ইমেইল ভেরিফিকেশন:' : 'Phone / Email Verification:'}
                        </span>
                        <button
                          type="button"
                          onClick={handleSendVerificationCode}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border border-[var(--admin-border)] flex items-center gap-1 transition-all cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>{isBn ? 'কোড তৈরি করুন' : 'Generate Code'}</span>
                        </button>
                      </div>

                      {codeSentMessage && (
                        <div className="mt-2 p-2 rounded-lg bg-[var(--admin-success-bg)] border border-[#10b981]/40 text-[var(--admin-success-text)] text-[11px] flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#34d399] shrink-0" />
                          <span>{codeSentMessage}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 3: Granular Manual Permissions Control */}
              <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--admin-text)]">
                    {isBn ? 'অ্যাকশন পারমিশন কন্ট্রোল' : 'Action Permissions Control'}
                  </span>
                  <span className="text-[10px] text-[var(--admin-text-muted)]">
                    {isBn ? 'অ্যাডমিন যে কোনো অনুমতি সক্রিয় বা বন্ধ করতে পারবেন' : 'Toggle individual action privileges'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <label className="flex items-center gap-2 p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer hover:border-[#2563EB]/50">
                    <input
                      type="checkbox"
                      checked={canEditOrders}
                      onChange={(e) => setCanEditOrders(e.target.checked)}
                      className="accent-[#2563EB]"
                    />
                    <span>{isBn ? 'অর্ডার এডিট ও স্ট্যাটাস' : 'Edit Orders & Status'}</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer hover:border-[#2563EB]/50">
                    <input
                      type="checkbox"
                      checked={canDeleteOrders}
                      onChange={(e) => setCanDeleteOrders(e.target.checked)}
                      className="accent-[#2563EB]"
                    />
                    <span>{isBn ? 'অর্ডার ডিলিট অনুমতি' : 'Delete Orders'}</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer hover:border-[#2563EB]/50">
                    <input
                      type="checkbox"
                      checked={canApproveRefund}
                      onChange={(e) => setCanApproveRefund(e.target.checked)}
                      className="accent-[#2563EB]"
                    />
                    <span>{isBn ? 'রিফান্ড অনুমোদন' : 'Approve Refunds'}</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer hover:border-[#2563EB]/50">
                    <input
                      type="checkbox"
                      checked={canViewProfit}
                      onChange={(e) => setCanViewProfit(e.target.checked)}
                      className="accent-[#2563EB]"
                    />
                    <span>{isBn ? 'লাভ ও রেভিনিউ দেখা' : 'View Profit & Margin'}</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer hover:border-[#2563EB]/50">
                    <input
                      type="checkbox"
                      checked={canManageProducts}
                      onChange={(e) => setCanManageProducts(e.target.checked)}
                      className="accent-[#2563EB]"
                    />
                    <span>{isBn ? 'পণ্য ও স্টক ম্যানেজ' : 'Manage Products & Stock'}</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer hover:border-[#2563EB]/50">
                    <input
                      type="checkbox"
                      checked={canShowroomPOS}
                      onChange={(e) => setCanShowroomPOS(e.target.checked)}
                      className="accent-[#2563EB]"
                    />
                    <span>{isBn ? 'কাউন্টার POS বিলিং' : 'Showroom POS Billing'}</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer hover:border-[#2563EB]/50">
                    <input
                      type="checkbox"
                      checked={canCourierSend}
                      onChange={(e) => setCanCourierSend(e.target.checked)}
                      className="accent-[#2563EB]"
                    />
                    <span>{isBn ? 'কুরিয়ার ডিসপ্যাচ' : 'Dispatch to Courier'}</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer hover:border-[#2563EB]/50">
                    <input
                      type="checkbox"
                      checked={canExportData}
                      onChange={(e) => setCanExportData(e.target.checked)}
                      className="accent-[#2563EB]"
                    />
                    <span>{isBn ? 'CSV ও রিপোর্ট এক্সপোর্ট' : 'Export CSV & Reports'}</span>
                  </label>
                </div>
              </div>

              {/* Step 3B: Per-Staff Granular & Exchange RBAC Overrides (§25) */}
              {role !== 'Super Admin' && (
                <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--admin-text)]">
                      {isBn
                        ? `ব্যক্তিগত পারমিশন গ্রান্ট (${grantedPermissions.length} টি অতিরিক্ত অনুমোদিত)`
                        : `Per-Staff Granular RBAC Grants (${grantedPermissions.length} Extra Granted)`}
                    </span>
                    {grantedPermissions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setGrantedPermissions([])}
                        className="text-[11px] text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        {isBn ? 'ক্লিয়ার করুন' : 'Clear Grants'}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                    {[...ERP_GRANULAR_PERMISSION_KEYS, ...EXCHANGE_PERMISSION_KEYS].map((permKey) => {
                      const label = GRANULAR_PERMISSION_LABELS[permKey];
                      const checked = grantedPermissions.includes(permKey);
                      return (
                        <label
                          key={permKey}
                          className={`flex items-start gap-2 p-2 rounded-lg border text-[11px] cursor-pointer ${
                            checked
                              ? 'bg-[var(--admin-surface)] border-[#2563EB] text-[var(--admin-text)]'
                              : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleGrantedPermission(permKey)}
                            className="mt-0.5 accent-[#2563EB]"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold leading-snug">{isBn ? label.bn : label.en}</div>
                            <div className="text-[9px] font-mono opacity-75">{permKey}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 4: Sidebar Page Whitelist (if non-Super Admin) */}
              {role !== 'Super Admin' && (
                <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--admin-text)]">
                      {isBn
                        ? `সাইডবার পেজ অনুমোদন (${allowedPageIds.length === 0 ? 'সব ডিফল্ট পেজ' : `${allowedPageIds.length} টি নির্বাচিত`})`
                        : `Sidebar Page Whitelist (${allowedPageIds.length === 0 ? 'All Role Pages' : `${allowedPageIds.length} Selected`})`}
                    </span>
                    {allowedPageIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAllowedPageIds([])}
                        className="text-[11px] text-[#60A5FA] hover:underline cursor-pointer"
                      >
                        {isBn ? 'সব রিসেট করুন' : 'Reset to Role Default'}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
                    {MAIN_MENUS.map((menu) => (
                      <div key={menu.id} className="p-2.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                        <div className="text-[10px] font-bold text-[#60A5FA] uppercase">
                          {isBn ? menu.titleBn : menu.titleEn}
                        </div>
                        <div className="space-y-1">
                          {menu.pages.map((pg) => (
                            <label key={pg.id} className="flex items-center gap-1.5 text-[11px] text-[var(--admin-text)] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={allowedPageIds.includes(pg.id)}
                                onChange={() => toggleAllowedPage(pg.id)}
                                className="accent-[#2563EB]"
                              />
                              <span className="truncate">{isBn ? pg.titleBn : pg.titleEn}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 5: Manual Document Upload */}
              <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <span className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#60A5FA]" />
                  <span>{isBn ? 'আইডি ও চুক্তি ডকুমেন্ট সংযুক্তি' : 'ID & Agreement Documents'}</span>
                </span>

                <div className="flex flex-col sm:flex-row items-center gap-2">
                  <input
                    type="text"
                    value={newDocTitle}
                    onChange={(e) => setNewDocTitle(e.target.value)}
                    placeholder={isBn ? 'ডকুমেন্টের নাম লিখুন' : 'Document title (e.g. National ID Card)'}
                    className="flex-1 w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] outline-none"
                  />
                  <select
                    value={newDocType}
                    onChange={(e) => setNewDocType(e.target.value as MerchantDocument['type'])}
                    className="w-full sm:w-auto px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] outline-none"
                  >
                    <option value="NID/Passport">NID / Passport</option>
                    <option value="Trade License">Trade License</option>
                    <option value="Bank Cheque">Bank Document</option>
                    <option value="Other">Employee Contract</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddDocument}
                    className="w-full sm:w-auto px-3 py-1.5 rounded-lg font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-all flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isBn ? 'ডকুমেন্ট যোগ' : 'Attach Document'}</span>
                  </button>
                </div>

                {documents.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {documents.map((d) => (
                      <div
                        key={d.id}
                        className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] flex items-center gap-2 text-[11px]"
                      >
                        <FileText className="w-3 h-3 text-[#60A5FA]" />
                        <span>
                          {d.title} ({d.type})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveDocument(d.id)}
                          className="text-rose-400 hover:text-[var(--admin-text)] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] transition-colors cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors shadow-lg shadow-[#2563EB]/15 cursor-pointer"
                >
                  {editingId
                    ? isBn
                      ? 'পরিবর্তন সংরক্ষণ করুন'
                      : 'Save Changes'
                    : isBn
                    ? 'স্টাফ সংরক্ষণ করুন'
                    : 'Save Staff Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteMember && (
        <div
          className="fixed inset-0 z-50 bg-[#070B12]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteMember(null)}
        >
          <div
            className="w-full max-w-md p-5 rounded-2xl bg-[var(--admin-surface)] border border-rose-500/40 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <span>{isBn ? 'স্টাফ অ্যাকাউন্ট মুছে ফেলুন' : 'Remove Staff Account'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setConfirmDeleteMember(null)}
                className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--admin-text)]">
              {isBn
                ? `আপনি কি নিশ্চিত যে "${confirmDeleteMember.name}" অ্যাকাউন্টটি মুছে ফেলতে চান?`
                : `Are you sure you want to remove staff account "${confirmDeleteMember.name}"?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteMember(null)}
                className="px-3.5 py-2 rounded-xl text-xs bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  sounds.playBeep();
                  onDeleteStaff(confirmDeleteMember.id);
                  onNotify?.(
                    'info',
                    isBn ? `${confirmDeleteMember.name} মুছে ফেলা হয়েছে` : `${confirmDeleteMember.name} removed`
                  );
                  setConfirmDeleteMember(null);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
              >
                {isBn ? 'হ্যাঁ, মুছে ফেলুন' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Tab 1: Staff Members Table */}
      {activeTab === 'staffList' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-3 px-3 font-semibold">{isBn ? 'পদবী ও যোগাযোগ' : 'Role Desk & Contact'}</th>
                  <th className="py-3 px-3 font-semibold">{isBn ? 'রোল' : 'Assigned Role'}</th>
                  <th className="py-3 px-3 font-semibold">{isBn ? 'পাসওয়ার্ড ও বেতন' : 'Security & Salary'}</th>
                  <th className="py-3 px-3 font-semibold">{isBn ? 'অনুমতিসমূহ' : 'Granted Permissions'}</th>
                  <th className="py-3 px-3 font-semibold">{isBn ? 'স্ট্যাটাস ও সময়' : 'Status & Activity'}</th>
                  <th className="py-3 px-3 font-semibold text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {staff.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো স্টাফ অ্যাকাউন্ট পাওয়া যায়নি।' : 'No staff accounts found.'}
                    </td>
                  </tr>
                ) : (
                  staff.map((s) => {
                    const isSuperAdmin = s.role === 'Super Admin';
                    return (
                      <tr key={s.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[var(--admin-text)] text-sm">{s.name}</div>
                          <div className="text-[var(--admin-text-muted)] font-mono text-[11px] flex flex-wrap items-center gap-2 mt-0.5">
                            <span>{s.email}</span>
                            {s.phone && <span className="text-[var(--admin-soft-text)]">{s.phone}</span>}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full font-bold text-[11px] ${
                              isSuperAdmin
                                ? 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] border border-[var(--admin-border)]/40'
                                : s.role === 'Admin'
                                ? 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border border-[#2563EB]/40'
                                : s.role === 'Manager'
                                ? 'bg-[var(--admin-info-bg)] text-[var(--admin-info-text)] border border-[#3b82f6]/40'
                                : s.role === 'Showroom Staff'
                                ? 'bg-[var(--admin-warning-bg)] text-[#fbbf24] border border-[#d97706]/40'
                                : 'bg-[var(--admin-success-bg)] text-[#34d399] border border-[#10b981]/40'
                            }`}
                          >
                            {s.role}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-mono text-[11px] text-[var(--admin-text)] flex items-center gap-1.5">
                            <KeyRound className="w-3 h-3 text-[#60A5FA]" />
                            <span>••••••••</span>
                          </div>
                          <div className="text-[11px] text-emerald-300 font-mono tabular-nums mt-0.5">
                            ৳{(s.salaryAmount ?? 25000).toLocaleString()}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-[var(--admin-text)]">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {s.permissions?.canEditOrders && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] text-[10px]">
                                Edit Orders
                              </span>
                            )}
                            {s.permissions?.canApproveRefund && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)] text-[10px]">
                                Refunds
                              </span>
                            )}
                            {s.permissions?.canViewProfit && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--admin-info-bg)] text-[var(--admin-info-text)] text-[10px]">
                                Profit
                              </span>
                            )}
                            {s.permissions?.canShowroomPOS && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--admin-warning-bg)] text-[#fbbf24] text-[10px]">
                                POS
                              </span>
                            )}
                            {s.permissions?.canCourierSend && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--admin-info-bg)] text-[var(--admin-info-text)] text-[10px]">
                                Courier
                              </span>
                            )}
                            {s.permissions?.canDeleteOrders && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] text-[10px]">
                                Delete
                              </span>
                            )}
                            {s.allowedPageIds && s.allowedPageIds.length > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--admin-soft-bg)] text-[#60A5FA] text-[10px] font-mono">
                                {s.allowedPageIds.length} Pages
                              </span>
                            )}
                            {s.grantedPermissions && s.grantedPermissions.length > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-mono">
                                +{s.grantedPermissions.length} RBAC
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() => handleToggleQuickStatus(s)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                              s.status === 'Active'
                                ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] hover:bg-[var(--admin-success-bg)]'
                                : 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)]'
                            }`}
                            title={isBn ? 'স্ট্যাটাস পরিবর্তন করতে ক্লিক করুন' : 'Click to toggle Active/Inactive'}
                          >
                            <Power className="w-3 h-3" />
                            <span>{s.status}</span>
                          </button>
                          {(s.lastActiveAt || s.lastInactiveAt) && (
                            <div className="text-[10px] text-[var(--admin-text-muted)] font-mono mt-1">
                              {s.status === 'Active' ? s.lastActiveAt : s.lastInactiveAt}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(s)}
                              className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[#60A5FA] hover:bg-[var(--admin-soft-bg)] transition-colors cursor-pointer"
                              title={isBn ? 'এডিট' : 'Edit Staff & Permissions'}
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            {isSuperAdmin ? (
                              <span
                                className="p-1.5 rounded-lg text-[var(--admin-text-muted)] cursor-not-allowed inline-flex items-center"
                                title={isBn ? 'সুপার অ্যাডমিন মুছে ফেলা যাবে না' : 'Super Admin cannot be deleted'}
                              >
                                <Lock className="w-4 h-4" />
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteMember(s)}
                                className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)] transition-colors cursor-pointer"
                                title={isBn ? 'মুছুন' : 'Delete'}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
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
      )}

      {/* Main Tab 2: Real-time Staff Activity Logs & Admin Notifications */}
      {activeTab === 'activityLogs' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#60A5FA]" />
                <span>{isBn ? 'স্টাফ অ্যাক্টিভিটি ও অ্যাডমিন অ্যালার্ট লগ' : 'Live Staff Activity & Admin Alert Feed'}</span>
              </h3>
              <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                {isBn
                  ? 'স্টাফদের অর্ডার ও স্টক পরিবর্তনের তাৎক্ষণিক অডিট রেকর্ড'
                  : 'Real-time notifications triggered when staff update orders, products, or billing'}
              </p>
            </div>
            {onClearNotifications && (
              <button
                type="button"
                onClick={onClearNotifications}
                className="px-2.5 py-1 text-xs text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer"
              >
                {isBn ? 'সব ক্লিয়ার করুন' : 'Clear All'}
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {staffNotifications.length === 0 ? (
              <div className="py-10 text-center text-[var(--admin-text-muted)] text-xs">
                {isBn ? 'কোনো নতুন স্টাফ নোটিফিকেশন নেই।' : 'No recent staff activity alerts.'}
              </div>
            ) : (
              staffNotifications.map((notif) => (
                <div
                  key={notif.id}
                  className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-[#2563EB]/20 text-[#60A5FA] flex items-center justify-center font-bold shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-[var(--admin-text)] font-semibold flex flex-wrap items-center gap-2">
                        <span>{notif.staffName}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)]">
                          {notif.staffRole}
                        </span>
                        <span className="text-[var(--admin-text-muted)] font-normal">{notif.action}</span>
                      </div>
                      <div className="text-[11px] text-[var(--admin-text)] mt-0.5">{notif.target}</div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 text-[11px] text-[var(--admin-text-muted)] font-mono">
                    {notif.timestamp}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

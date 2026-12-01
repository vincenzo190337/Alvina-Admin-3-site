import React, { useEffect, useMemo, useState } from 'react';
import {
  AttendanceEntry,
  BusinessCategoryScope,
  HrActivityLog,
  HrCustomRoleRecord,
  HrEmployeeDocument,
  HrPerformanceReview,
  Language,
  LeaveRequestRecord,
  MerchantDocument,
  PayrollRecord,
  StaffActivityNotification,
  StaffMember,
} from '../types';
import { MAIN_MENUS } from '../app/navigation';
import {
  ERP_GRANULAR_PERMISSION_KEYS,
  EXCHANGE_PERMISSION_KEYS,
  GRANULAR_PERMISSION_LABELS,
} from '../services/permissions/permissionsService';
import {
  BUSINESS_CATEGORY_SCOPES,
  exportRowsToCsv,
} from '../utils/businessCategory';
import { sounds } from '../utils/soundEffects';
import {
  AlertTriangle,
  Bell,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit2,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  LayoutGrid,
  List,
  Lock,
  Mail,
  Phone,
  Plus,
  Power,
  Printer,
  Search,
  Send,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';

interface StaffViewProps {
  staff: StaffMember[];
  onSaveStaff: (member: StaffMember) => void;
  onDeleteStaff: (id: number) => void;
  staffNotifications?: StaffActivityNotification[];
  onClearNotifications?: () => void;
  attendanceRecords?: AttendanceEntry[];
  leaveRequests?: LeaveRequestRecord[];
  payrollRecords?: PayrollRecord[];
  performanceReviews?: HrPerformanceReview[];
  hrEmployeeDocuments?: HrEmployeeDocument[];
  hrActivityLogs?: HrActivityLog[];
  hrCustomRoles?: HrCustomRoleRecord[];
  onStaffStatusTransition?: (payload: {
    staffIds: number[];
    targetStatus: 'Active' | 'Inactive';
    reason: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onResetStaffPassword?: (payload: {
    staffId: number;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  initialOpenAdd?: boolean;
  lang?: Language;
}

const DEACTIVATION_REASONS = [
  'Resigned',
  'Terminated',
  'Temporary Suspension',
  'Long-term Inactive',
  'Duplicate Account',
  'Other',
] as const;

const isProtectedExecutive = (role: string) =>
  role === 'Founder' || role === 'Super Admin';

export const StaffView: React.FC<StaffViewProps> = ({
  staff,
  onSaveStaff,
  onDeleteStaff,
  staffNotifications = [],
  onClearNotifications,
  attendanceRecords = [],
  leaveRequests = [],
  payrollRecords = [],
  performanceReviews = [],
  hrEmployeeDocuments = [],
  hrActivityLogs = [],
  hrCustomRoles = [],
  onStaffStatusTransition,
  onResetStaffPassword,
  onNotify,
  initialOpenAdd = false,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';

  const [activeTab, setActiveTab] = useState<'staffList' | 'activityLogs'>('staffList');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  // Directory filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [empTypeFilter, setEmpTypeFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState<BusinessCategoryScope>('All');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(initialOpenAdd);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteMember, setConfirmDeleteMember] = useState<StaffMember | null>(null);
  const [profileMember, setProfileMember] = useState<StaffMember | null>(null);
  const [profileTab, setProfileTab] = useState<
    | 'personal'
    | 'employment'
    | 'access'
    | 'attendance'
    | 'leave'
    | 'payroll'
    | 'performance'
    | 'documents'
    | 'activity'
  >('personal');
  const [permPreviewMember, setPermPreviewMember] = useState<StaffMember | null>(null);

  // Reset Password Modal
  const [resetPwdMember, setResetPwdMember] = useState<StaffMember | null>(null);
  const [newPwd, setNewPwd] = useState('');
  const [confirmNewPwd, setConfirmNewPwd] = useState('');
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);

  // Status Transition (Activate / Deactivate) Modal
  const [statusModalPayload, setStatusModalPayload] = useState<{
    staffIds: number[];
    targetStatus: 'Active' | 'Inactive';
    label: string;
  } | null>(null);
  const [reasonPreset, setReasonPreset] =
    useState<(typeof DEACTIVATION_REASONS)[number]>('Resigned');
  const [reasonNote, setReasonNote] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);

  // Add/Edit Form Fields
  const [employeeId, setEmployeeId] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<StaffMember['role']>('Staff');
  const [customRoleName, setCustomRoleName] = useState('');
  const [department, setDepartment] = useState('Operations');
  const [designation, setDesignation] = useState('Executive');
  const [employmentType, setEmploymentType] =
    useState<NonNullable<StaffMember['employmentType']>>('Full Time');
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().slice(0, 10));
  const [workLocation, setWorkLocation] = useState('Dhaka Flagship Showroom');
  const [reportingManager, setReportingManager] = useState('');
  const [businessCategory, setBusinessCategory] =
    useState<BusinessCategoryScope>('All');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<StaffMember['gender']>('');
  const [nidNumber, setNidNumber] = useState('');
  const [presentAddress, setPresentAddress] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');
  const [emergencyRelation, setEmergencyRelation] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [salaryAmount, setSalaryAmount] = useState<number>(25000);
  const [isVerified, setIsVerified] = useState(true);
  const [verificationCode, setVerificationCode] = useState('');
  const [codeSentMessage, setCodeSentMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Granular Action Flags
  const [canEditOrders, setCanEditOrders] = useState(true);
  const [canDeleteOrders, setCanDeleteOrders] = useState(false);
  const [canApproveRefund, setCanApproveRefund] = useState(false);
  const [canViewProfit, setCanViewProfit] = useState(false);
  const [canManageProducts, setCanManageProducts] = useState(true);
  const [canShowroomPOS, setCanShowroomPOS] = useState(false);
  const [canCourierSend, setCanCourierSend] = useState(true);
  const [canExportData, setCanExportData] = useState(false);

  // Per-staff sidebar whitelist & RBAC keys
  const [allowedPageIds, setAllowedPageIds] = useState<string[]>([]);
  const [grantedPermissions, setGrantedPermissions] = useState<string[]>([]);

  // Documents
  const [documents, setDocuments] = useState<MerchantDocument[]>([]);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocType, setNewDocType] =
    useState<MerchantDocument['type']>('NID/Passport');

  useEffect(() => {
    if (initialOpenAdd) openAdd();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOpenAdd]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (confirmDeleteMember) setConfirmDeleteMember(null);
      else if (resetPwdMember) setResetPwdMember(null);
      else if (statusModalPayload) setStatusModalPayload(null);
      else if (permPreviewMember) setPermPreviewMember(null);
      else if (profileMember) setProfileMember(null);
      else if (isFormOpen) setIsFormOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    confirmDeleteMember,
    resetPwdMember,
    statusModalPayload,
    permPreviewMember,
    profileMember,
    isFormOpen,
  ]);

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
      id: 'HR Manager',
      label: isBn ? 'এইচআর ম্যানেজার' : 'HR Manager (People & Payroll)',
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
    { id: 'Customer Support Executive', label: isBn ? 'কাস্টমার সাপোর্ট' : 'Customer Support Executive' },
    { id: 'Marketing & Growth', label: isBn ? 'মার্কেটিং ও গ্রোথ' : 'Marketing & Growth' },
    { id: 'Accounts Manager', label: isBn ? 'অ্যাকাউন্টস ম্যানেজার' : 'Accounts Manager' },
    { id: 'Merchant', label: isBn ? 'মার্চেন্ট ও আউটলেট' : 'Merchant & Outlet Owner' },
  ];

  const applyDefaultRolePermissions = (selectedRole: StaffMember['role']) => {
    setRole(selectedRole);
    setCustomRoleName('');
    if (selectedRole === 'Super Admin' || selectedRole === 'Admin' || selectedRole === 'Founder') {
      setCanEditOrders(true);
      setCanDeleteOrders(true);
      setCanApproveRefund(true);
      setCanViewProfit(true);
      setCanManageProducts(true);
      setCanShowroomPOS(true);
      setCanCourierSend(true);
      setCanExportData(true);
    } else if (selectedRole === 'Manager' || selectedRole === 'HR Manager') {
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

  const applyCustomRole = (custom: HrCustomRoleRecord) => {
    setRole('Custom Role');
    setCustomRoleName(custom.name);
    setGrantedPermissions([...custom.granularPermissions]);
  };

  const openAdd = () => {
    setEditingId(null);
    setEmployeeId(`EMP-${String(staff.length + 101).padStart(3, '0')}`);
    setName('');
    setEmail('');
    setPhone('');
    setPassword('');
    setShowPassword(false);
    applyDefaultRolePermissions('Staff');
    setDepartment('Operations');
    setDesignation('Staff Executive');
    setEmploymentType('Full Time');
    setJoiningDate(new Date().toISOString().slice(0, 10));
    setWorkLocation('Dhaka Flagship Showroom');
    setReportingManager('');
    setBusinessCategory('All');
    setDateOfBirth('');
    setGender('');
    setNidNumber('');
    setPresentAddress('');
    setPermanentAddress('');
    setEmergencyContactName('');
    setEmergencyContactPhone('');
    setEmergencyRelation('');
    setInternalNotes('');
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
    setEmployeeId(s.employeeId || `EMP-${String(s.id).slice(-4)}`);
    setName(s.name);
    setEmail(s.email);
    setPhone(s.phone || '');
    // SECURITY: Never load/prefill plaintext password on edit
    setPassword('');
    setShowPassword(false);
    setRole(s.role);
    setCustomRoleName(s.customRoleName || '');
    setDepartment(s.department || 'Operations');
    setDesignation(s.designation || s.role);
    setEmploymentType(s.employmentType || 'Full Time');
    setJoiningDate(s.joiningDate || '');
    setWorkLocation(s.workLocation || '');
    setReportingManager(s.reportingManager || '');
    setBusinessCategory(s.businessCategory || 'All');
    setDateOfBirth(s.dateOfBirth || '');
    setGender(s.gender || '');
    setNidNumber(s.nidNumber || '');
    setPresentAddress(s.presentAddress || '');
    setPermanentAddress(s.permanentAddress || '');
    setEmergencyContactName(s.emergencyContactName || '');
    setEmergencyContactPhone(s.emergencyContactPhone || '');
    setEmergencyRelation(s.emergencyRelation || '');
    setInternalNotes(s.internalNotes || '');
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

  const openStatusTransitionModal = (
    targets: StaffMember[],
    targetStatus: 'Active' | 'Inactive'
  ) => {
    const allowed =
      targetStatus === 'Inactive'
        ? targets.filter((t) => !isProtectedExecutive(t.role))
        : targets;
    if (allowed.length === 0) {
      onNotify?.(
        'warning',
        isBn
          ? 'Founder বা Super Admin অ্যাকাউন্ট নিষ্ক্রিয় করা যাবে না।'
          : 'Founder & Super Admin accounts cannot be deactivated.'
      );
      return;
    }
    setReasonPreset(targetStatus === 'Inactive' ? 'Resigned' : 'Other');
    setReasonNote('');
    setStatusModalPayload({
      staffIds: allowed.map((t) => t.id),
      targetStatus,
      label:
        allowed.length === 1
          ? allowed[0].name
          : `${allowed.length} staff member(s)`,
    });
  };

  const handleConfirmStatusTransition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalPayload) return;
    const finalReason =
      statusModalPayload.targetStatus === 'Inactive'
        ? reasonNote.trim()
          ? `${reasonPreset}: ${reasonNote.trim()}`
          : reasonPreset
        : reasonNote.trim() || 'Account reactivated by Admin';

    setStatusSaving(true);
    try {
      if (onStaffStatusTransition) {
        const res = await onStaffStatusTransition({
          staffIds: statusModalPayload.staffIds,
          targetStatus: statusModalPayload.targetStatus,
          reason: finalReason,
        });
        if (!res.ok) {
          onNotify?.('error', res.error || 'Failed to update staff status.');
          return;
        }
      } else {
        const nowIso = new Date().toISOString();
        statusModalPayload.staffIds.forEach((sid) => {
          const m = staff.find((s) => s.id === sid);
          if (!m) return;
          onSaveStaff({
            ...m,
            status: statusModalPayload.targetStatus,
            isActiveStatus: statusModalPayload.targetStatus === 'Active',
            deactivationReason:
              statusModalPayload.targetStatus === 'Inactive' ? finalReason : undefined,
            deactivatedAt:
              statusModalPayload.targetStatus === 'Inactive' ? nowIso : m.deactivatedAt,
            activatedAt:
              statusModalPayload.targetStatus === 'Active' ? nowIso : m.activatedAt,
            lastActiveAt:
              statusModalPayload.targetStatus === 'Active' ? nowIso : m.lastActiveAt,
            lastInactiveAt:
              statusModalPayload.targetStatus === 'Inactive' ? nowIso : m.lastInactiveAt,
          });
        });
      }
      sounds.playBeep();
      onNotify?.(
        'success',
        `${statusModalPayload.label} marked ${statusModalPayload.targetStatus}.`
      );
      setSelectedIds([]);
      setStatusModalPayload(null);
    } finally {
      setStatusSaving(false);
    }
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPwdMember) return;
    if (newPwd.trim().length < 6) {
      onNotify?.(
        'error',
        isBn ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' : 'Password must be at least 6 characters.'
      );
      return;
    }
    if (newPwd !== confirmNewPwd) {
      onNotify?.(
        'error',
        isBn ? 'দুটি পাসওয়ার্ড মেলেনি।' : 'Passwords do not match.'
      );
      return;
    }

    setPwdSaving(true);
    try {
      if (onResetStaffPassword) {
        const res = await onResetStaffPassword({
          staffId: resetPwdMember.id,
          newPassword: newPwd.trim(),
        });
        if (!res.ok) {
          onNotify?.('error', res.error || 'Failed to reset password.');
          return;
        }
      } else {
        onSaveStaff({ ...resetPwdMember, password: newPwd.trim() });
      }
      sounds.playCashRegister();
      onNotify?.(
        'success',
        isBn
          ? `${resetPwdMember.name}-এর পাসওয়ার্ড রিসেট হয়েছে`
          : `Password reset for ${resetPwdMember.name}.`
      );
      setResetPwdMember(null);
      setNewPwd('');
      setConfirmNewPwd('');
    } finally {
      setPwdSaving(false);
    }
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
      setFormError(
        isBn ? 'স্টাফের নাম ও ইমেইল আবশ্যক।' : 'Staff display name and email are required.'
      );
      return;
    }
    if (!editingId && password.trim().length < 6) {
      setFormError(
        isBn
          ? 'নতুন স্টাফের জন্য কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।'
          : 'Initial login password must be at least 6 characters.'
      );
      return;
    }
    setFormError(null);

    const existing = staff.find((s) => s.id === editingId);
    const nowIso = new Date().toISOString();
    const safeStatus: 'Active' | 'Inactive' =
      existing && isProtectedExecutive(existing.role) ? 'Active' : status;

    const member: StaffMember = {
      id: editingId ? editingId : Date.now(),
      employeeId: employeeId.trim() || existing?.employeeId || `EMP-${String(Date.now()).slice(-4)}`,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      // Keep existing stored password untouched during edits unless explicitly changed via Reset Password modal
      password: editingId ? existing?.password : password.trim(),
      role,
      customRoleName: role === 'Custom Role' ? customRoleName.trim() || undefined : undefined,
      department: department.trim() || 'Operations',
      designation: designation.trim() || role,
      employmentType,
      joiningDate: joiningDate || undefined,
      workLocation: workLocation.trim() || undefined,
      reportingManager: reportingManager.trim() || undefined,
      businessCategory,
      dateOfBirth: dateOfBirth || undefined,
      gender: gender || undefined,
      nidNumber: nidNumber.trim() || undefined,
      presentAddress: presentAddress.trim() || undefined,
      permanentAddress: permanentAddress.trim() || undefined,
      emergencyContactName: emergencyContactName.trim() || undefined,
      emergencyContactPhone: emergencyContactPhone.trim() || undefined,
      emergencyRelation: emergencyRelation.trim() || undefined,
      internalNotes: internalNotes.trim() || undefined,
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
      status: safeStatus,
      isActiveStatus: safeStatus === 'Active',
      lastActiveAt:
        safeStatus === 'Active' ? existing?.lastActiveAt || nowIso : existing?.lastActiveAt,
      lastInactiveAt:
        safeStatus === 'Inactive' ? existing?.lastInactiveAt || nowIso : existing?.lastInactiveAt,
      allowedPageIds,
      grantedPermissions,
      isVerified,
      verificationCode,
      documents,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    sounds.playCashRegister();
    onSaveStaff(member);
    onNotify?.(
      'success',
      isBn ? `${member.name} সংরক্ষণ করা হয়েছে` : `${member.name} saved successfully`
    );
    setIsFormOpen(false);
  };

  // Unique departments & roles for filters
  const departments = useMemo(() => {
    const set = new Set<string>(['Operations', 'Sales & POS', 'Inventory', 'Finance', 'HR', 'Beauty Parlour']);
    staff.forEach((s) => s.department && set.add(s.department));
    return Array.from(set);
  }, [staff]);

  const roleOptions = useMemo(() => {
    const set = new Set<string>();
    staff.forEach((s) => set.add(s.role));
    return Array.from(set);
  }, [staff]);

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((s) => {
      if (roleFilter !== 'All' && s.role !== roleFilter) return false;
      if (deptFilter !== 'All' && (s.department || 'Operations') !== deptFilter) return false;
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (empTypeFilter !== 'All' && (s.employmentType || 'Full Time') !== empTypeFilter) return false;
      if (categoryFilter !== 'All' && (s.businessCategory || 'All') !== categoryFilter) return false;
      if (q) {
        const hit =
          s.name.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          (s.phone || '').toLowerCase().includes(q) ||
          (s.employeeId || '').toLowerCase().includes(q) ||
          (s.designation || '').toLowerCase().includes(q) ||
          s.role.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [staff, search, roleFilter, deptFilter, statusFilter, empTypeFilter, categoryFilter]);

  const kpis = useMemo(() => {
    const total = staff.length;
    const active = staff.filter((s) => s.status === 'Active').length;
    const inactive = staff.filter((s) => s.status === 'Inactive').length;
    const verified = staff.filter((s) => s.isVerified !== false).length;
    return { total, active, inactive, verified };
  }, [staff]);

  const allSelectedOnPage =
    filteredStaff.length > 0 && filteredStaff.every((s) => selectedIds.includes(s.id));

  const toggleSelectAll = () => {
    if (allSelectedOnPage) setSelectedIds([]);
    else setSelectedIds(filteredStaff.map((s) => s.id));
  };

  const toggleSelectOne = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleExportStaffCsv = (subset: StaffMember[]) => {
    exportRowsToCsv(
      `alvina-staff-directory-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Employee ID',
        'Name',
        'Email',
        'Phone',
        'Role',
        'Department',
        'Designation',
        'Employment Type',
        'Business Category',
        'Salary',
        'Status',
        'Joining Date',
      ],
      subset.map((s) => [
        s.employeeId || `STF-${s.id}`,
        s.name,
        s.email,
        s.phone || '',
        s.customRoleName || s.role,
        s.department || 'Operations',
        s.designation || s.role,
        s.employmentType || 'Full Time',
        s.businessCategory || 'All',
        s.salaryAmount ?? 25000,
        s.status,
        s.joiningDate || '',
      ])
    );
    onNotify?.('success', isBn ? 'স্টাফ তালিকা CSV এক্সপোর্ট হয়েছে' : 'Staff directory exported.');
  };

  const unreadCount = staffNotifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#2563EB]" />
            <h2 className="text-base font-bold text-[var(--admin-text)]">
              {isBn ? 'স্টাফ ডিরেক্টরি ও প্রোফাইল ম্যানেজমেন্ট' : 'Staff Directory & Access Control'}
            </h2>
          </div>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'কর্মীদের প্রোফাইল, বিভাগ, রোল পারমিশন, নিরাপদ পাসওয়ার্ড রিসেট এবং সফট স্ট্যাটাস ম্যানেজমেন্ট'
              : 'Manage employee profiles, departments, RBAC permissions, password resets, and audited activation'}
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
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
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
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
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
            onClick={() => handleExportStaffCsv(filteredStaff)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>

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

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: isBn ? 'মোট স্টাফ' : 'Total Staff', val: kpis.total, icon: Users, tone: 'text-[#2563EB]' },
          { label: isBn ? 'সক্রিয় কর্মী' : 'Active Staff', val: kpis.active, icon: UserCheck, tone: 'text-emerald-500' },
          { label: isBn ? 'নিষ্ক্রিয় / বিরতি' : 'Inactive Staff', val: kpis.inactive, icon: UserX, tone: 'text-rose-500' },
          { label: isBn ? 'ভেরিফায়েড অ্যাকাউন্ট' : 'Verified Profiles', val: kpis.verified, icon: ShieldCheck, tone: 'text-sky-500' },
        ].map((card) => (
          <div
            key={card.label}
            className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between"
          >
            <div>
              <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase">
                {card.label}
              </div>
              <div className={`text-2xl font-bold font-mono tabular-nums mt-1 ${card.tone}`}>
                {card.val}
              </div>
            </div>
            <card.icon className={`w-6 h-6 ${card.tone} opacity-75`} />
          </div>
        ))}
      </div>

      {activeTab === 'staffList' && (
        <>
          {/* Filters & View Mode Toolbar */}
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
              <div className="relative lg:col-span-2">
                <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isBn ? 'নাম, আইডি, ইমেইল বা ফোন খুঁজুন...' : 'Search name, ID, email, phone...'}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="All">Role: All</option>
                {roleOptions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="All">Dept: All</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Active' | 'Inactive')}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="All">Status: All</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <select
                value={empTypeFilter}
                onChange={(e) => setEmpTypeFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="All">Type: All</option>
                <option value="Full Time">Full Time</option>
                <option value="Part Time">Part Time</option>
                <option value="Contract">Contract</option>
                <option value="Intern">Intern</option>
                <option value="Temporary">Temporary</option>
              </select>
              <div className="flex items-center gap-1.5">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as BusinessCategoryScope)}
                  className="flex-1 px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {BUSINESS_CATEGORY_SCOPES.map((sc) => (
                    <option key={sc} value={sc}>
                      {sc}
                    </option>
                  ))}
                </select>
                <div className="flex items-center bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      viewMode === 'list' ? 'bg-[#2563EB] text-white' : 'text-[var(--admin-text-muted)]'
                    }`}
                    title="List View"
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      viewMode === 'grid' ? 'bg-[#2563EB] text-white' : 'text-[var(--admin-text-muted)]'
                    }`}
                    title="Grid View"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {selectedIds.length > 0 && (
              <div className="p-2.5 rounded-xl bg-[#2563EB]/10 border border-[#2563EB]/30 flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#2563EB]">
                  {selectedIds.length} staff selected
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openStatusTransitionModal(
                        staff.filter((s) => selectedIds.includes(s.id)),
                        'Active'
                      )
                    }
                    className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                  >
                    Bulk Activate
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openStatusTransitionModal(
                        staff.filter((s) => selectedIds.includes(s.id)),
                        'Inactive'
                      )
                    }
                    className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                  >
                    Bulk Deactivate
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleExportStaffCsv(staff.filter((s) => selectedIds.includes(s.id)))
                    }
                    className="px-3 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer"
                  >
                    Export Selected
                  </button>
                </div>
              </div>
            )}
          </div>

          {viewMode === 'list' ? (
            <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)] uppercase text-[10px]">
                      <th className="py-3 px-3 w-8">
                        <input
                          type="checkbox"
                          checked={allSelectedOnPage}
                          onChange={toggleSelectAll}
                          className="accent-[#2563EB]"
                        />
                      </th>
                      <th className="py-3 px-3 font-semibold">{isBn ? 'কর্মী ও যোগাযোগ' : 'Employee & Contact'}</th>
                      <th className="py-3 px-3 font-semibold">{isBn ? 'বিভাগ ও রোল' : 'Dept & Role'}</th>
                      <th className="py-3 px-3 font-semibold">{isBn ? 'ডিভিশন ও বেতন' : 'Division & Salary'}</th>
                      <th className="py-3 px-3 font-semibold">{isBn ? 'অনুমতি' : 'Access'}</th>
                      <th className="py-3 px-3 font-semibold">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                      <th className="py-3 px-3 font-semibold text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {filteredStaff.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-[var(--admin-text-muted)]">
                          {isBn ? 'কোনো স্টাফ অ্যাকাউন্ট পাওয়া যায়নি।' : 'No matching staff accounts found.'}
                        </td>
                      </tr>
                    ) : (
                      filteredStaff.map((s) => {
                        const protectedExec = isProtectedExecutive(s.role);
                        return (
                          <tr key={s.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                            <td className="py-3 px-3">
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(s.id)}
                                onChange={() => toggleSelectOne(s.id)}
                                className="accent-[#2563EB]"
                              />
                            </td>
                            <td className="py-3 px-3">
                              <button
                                type="button"
                                onClick={() => {
                                  setProfileMember(s);
                                  setProfileTab('personal');
                                }}
                                className="font-bold text-[var(--admin-text)] hover:text-[#2563EB] text-sm text-left cursor-pointer"
                              >
                                {s.name}
                              </button>
                              <div className="text-[11px] font-mono text-[var(--admin-text-muted)] flex flex-wrap items-center gap-2 mt-0.5">
                                <span className="font-bold text-[#2563EB]">
                                  {s.employeeId || `EMP-${String(s.id).slice(-4)}`}
                                </span>
                                <span>{s.email}</span>
                                {s.phone && <span>{s.phone}</span>}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-semibold text-[var(--admin-text)]">
                                {s.department || 'Operations'}
                              </div>
                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                <span
                                  className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${
                                    protectedExec
                                      ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                                      : 'bg-[#2563EB]/10 text-[#2563EB] border-[#2563EB]/30'
                                  }`}
                                >
                                  {s.customRoleName || s.role}
                                </span>
                                <span className="text-[10px] text-[var(--admin-text-muted)]">
                                  {s.employmentType || 'Full Time'}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <div className="text-[11px] font-semibold">
                                {s.businessCategory || 'All'}
                              </div>
                              <div className="text-[11px] text-emerald-500 font-mono tabular-nums mt-0.5 font-bold">
                                ৳{(s.salaryAmount ?? 25000).toLocaleString()}
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <button
                                type="button"
                                onClick={() => setPermPreviewMember(s)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:border-[#2563EB] text-[11px] font-semibold cursor-pointer"
                              >
                                <Shield className="w-3 h-3 text-[#2563EB]" />
                                <span>
                                  {(s.grantedPermissions?.length || 0) > 0
                                    ? `+${s.grantedPermissions?.length} RBAC`
                                    : 'Role Default'}
                                </span>
                              </button>
                            </td>
                            <td className="py-3 px-3">
                              <button
                                type="button"
                                disabled={protectedExec}
                                onClick={() =>
                                  openStatusTransitionModal(
                                    [s],
                                    s.status === 'Active' ? 'Inactive' : 'Active'
                                  )
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                                  protectedExec ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'
                                } ${
                                  s.status === 'Active'
                                    ? 'bg-emerald-500/15 text-emerald-500'
                                    : 'bg-rose-500/15 text-rose-500'
                                }`}
                                title={
                                  protectedExec
                                    ? 'Executive account protected'
                                    : 'Click to Activate/Deactivate with reason'
                                }
                              >
                                <Power className="w-3 h-3" />
                                <span>{s.status}</span>
                              </button>
                              {s.status === 'Inactive' && s.deactivationReason && (
                                <div className="text-[10px] text-rose-400 mt-0.5 truncate max-w-[140px]">
                                  {s.deactivationReason}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setProfileMember(s);
                                    setProfileTab('personal');
                                  }}
                                  className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:text-[#2563EB] cursor-pointer"
                                  title="View Full Profile"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEdit(s)}
                                  className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:text-[#2563EB] cursor-pointer"
                                  title="Edit Staff"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setResetPwdMember(s);
                                    setNewPwd('');
                                    setConfirmNewPwd('');
                                  }}
                                  className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:text-amber-500 cursor-pointer"
                                  title="Reset Password"
                                >
                                  <KeyRound className="w-3.5 h-3.5" />
                                </button>
                                {protectedExec ? (
                                  <span
                                    className="p-1.5 rounded-lg text-[var(--admin-text-muted)] cursor-not-allowed"
                                    title="Protected Executive"
                                  >
                                    <Lock className="w-3.5 h-3.5" />
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteMember(s)}
                                    className="p-1.5 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-rose-500 cursor-pointer"
                                    title="Remove (Archive preferred via Deactivate)"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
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
          ) : (
            /* Grid View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredStaff.map((s) => {
                const protectedExec = isProtectedExecutive(s.role);
                return (
                  <div
                    key={s.id}
                    className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-mono font-bold text-[#2563EB]">
                          {s.employeeId || `EMP-${String(s.id).slice(-4)}`} · {s.businessCategory || 'All'}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMember(s);
                            setProfileTab('personal');
                          }}
                          className="text-sm font-bold text-[var(--admin-text)] hover:text-[#2563EB] cursor-pointer text-left"
                        >
                          {s.name}
                        </button>
                        <div className="text-[11px] text-[var(--admin-text-muted)]">
                          {s.designation || s.role} · {s.department || 'Operations'}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.status === 'Active'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-rose-500/15 text-rose-500'
                        }`}
                      >
                        {s.status}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] space-y-1 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--admin-text-muted)]">Role</span>
                        <span className="font-bold">{s.customRoleName || s.role}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--admin-text-muted)]">Email</span>
                        <span className="font-mono">{s.email}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--admin-text-muted)]">Salary</span>
                        <span className="font-mono font-bold text-emerald-500">
                          ৳{(s.salaryAmount ?? 25000).toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMember(s);
                          setProfileTab('personal');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#2563EB]/10 text-[#2563EB] font-bold cursor-pointer"
                      >
                        Full Profile
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetPwdMember(s);
                            setNewPwd('');
                            setConfirmNewPwd('');
                          }}
                          className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        {!protectedExec && (
                          <button
                            type="button"
                            onClick={() =>
                              openStatusTransitionModal(
                                [s],
                                s.status === 'Active' ? 'Inactive' : 'Active'
                              )
                            }
                            className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Activity Alerts Tab */}
      {activeTab === 'activityLogs' && (
        <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#2563EB]" />
                <span>
                  {isBn
                    ? 'স্টাফ অ্যাক্টিভিটি ও অ্যাডমিন অ্যালার্ট লগ'
                    : 'Live Staff Activity & Admin Alert Feed'}
                </span>
              </h3>
            </div>
            {onClearNotifications && (
              <button
                type="button"
                onClick={onClearNotifications}
                className="px-2.5 py-1 text-xs rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer"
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
                    <div className="w-7 h-7 rounded-lg bg-[#2563EB]/20 text-[#2563EB] flex items-center justify-center shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="font-semibold flex flex-wrap items-center gap-2">
                        <span>{notif.staffName}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--admin-surface)]">
                          {notif.staffRole}
                        </span>
                        <span className="text-[var(--admin-text-muted)] font-normal">
                          {notif.action}
                        </span>
                      </div>
                      <div className="text-[11px] mt-0.5">{notif.target}</div>
                    </div>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                    {notif.timestamp}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Staff Add/Edit Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsFormOpen(false)}
        >
          <div
            className="w-full max-w-4xl my-6 p-5 sm:p-6 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#2563EB]" />
                <h3 className="text-base font-bold text-[var(--admin-text)]">
                  {editingId
                    ? isBn
                      ? 'স্টাফ প্রোফাইল ও পারমিশন এডিট'
                      : 'Edit Staff Profile & Permissions'
                    : isBn
                    ? 'নতুন স্টাফ অ্যাকাউন্ট তৈরি'
                    : 'Add New Staff Member'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-lg text-[var(--admin-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-500 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Personal & Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Employee ID</label>
                  <input
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    placeholder="EMP-101"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Full / Desk Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Nusrat Jahan"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Email Address *</label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="staff@alvina.com.bd"
                      className="w-full pl-8 pr-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl"
                    />
                  </div>
                </div>
                <div>
                  <label className="block mb-1 font-medium">Phone Number</label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full pl-8 pr-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Employment Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Department</label>
                  <input
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Operations / Sales / HR"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Designation</label>
                  <input
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="Senior Executive"
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Employment Type</label>
                  <select
                    value={employmentType}
                    onChange={(e) =>
                      setEmploymentType(
                        e.target.value as NonNullable<StaffMember['employmentType']>
                      )
                    }
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl"
                  >
                    <option value="Full Time">Full Time</option>
                    <option value="Part Time">Part Time</option>
                    <option value="Contract">Contract</option>
                    <option value="Intern">Intern</option>
                    <option value="Temporary">Temporary</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">Business Division</label>
                  <select
                    value={businessCategory}
                    onChange={(e) => setBusinessCategory(e.target.value as BusinessCategoryScope)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl"
                  >
                    {BUSINESS_CATEGORY_SCOPES.map((sc) => (
                      <option key={sc} value={sc}>
                        {sc}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">Joining Date</label>
                  <input
                    type="date"
                    value={joiningDate}
                    onChange={(e) => setJoiningDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Work Location / Branch</label>
                  <input
                    value={workLocation}
                    onChange={(e) => setWorkLocation(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Reporting Manager</label>
                  <input
                    value={reportingManager}
                    onChange={(e) => setReportingManager(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Monthly Base Salary (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={salaryAmount}
                    onChange={(e) => setSalaryAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono"
                  />
                </div>
              </div>

              {/* Password (Create only) or Secure Reset Trigger (Edit only) */}
              {!editingId ? (
                <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <div>
                    <label className="block mb-1 font-semibold">Initial Login Password *</label>
                    <div className="relative">
                      <KeyRound className="w-3.5 h-3.5 text-[#2563EB] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full pl-8 pr-8 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)]">
                    Passkey is stored securely without exposing plaintext passwords after creation.
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
                  <span className="text-[11px] text-[var(--admin-text-muted)] flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#2563EB]" />
                    Existing password is hidden for security.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const target = staff.find((x) => x.id === editingId);
                      if (target) {
                        setResetPwdMember(target);
                        setNewPwd('');
                        setConfirmNewPwd('');
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-500 font-bold cursor-pointer"
                  >
                    Reset Password
                  </button>
                </div>
              )}

              {/* Personal & Emergency Optional Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block mb-1 text-[var(--admin-text-muted)]">NID / Passport</label>
                  <input
                    value={nidNumber}
                    onChange={(e) => setNidNumber(e.target.value)}
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-[var(--admin-text-muted)]">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as StaffMember['gender'])}
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl"
                  >
                    <option value="">Unspecified</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 text-[var(--admin-text-muted)]">Emergency Contact</label>
                  <input
                    value={emergencyContactName}
                    onChange={(e) => setEmergencyContactName(e.target.value)}
                    placeholder="Name"
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-[var(--admin-text-muted)]">Emergency Phone</label>
                  <input
                    value={emergencyContactPhone}
                    onChange={(e) => setEmergencyContactPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl font-mono"
                  />
                </div>
              </div>

              {/* Role Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block mb-1.5 font-medium">Primary Roles</label>
                  <div className="grid grid-cols-1 gap-1.5">
                    {coreRoles.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => applyDefaultRolePermissions(r.id as StaffMember['role'])}
                        className={`p-2 rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                          role === r.id
                            ? 'bg-[var(--admin-surface-alt)] border-[#2563EB] font-bold'
                            : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'
                        }`}
                      >
                        <span>{r.label}</span>
                        {role === r.id && <Check className="w-4 h-4 text-[#2563EB]" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block mb-1.5 font-medium">Specialized Roles</label>
                    <select
                      value={optionalRoles.some((o) => o.id === role) ? role : ''}
                      onChange={(e) => {
                        if (e.target.value)
                          applyDefaultRolePermissions(e.target.value as StaffMember['role']);
                      }}
                      className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl"
                    >
                      <option value="">-- Select Specialized Role --</option>
                      {optionalRoles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {hrCustomRoles.length > 0 && (
                    <div>
                      <label className="block mb-1.5 font-medium">Custom Created Roles</label>
                      <select
                        value={role === 'Custom Role' ? customRoleName : ''}
                        onChange={(e) => {
                          const found = hrCustomRoles.find((cr) => cr.name === e.target.value);
                          if (found) applyCustomRole(found);
                        }}
                        className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl"
                      >
                        <option value="">-- Apply Custom Role Template --</option>
                        {hrCustomRoles.map((cr) => (
                          <option key={cr.id} value={cr.name}>
                            {cr.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold">Account Status:</span>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as 'Active' | 'Inactive')}
                        disabled={Boolean(editingId && isProtectedExecutive(role))}
                        className="px-2.5 py-1 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg"
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>

                    <div className="pt-2 border-t border-[var(--admin-border)] flex items-center justify-between">
                      <span className="text-[11px] text-[var(--admin-text-muted)]">
                        Verification Code:
                      </span>
                      <button
                        type="button"
                        onClick={handleSendVerificationCode}
                        className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center gap-1 font-bold cursor-pointer"
                      >
                        <Send className="w-3 h-3" /> Generate Code
                      </button>
                    </div>
                    {codeSentMessage && (
                      <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-500 text-[11px] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{codeSentMessage}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Permissions */}
              <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <div className="font-bold">Action Permissions Control</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {[
                    { label: 'Edit Orders & Status', val: canEditOrders, set: setCanEditOrders },
                    { label: 'Delete Orders', val: canDeleteOrders, set: setCanDeleteOrders },
                    { label: 'Approve Refunds', val: canApproveRefund, set: setCanApproveRefund },
                    { label: 'View Profit & Margin', val: canViewProfit, set: setCanViewProfit },
                    { label: 'Manage Products', val: canManageProducts, set: setCanManageProducts },
                    { label: 'Showroom POS Billing', val: canShowroomPOS, set: setCanShowroomPOS },
                    { label: 'Dispatch to Courier', val: canCourierSend, set: setCanCourierSend },
                    { label: 'Export CSV & Reports', val: canExportData, set: setCanExportData },
                  ].map((item) => (
                    <label
                      key={item.label}
                      className="flex items-center gap-2 p-2 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={item.val}
                        onChange={(e) => item.set(e.target.checked)}
                        className="accent-[#2563EB]"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Granular RBAC */}
              {!isProtectedExecutive(role) && (
                <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">
                      Per-Staff Granular RBAC Grants ({grantedPermissions.length})
                    </span>
                    {grantedPermissions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setGrantedPermissions([])}
                        className="text-[#2563EB] cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-44 overflow-y-auto">
                    {[...ERP_GRANULAR_PERMISSION_KEYS, ...EXCHANGE_PERMISSION_KEYS].map((pk) => {
                      const label = GRANULAR_PERMISSION_LABELS[pk];
                      const checked = grantedPermissions.includes(pk);
                      return (
                        <label
                          key={pk}
                          className={`flex items-start gap-2 p-2 rounded-lg border text-[11px] cursor-pointer ${
                            checked
                              ? 'bg-[var(--admin-surface)] border-[#2563EB]'
                              : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleGrantedPermission(pk)}
                            className="mt-0.5 accent-[#2563EB]"
                          />
                          <div>
                            <div className="font-semibold">{isBn ? label.bn : label.en}</div>
                            <div className="text-[9px] font-mono opacity-75">{pk}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sidebar Whitelist */}
              {!isProtectedExecutive(role) && (
                <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">
                      Sidebar Page Whitelist ({allowedPageIds.length === 0 ? 'Role Default' : `${allowedPageIds.length} Selected`})
                    </span>
                    {allowedPageIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setAllowedPageIds([])}
                        className="text-[#2563EB] cursor-pointer"
                      >
                        Reset Default
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                    {MAIN_MENUS.map((menu) => (
                      <div
                        key={menu.id}
                        className="p-2.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1"
                      >
                        <div className="text-[10px] font-bold text-[#2563EB] uppercase">
                          {isBn ? menu.titleBn : menu.titleEn}
                        </div>
                        {menu.pages.map((pg) => (
                          <label key={pg.id} className="flex items-center gap-1.5 text-[11px] cursor-pointer">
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
                    ))}
                  </div>
                </div>
              )}

              {/* Documents */}
              <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <span className="font-bold flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#2563EB]" /> ID &amp; Agreement Documents
                </span>
                <div className="flex flex-col sm:flex-row items-center gap-2">
                  <input
                    value={newDocTitle}
                    onChange={(e) => setNewDocTitle(e.target.value)}
                    placeholder="Document title (e.g. National ID Card)"
                    className="flex-1 w-full px-3 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg"
                  />
                  <select
                    value={newDocType}
                    onChange={(e) => setNewDocType(e.target.value as MerchantDocument['type'])}
                    className="w-full sm:w-auto px-3 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg"
                  >
                    <option value="NID/Passport">NID / Passport</option>
                    <option value="Trade License">Trade License</option>
                    <option value="Bank Cheque">Bank Document</option>
                    <option value="Other">Employee Contract</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddDocument}
                    className="px-3 py-1.5 rounded-lg font-bold bg-[#2563EB] text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" /> Attach
                  </button>
                </div>
                {documents.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {documents.map((d) => (
                      <div
                        key={d.id}
                        className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center gap-2 text-[11px]"
                      >
                        <FileText className="w-3 h-3 text-[#2563EB]" />
                        <span>
                          {d.title} ({d.type})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveDocument(d.id)}
                          className="text-rose-500 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
                >
                  {editingId ? 'Save Changes' : 'Save Staff Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetPwdMember && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setResetPwdMember(null)}
        >
          <form
            onSubmit={handleConfirmResetPassword}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-500" />
                <span>Reset Password — {resetPwdMember.name}</span>
              </h3>
              <button
                type="button"
                onClick={() => setResetPwdMember(null)}
                className="p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block mb-1 font-semibold">New Password (Min 6 chars) *</label>
              <div className="relative">
                <input
                  type={showNewPwd ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPwd(!showNewPwd)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  {showNewPwd ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block mb-1 font-semibold">Confirm New Password *</label>
              <input
                type={showNewPwd ? 'text' : 'password'}
                required
                minLength={6}
                value={confirmNewPwd}
                onChange={(e) => setConfirmNewPwd(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetPwdMember(null)}
                className="px-4 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={pwdSaving}
                className="px-4 py-2 rounded-xl bg-amber-500 text-black font-bold cursor-pointer disabled:opacity-50"
              >
                {pwdSaving ? 'Updating...' : 'Reset Password'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Deactivate / Reactivate Reason Modal */}
      {statusModalPayload && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setStatusModalPayload(null)}
        >
          <form
            onSubmit={handleConfirmStatusTransition}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="font-bold text-sm">
                {statusModalPayload.targetStatus === 'Inactive'
                  ? `Deactivate ${statusModalPayload.label}`
                  : `Reactivate ${statusModalPayload.label}`}
              </h3>
              <button
                type="button"
                onClick={() => setStatusModalPayload(null)}
                className="p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {statusModalPayload.targetStatus === 'Inactive' && (
              <div>
                <label className="block mb-1 font-semibold">Deactivation Reason *</label>
                <select
                  value={reasonPreset}
                  onChange={(e) =>
                    setReasonPreset(e.target.value as (typeof DEACTIVATION_REASONS)[number])
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {DEACTIVATION_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block mb-1 font-semibold">Audit Note</label>
              <textarea
                rows={2}
                value={reasonNote}
                onChange={(e) => setReasonNote(e.target.value)}
                placeholder="Optional details logged to HR Activity History..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStatusModalPayload(null)}
                className="px-4 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={statusSaving}
                className={`px-4 py-2 rounded-xl text-white font-bold cursor-pointer ${
                  statusModalPayload.targetStatus === 'Inactive'
                    ? 'bg-rose-600'
                    : 'bg-emerald-600'
                }`}
              >
                {statusSaving
                  ? 'Saving...'
                  : statusModalPayload.targetStatus === 'Inactive'
                  ? 'Confirm Deactivate'
                  : 'Confirm Activate'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Permissions Preview Modal */}
      {permPreviewMember && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setPermPreviewMember(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs max-h-[85vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">
                Permissions Summary — {permPreviewMember.name} ({permPreviewMember.customRoleName || permPreviewMember.role})
              </h3>
              <button
                type="button"
                onClick={() => setPermPreviewMember(null)}
                className="p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(permPreviewMember.permissions || {})
                .filter(([, val]) => Boolean(val))
                .map(([key]) => (
                  <span
                    key={key}
                    className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-semibold"
                  >
                    {key}
                  </span>
                ))}
            </div>
            {(permPreviewMember.grantedPermissions || []).length > 0 && (
              <div>
                <div className="font-bold text-[var(--admin-text-muted)] mb-1">
                  Extra Granted RBAC Keys
                </div>
                <div className="flex flex-wrap gap-1">
                  {permPreviewMember.grantedPermissions!.map((gk) => (
                    <span
                      key={gk}
                      className="px-2 py-0.5 rounded bg-[#2563EB]/10 text-[#2563EB] font-mono text-[10px]"
                    >
                      {gk}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {(permPreviewMember.allowedPageIds || []).length > 0 && (
              <div>
                <div className="font-bold text-[var(--admin-text-muted)] mb-1">
                  Allowed Page IDs ({permPreviewMember.allowedPageIds!.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {permPreviewMember.allowedPageIds!.map((pid) => (
                    <span
                      key={pid}
                      className="px-2 py-0.5 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[10px]"
                    >
                      {pid}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 9-Tab Staff Profile Details Modal */}
      {profileMember && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setProfileMember(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 sm:p-6 space-y-4 text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--admin-border)] pb-3">
              <div>
                <div className="text-[11px] font-mono text-[#2563EB] font-bold">
                  {profileMember.employeeId || `EMP-${String(profileMember.id).slice(-4)}`} ·{' '}
                  {profileMember.department || 'Operations'}
                </div>
                <h3 className="text-lg font-bold text-[var(--admin-text)]">
                  {profileMember.name} ({profileMember.customRoleName || profileMember.role})
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] flex items-center gap-1 font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const m = profileMember;
                    setProfileMember(null);
                    openEdit(m);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => setProfileMember(null)}
                  className="p-1.5 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 9 Profile Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'personal', label: '1. Personal' },
                  { id: 'employment', label: '2. Employment' },
                  { id: 'access', label: '3. Account & Access' },
                  { id: 'attendance', label: '4. Attendance' },
                  { id: 'leave', label: '5. Leave' },
                  { id: 'payroll', label: '6. Payroll' },
                  { id: 'performance', label: '7. Performance' },
                  { id: 'documents', label: '8. Documents' },
                  { id: 'activity', label: '9. Activity History' },
                ] as const
              ).map((pt) => (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => setProfileTab(pt.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${
                    profileTab === pt.id
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                  }`}
                >
                  {pt.label}
                </button>
              ))}
            </div>

            {profileTab === 'personal' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-[var(--admin-surface-alt)]">
                <div><span className="text-[var(--admin-text-muted)] block">Full Name</span><b>{profileMember.name}</b></div>
                <div><span className="text-[var(--admin-text-muted)] block">Email</span><b className="font-mono">{profileMember.email}</b></div>
                <div><span className="text-[var(--admin-text-muted)] block">Phone</span><b className="font-mono">{profileMember.phone || '—'}</b></div>
                <div><span className="text-[var(--admin-text-muted)] block">NID / Passport</span><b className="font-mono">{profileMember.nidNumber || '—'}</b></div>
                <div><span className="text-[var(--admin-text-muted)] block">Gender</span><b>{profileMember.gender || '—'}</b></div>
                <div><span className="text-[var(--admin-text-muted)] block">Emergency Contact</span><b>{profileMember.emergencyContactName || '—'} ({profileMember.emergencyContactPhone || '—'})</b></div>
                <div className="col-span-2 sm:col-span-3"><span className="text-[var(--admin-text-muted)] block">Present Address</span><b>{profileMember.presentAddress || '—'}</b></div>
              </div>
            )}

            {profileTab === 'employment' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-[var(--admin-surface-alt)]">
                <div><span className="text-[var(--admin-text-muted)] block">Department</span><b>{profileMember.department || 'Operations'}</b></div>
                <div><span className="text-[var(--admin-text-muted)] block">Designation</span><b>{profileMember.designation || profileMember.role}</b></div>
                <div><span className="text-[var(--admin-text-muted)] block">Employment Type</span><b>{profileMember.employmentType || 'Full Time'}</b></div>
                <div><span className="text-[var(--admin-text-muted)] block">Division</span><b>{profileMember.businessCategory || 'All'}</b></div>
                <div><span className="text-[var(--admin-text-muted)] block">Joining Date</span><b className="font-mono">{profileMember.joiningDate || '—'}</b></div>
                <div><span className="text-[var(--admin-text-muted)] block">Work Location</span><b>{profileMember.workLocation || '—'}</b></div>
                <div><span className="text-[var(--admin-text-muted)] block">Reporting Manager</span><b>{profileMember.reportingManager || '—'}</b></div>
                <div><span className="text-[var(--admin-text-muted)] block">Base Salary</span><b className="font-mono text-emerald-500">৳{(profileMember.salaryAmount ?? 25000).toLocaleString()}</b></div>
              </div>
            )}

            {profileTab === 'access' && (
              <div className="space-y-3 p-4 rounded-xl bg-[var(--admin-surface-alt)]">
                <div className="flex items-center justify-between">
                  <div>Status: <b>{profileMember.status}</b></div>
                  <div>Role: <b>{profileMember.customRoleName || profileMember.role}</b></div>
                </div>
                {profileMember.deactivationReason && (
                  <div className="p-2 rounded-lg bg-rose-500/10 text-rose-500">
                    Deactivation Reason: {profileMember.deactivationReason}
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {(profileMember.grantedPermissions || []).map((k) => (
                    <span key={k} className="px-2 py-0.5 rounded bg-[#2563EB]/10 text-[#2563EB] font-mono text-[10px]">
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {profileTab === 'attendance' && (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {attendanceRecords
                  .filter((a) => a.staffId === profileMember.id || a.staffName === profileMember.name)
                  .slice(0, 20)
                  .map((a) => (
                    <div key={a.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] flex justify-between">
                      <span>{a.date} · {a.timeIn} → {a.timeOut || '--'}</span>
                      <span className="font-bold">{a.status} ({a.totalDurationLabel || '--'})</span>
                    </div>
                  ))}
              </div>
            )}

            {profileTab === 'leave' && (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {leaveRequests
                  .filter((l) => l.staffName === profileMember.name)
                  .map((l) => (
                    <div key={l.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] flex justify-between">
                      <span>{l.leaveType}: {l.startDate} → {l.endDate} ({l.days}d)</span>
                      <span className="font-bold">{l.status}</span>
                    </div>
                  ))}
              </div>
            )}

            {profileTab === 'payroll' && (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {payrollRecords
                  .filter((p) => p.staffId === profileMember.id)
                  .map((p) => (
                    <div key={p.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] flex justify-between">
                      <span>{p.month} · Net Payable: ৳{p.netPayable.toLocaleString()}</span>
                      <span className="font-bold">{p.status}</span>
                    </div>
                  ))}
              </div>
            )}

            {profileTab === 'performance' && (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {performanceReviews
                  .filter((r) => r.staffId === profileMember.id)
                  .map((r) => (
                    <div key={r.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] flex justify-between">
                      <span>{r.periodType} ({r.periodLabel}) · {r.ratingLabel}</span>
                      <span className="font-mono font-bold">{r.overallScore}% ({r.status})</span>
                    </div>
                  ))}
              </div>
            )}

            {profileTab === 'documents' && (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {[
                  ...(profileMember.documents || []).map((d) => ({ id: String(d.id), title: d.title, type: d.type, date: d.date })),
                  ...hrEmployeeDocuments.filter((d) => d.staffId === profileMember.id).map((d) => ({ id: d.id, title: d.title, type: d.category, date: d.uploadedAt })),
                ].map((doc) => (
                  <div key={doc.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] flex justify-between">
                    <span>{doc.title} ({doc.type})</span>
                    <span className="font-mono text-[var(--admin-text-muted)]">{doc.date}</span>
                  </div>
                ))}
              </div>
            )}

            {profileTab === 'activity' && (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {hrActivityLogs
                  .filter((log) => log.targetStaffId === profileMember.id || log.targetStaffName === profileMember.name)
                  .map((log) => (
                    <div key={log.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] flex justify-between">
                      <div>
                        <span className="font-bold">{log.actionType}</span> — {log.details}
                      </div>
                      <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                        {log.timestamp.slice(0, 16).replace('T', ' ')}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Guarded Delete Modal */}
      {confirmDeleteMember && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteMember(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md p-6 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4 text-xs"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold">Delete {confirmDeleteMember.name}?</h3>
                <p className="text-[var(--admin-text-muted)] mt-1">
                  Deactivating preserves HR, payroll, and audit history. Permanently deleting removes login access permanently.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = confirmDeleteMember;
                  setConfirmDeleteMember(null);
                  openStatusTransitionModal([target], 'Inactive');
                }}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer"
              >
                Deactivate Instead
              </button>
              <button
                type="button"
                onClick={() => {
                  sounds.playBeep();
                  onDeleteStaff(confirmDeleteMember.id);
                  setConfirmDeleteMember(null);
                  onNotify?.('info', `${confirmDeleteMember.name} removed.`);
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

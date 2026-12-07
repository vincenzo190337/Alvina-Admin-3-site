/**
 * ALVINA ERP - BUSINESS OPERATIONS MODULE ROUTER
 * Handles Outlets & Showrooms, Business Documents, Operational Tasks, and Internal Approvals.
 */

import React, { useEffect, useState } from 'react';
import { MerchantsView } from '../../../views/MerchantsView';
import { Merchant, ApprovalRequest } from '../../../types';
import {
  FileCheck,
  ListTodo,
  Plus,
} from 'lucide-react';

interface OperationsRouterProps {
  pageId: string;
  merchants: Merchant[];
  approvals?: ApprovalRequest[];
  onUpdateApproval?: (id: number, status: 'Approved' | 'Rejected') => void;
  onSaveMerchant: (m: Merchant) => void;
  onDeleteMerchant: (id: number) => void;
  onNavigate: (pageId: string) => void;
  lang?: 'en' | 'bn';
  externalTasks?: OperationalTask[];
  onSaveTasks?: (next: OperationalTask[]) => void;
}

interface OperationalTask {
  id: string;
  title: string;
  assignedTo: string;
  priority: 'High' | 'Medium' | 'Low';
  deadline: string;
  status: 'Todo' | 'In Progress' | 'Completed';
}

interface InternalApproval {
  id: string;
  type: 'Expense' | 'Refund' | 'Stock Adjustment' | 'Purchase PO' | 'Discount';
  requestedBy: string;
  amountOrQty: string;
  notes: string;
  timestamp: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export const OperationsRouter: React.FC<OperationsRouterProps> = ({
  pageId,
  merchants,
  approvals: externalApprovals,
  onUpdateApproval: externalUpdateApproval,
  onSaveMerchant,
  onDeleteMerchant,
  lang = 'en',
  externalTasks,
  onSaveTasks,
}) => {
  const isBn = lang === 'bn';

  const DEFAULT_TASKS: OperationalTask[] = [
    {
      id: 'TSK-101',
      title: isBn ? 'শোরুমের নতুন কালেকশন ডিসপ্লে সেটআপ' : 'Showroom seasonal collection display setup',
      assignedTo: isBn ? 'স্টোর ম্যানেজার' : 'Store Manager',
      priority: 'High',
      deadline: '2026-11-15',
      status: 'In Progress',
    },
    {
      id: 'TSK-102',
      title: isBn ? 'নতুন ৩-পিসের কোয়ালিটি চেকিং ও ট্যাগিং' : 'Quality check and SKU tagging for incoming garments',
      assignedTo: isBn ? 'ইনভেন্টরি ডেস্ক' : 'Inventory Desk',
      priority: 'Medium',
      deadline: '2026-11-14',
      status: 'Todo',
    },
    {
      id: 'TSK-103',
      title: isBn ? 'সাপ্তাহিক কুরিয়ার সিওডি মেমো অডিট' : 'Weekly courier COD disbursement reconciliation',
      assignedTo: isBn ? 'একাউন্টস ডেস্ক' : 'Accounts Desk',
      priority: 'High',
      deadline: '2026-11-13',
      status: 'Completed',
    },
  ];

  const [tasks, setTasks] = useState<OperationalTask[]>(() => {
    if (Array.isArray(externalTasks) && externalTasks.length > 0) {
      return externalTasks;
    }
    try {
      const saved = localStorage.getItem('alvina_operational_tasks_v1');
      return saved ? JSON.parse(saved) : DEFAULT_TASKS;
    } catch {
      return DEFAULT_TASKS;
    }
  });

  useEffect(() => {
    if (Array.isArray(externalTasks) && externalTasks.length > 0) {
      setTasks(externalTasks);
    }
  }, [externalTasks]);

  const persistTasks = (updater: (prev: OperationalTask[]) => OperationalTask[]) => {
    setTasks((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem('alvina_operational_tasks_v1', JSON.stringify(next));
      } catch {}
      onSaveTasks?.(next);
      return next;
    });
  };

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState('Operations Desk');

  const [localApprovals, setLocalApprovals] = useState<InternalApproval[]>([
    {
      id: 'APP-901',
      type: 'Expense',
      requestedBy: isBn ? 'মার্কেটিং টিম' : 'Marketing Desk',
      amountOrQty: '৳15,000',
      notes: isBn ? 'মেটা অ্যাড ক্যাম্পেইন বাজেট টপ-আপ' : 'Meta Ads campaign budget top-up',
      timestamp: new Date(Date.now() - 1000 * 60 * 40).toISOString(),
      status: 'Pending',
    },
    {
      id: 'APP-902',
      type: 'Refund',
      requestedBy: isBn ? 'সাপোর্ট ডেস্ক' : 'Support Desk',
      amountOrQty: '৳3,200',
      notes: isBn ? 'অর্ডার #ALV-8492 সাইজ পরিবর্তনের রিফান্ড' : 'Size exchange refund settlement for #ALV-8492',
      timestamp: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
      status: 'Approved',
    },
    {
      id: 'APP-903',
      type: 'Stock Adjustment',
      requestedBy: isBn ? 'ওয়্যারহাউজ ডেস্ক' : 'Warehouse Desk',
      amountOrQty: '2 pcs',
      notes: isBn ? 'ফ্যাব্রিক প্রিন্ট ত্রুটির কারণে ড্যামেজ স্টক বাদ' : 'Damaged print fabric stock write-off',
      timestamp: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
      status: 'Approved',
    },
  ]);

  const handleCycleTaskStatus = (id: string) => {
    persistTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextStatus: OperationalTask['status'] =
          t.status === 'Todo' ? 'In Progress' : t.status === 'In Progress' ? 'Completed' : 'Todo';
        return { ...t, status: nextStatus };
      })
    );
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    persistTasks((prev) => [
      {
        id: `TSK-${Math.floor(200 + Math.random() * 800)}`,
        title: newTaskTitle.trim(),
        assignedTo: newTaskAssignee,
        priority: 'Medium',
        deadline: new Date().toISOString().slice(0, 10),
        status: 'Todo',
      },
      ...prev,
    ]);
    setNewTaskTitle('');
  };

  if (pageId === 'internal_approvals' || pageId === 'approvals') {
    const useExternal = Boolean(externalApprovals && externalApprovals.length > 0 && externalUpdateApproval);
    const items = useExternal
      ? externalApprovals!.map((a) => ({
          id: String(a.id),
          rawId: a.id,
          type: a.requestType,
          requestedBy: a.requestedBy,
          amountOrQty: a.amountOrDetails,
          notes: a.reason,
          status: a.status,
        }))
      : localApprovals.map((a) => ({
          id: a.id,
          rawId: Number(a.id.replace(/\D/g, '')) || 0,
          type: a.type,
          requestedBy: a.requestedBy,
          amountOrQty: a.amountOrQty,
          notes: a.notes,
          status: a.status,
        }));

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-amber-400" />
            <span>{isBn ? 'অভ্যন্তরীণ অনুমোদন ও সাইন-অফ' : 'Internal Approvals & Management Sign-off'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'বড় বাজেট খরচ, রিফান্ড ও স্টক এডজাস্টমেন্টের অনুমোদন'
              : 'Authorize operating budget releases, customer refunds, and inventory adjustments'}
          </p>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="p-3.5">{isBn ? 'আইডি' : 'Request ID'}</th>
                  <th className="p-3.5">{isBn ? 'ক্যাটাগরি' : 'Category'}</th>
                  <th className="p-3.5">{isBn ? 'আবেদনকারী' : 'Requested By'}</th>
                  <th className="p-3.5">{isBn ? 'পরিমাণ' : 'Amount / Qty'}</th>
                  <th className="p-3.5">{isBn ? 'বিবরণ' : 'Notes'}</th>
                  <th className="p-3.5">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {items.map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                    <td className="p-3.5 font-mono font-bold text-[var(--admin-text)]">{a.id}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-surface)] text-[var(--admin-soft-text)]">
                        {a.type}
                      </span>
                    </td>
                    <td className="p-3.5 font-medium text-[var(--admin-text)]">{a.requestedBy}</td>
                    <td className="p-3.5 font-mono font-bold text-emerald-400 tabular-nums">{a.amountOrQty}</td>
                    <td className="p-3.5 text-[var(--admin-text-muted)] max-w-xs">{a.notes}</td>
                    <td className="p-3.5">
                      {a.status === 'Approved' ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300">
                          {isBn ? 'অনুমোদিত' : 'Approved'}
                        </span>
                      ) : a.status === 'Rejected' ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300">
                          {isBn ? 'বাতিল' : 'Rejected'}
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300">
                          {isBn ? 'অপেক্ষমাণ' : 'Pending Review'}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      {a.status === 'Pending' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              if (useExternal) externalUpdateApproval?.(a.rawId, 'Approved');
                              else setLocalApprovals(localApprovals.map((item) => (item.id === a.id ? { ...item, status: 'Approved' } : item)));
                            }}
                            className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs cursor-pointer"
                          >
                            {isBn ? 'অনুমোদন' : 'Approve'}
                          </button>
                          <button
                            onClick={() => {
                              if (useExternal) externalUpdateApproval?.(a.rawId, 'Rejected');
                              else setLocalApprovals(localApprovals.map((item) => (item.id === a.id ? { ...item, status: 'Rejected' } : item)));
                            }}
                            className="px-3 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white text-xs cursor-pointer"
                          >
                            {isBn ? 'বাতিল' : 'Reject'}
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'সম্পন্ন' : 'Completed'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (pageId === 'operational_tasks') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)]">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <ListTodo className="w-5 h-5 text-[#60A5FA]" />
              <span>{isBn ? 'দৈনিক অপারেশনাল কাজ ও এসাইনমেন্ট' : 'Operational Tasks & Assignments'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'টিম অনুযায়ী কাজ বণ্টন, ডেডলাইন এবং স্ট্যাটাস ট্র্যাকিং'
                : 'Distribute showroom and warehouse tasks by role desk and toggle live completion'}
            </p>
          </div>

          <form onSubmit={handleAddTask} className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="text"
              required
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder={isBn ? 'নতুন কাজের বিবরণ...' : 'New operational task...'}
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
            />
            <select
              value={newTaskAssignee}
              onChange={(e) => setNewTaskAssignee(e.target.value)}
              className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
            >
              <option value="Store Manager">Store Manager</option>
              <option value="Inventory Desk">Inventory Desk</option>
              <option value="Accounts Desk">Accounts Desk</option>
              <option value="Operations Desk">Operations Desk</option>
            </select>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-[#2563EB] text-white font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'কাজ যোগ' : 'Add Task'}</span>
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {tasks.map((t) => (
            <div key={t.id} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--admin-soft-bg)] text-[#60A5FA]">
                  {t.id}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    t.priority === 'High'
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {t.priority} Priority
                </span>
              </div>
              <h4 className="text-sm font-bold text-[var(--admin-text)] leading-snug">{t.title}</h4>
              <div className="text-xs text-[var(--admin-text-muted)]">
                {isBn ? 'দায়িত্বে:' : 'Assigned:'} {t.assignedTo}
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-[var(--admin-border)]">
                <span className="text-[var(--admin-text-muted)] font-mono">
                  {isBn ? 'ডেডলাইন:' : 'Due:'} {t.deadline}
                </span>
                <button
                  type="button"
                  onClick={() => handleCycleTaskStatus(t.id)}
                  className="text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer"
                >
                  {t.status}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <MerchantsView
      merchants={merchants}
      onSaveMerchant={onSaveMerchant}
      onDeleteMerchant={onDeleteMerchant}
    />
  );
};

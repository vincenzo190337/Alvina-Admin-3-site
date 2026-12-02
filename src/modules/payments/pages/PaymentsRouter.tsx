/**
 * ALVINA ERP - PAYMENTS & FINANCE MODULE ROUTER
 * Strict 8-submenu navigation mapped to full double-entry & treasury sub-views:
 * 1. financial_dashboard (Overview)
 * 2. transactions (Transactions)
 * 3. payment_verification (Payments & Reconciliation -> 7 internal tabs)
 * 4. income_entries (Income & Expenses -> 3 internal tabs)
 * 5. accounts_cashbook (Cash & Banking -> 2 internal tabs)
 * 6. financial_audit_logs (Accounting -> 3 internal tabs)
 * 7. tax_management (Tax & Budget -> 2 internal tabs)
 * 8. profit_loss (Reports -> 19 real-data report views + Activity Log)
 */

import React, { useEffect, useMemo, useState } from 'react';
import { FinanceChartOfAccountsView } from '../components/FinanceChartOfAccountsView';
import { FinanceJournalEntriesView } from '../components/FinanceJournalEntriesView';
import { FinanceTaxView } from '../components/FinanceTaxView';
import { FinanceBudgetView } from '../components/FinanceBudgetView';
import { FinanceOverviewDashboard } from '../components/FinanceOverviewDashboard';
import { FinanceTransactionsView } from '../components/FinanceTransactionsView';
import { FinanceMethodsAndReconView } from '../components/FinanceMethodsAndReconView';
import { FinancePayablesReceivablesRefundsView } from '../components/FinancePayablesReceivablesRefundsView';
import { FinanceIncomeCashAccountsView } from '../components/FinanceIncomeCashAccountsView';
import { FinanceAdvancesView } from '../components/FinanceAdvancesView';
import { FinanceReportsView } from '../components/FinanceReportsView';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  AuditLogEntry,
  BankMfsAccount,
  BeautyBooking,
  CodSettlement,
  CrmCustomer,
  ExpenseRecord,
  FinanceAccountRecord,
  FinanceAccountTransfer,
  FinanceAdvanceRecord,
  FinanceBudgetPlan,
  FinanceCashMovement,
  FinanceCategoryRecord,
  FinanceIncomeRecord,
  FinanceJournalEntry,
  FinancePayableRecord,
  FinanceReceivableRecord,
  FinanceReconciliationBatch,
  FinanceTaxRecord,
  FinanceTaxRule,
  FinancialTransactionRecord,
  Order,
  PaymentMethodConfig,
  Product,
  PurchaseOrder,
  ReconciliationRecord,
  ReturnRefund,
  StaffMember,
  Supplier,
  SystemConfig,
  WebsitePaymentConfig,
} from '../../../types';
import { ShieldAlert } from 'lucide-react';

interface PaymentsRouterProps {
  pageId: string;
  rawPageId?: string;
  orders: Order[];
  products?: Product[];
  customers?: CrmCustomer[];
  staff?: StaffMember[];
  auditLogs?: AuditLogEntry[];
  expenses: ExpenseRecord[];
  reconciliations: ReconciliationRecord[];
  settlements?: CodSettlement[];
  bankMfsAccounts?: BankMfsAccount[];
  onSaveBankMfsAccounts?: (next: BankMfsAccount[]) => void;
  purchases?: PurchaseOrder[];
  suppliers?: Supplier[];
  returns?: ReturnRefund[];
  beautyBookings?: BeautyBooking[];
  chartOfAccounts?: FinanceAccountRecord[];
  journalEntries?: FinanceJournalEntry[];
  taxRules?: FinanceTaxRule[];
  taxRecords?: FinanceTaxRecord[];
  financeBudgets?: FinanceBudgetPlan[];
  paymentMethods?: PaymentMethodConfig[];
  financialTransactions?: FinancialTransactionRecord[];
  financeIncomeEntries?: FinanceIncomeRecord[];
  financeCategories?: FinanceCategoryRecord[];
  financePayables?: FinancePayableRecord[];
  financeReceivables?: FinanceReceivableRecord[];
  financeCashMovements?: FinanceCashMovement[];
  financeAccountTransfers?: FinanceAccountTransfer[];
  financeReconBatches?: FinanceReconciliationBatch[];
  financeAdvances?: FinanceAdvanceRecord[];
  onSaveChartOfAccounts?: (next: FinanceAccountRecord[]) => void;
  onSaveJournalEntries?: (next: FinanceJournalEntry[]) => void;
  onSaveTaxRules?: (next: FinanceTaxRule[]) => void;
  onSaveTaxRecords?: (next: FinanceTaxRecord[]) => void;
  onSaveFinanceBudgets?: (next: FinanceBudgetPlan[]) => void;
  onSavePaymentMethods?: (next: PaymentMethodConfig[]) => void;
  onSaveFinancialTransactions?: (next: FinancialTransactionRecord[]) => void;
  onSaveFinanceIncomeEntries?: (next: FinanceIncomeRecord[]) => void;
  onSaveFinanceCategories?: (next: FinanceCategoryRecord[]) => void;
  onSaveFinancePayables?: (next: FinancePayableRecord[]) => void;
  onSaveFinanceReceivables?: (next: FinanceReceivableRecord[]) => void;
  onSaveFinanceCashMovements?: (next: FinanceCashMovement[]) => void;
  onSaveFinanceReconBatches?: (next: FinanceReconciliationBatch[]) => void;
  onSaveFinanceAdvances?: (next: FinanceAdvanceRecord[]) => void;
  onSavePaymentGatewayCredentials?: (payload: {
    methodId: string;
    storeId?: string;
    apiKey?: string;
    secretKey?: string;
    sandboxMode?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  onTestPaymentGateway?: (methodId: string) => Promise<{ ok: boolean; connected?: boolean; message?: string; error?: string }>;
  onExecuteFinanceTransfer?: (payload: {
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    fee?: number;
    date?: string;
    referenceNo?: string;
    notes?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onVerifyBankTransfer?: (
    orderId: number,
    decision: 'Verified' | 'Rejected' | 'Refunded' | 'Awaiting Verification',
    note?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  paymentConfig?: WebsitePaymentConfig;
  onSavePaymentConfig?: (next: WebsitePaymentConfig) => void;
  config: SystemConfig;
  onSaveConfig?: (cfg: SystemConfig) => void;
  userName?: string;
  userRole?: string;
  staffGrantedPermissions?: string[];
  onSaveOrder?: (order: Order) => void;
  onSaveExpense: (exp: ExpenseRecord) => void;
  onSaveExpenses?: (next: ExpenseRecord[]) => void;
  onSaveReconciliation: (rec: ReconciliationRecord) => void;
  onSaveSettlement?: (st: CodSettlement) => void;
  onSaveReturn?: (ret: ReturnRefund) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
  lang?: 'en' | 'bn';
}

type PaymentHubTab = 'methods' | 'reconcile' | 'payables' | 'receivables' | 'refunds' | 'cod' | 'advances';
type IncomeExpenseTab = 'income' | 'expenses' | 'categories';
type CashBankingTab = 'cash' | 'accounts';
type AccountingTab = 'ledger' | 'coa' | 'journal';
type TaxBudgetTab = 'tax' | 'budget';

const ACTIVE_TAB_CLS = 'bg-[#831843] border-[#831843] text-white keep-white font-bold';
const INACTIVE_TAB_CLS = 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]';

const resolvePaymentHubTab = (routeId?: string): PaymentHubTab => {
  if (routeId === 'reconciliation' || routeId === 'failed_payments' || routeId === 'disputes_chargebacks') return 'reconcile';
  if (routeId === 'payables' || routeId === 'supplier_payments') return 'payables';
  if (routeId === 'receivables' || routeId === 'cod_settlements_pay' || routeId === 'customer_vendor_dues') return 'receivables';
  if (routeId === 'refunds') return 'refunds';
  if (routeId === 'courier_cod_settlement') return 'cod';
  if (routeId === 'advance_payments') return 'advances';
  return 'methods';
};

const resolveIncomeExpenseTab = (routeId?: string): IncomeExpenseTab => {
  if (routeId === 'expense_entries' || routeId === 'expenses') return 'expenses';
  if (routeId === 'expense_categories') return 'categories';
  return 'income';
};

const resolveCashBankingTab = (routeId?: string): CashBankingTab => {
  if (routeId === 'bank_settlement_accounts' || routeId === 'payouts_transfers') return 'accounts';
  return 'cash';
};

const resolveAccountingTab = (routeId?: string): AccountingTab => {
  if (routeId === 'chart_of_accounts' || routeId === 'coa') return 'coa';
  if (routeId === 'journal_entries' || routeId === 'journal') return 'journal';
  return 'ledger';
};

const resolveTaxBudgetTab = (routeId?: string): TaxBudgetTab => {
  if (routeId === 'finance_budget' || routeId === 'budget') return 'budget';
  return 'tax';
};

export const PaymentsRouter: React.FC<PaymentsRouterProps> = ({
  pageId,
  rawPageId,
  orders,
  products = [],
  customers = [],
  auditLogs = [],
  expenses,
  reconciliations,
  settlements = [],
  bankMfsAccounts = [],
  onSaveBankMfsAccounts,
  purchases = [],
  suppliers = [],
  returns = [],
  beautyBookings = [],
  chartOfAccounts = [],
  journalEntries = [],
  taxRules = [],
  taxRecords = [],
  financeBudgets = [],
  paymentMethods = [],
  financialTransactions = [],
  financeIncomeEntries = [],
  financeCategories = [],
  financePayables = [],
  financeReceivables = [],
  financeCashMovements = [],
  financeAccountTransfers = [],
  financeReconBatches = [],
  financeAdvances = [],
  onSaveChartOfAccounts,
  onSaveJournalEntries,
  onSaveTaxRules,
  onSaveTaxRecords,
  onSaveFinanceBudgets,
  onSavePaymentMethods,
  onSaveFinancialTransactions,
  onSaveFinanceIncomeEntries,
  onSaveFinanceCategories,
  onSaveFinancePayables,
  onSaveFinanceReceivables,
  onSaveFinanceCashMovements,
  onSaveFinanceReconBatches,
  onSaveFinanceAdvances,
  onSavePaymentGatewayCredentials,
  onTestPaymentGateway,
  onExecuteFinanceTransfer,
  onVerifyBankTransfer,
  paymentConfig,
  onSavePaymentConfig,
  config,
  onSaveConfig,
  userName = 'Admin',
  userRole = 'Admin',
  staffGrantedPermissions,
  onSaveOrder,
  onSaveExpense,
  onSaveExpenses,
  onSaveReconciliation,
  onSaveSettlement,
  onSaveReturn,
  onNotify,
  onNavigate,
  lang = 'en',
}) => {
  const effectiveRoute = rawPageId || pageId;
  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAt), [orders]);
  const noop = () => {};

  const [paymentHubTab, setPaymentHubTab] = useState<PaymentHubTab>(() => resolvePaymentHubTab(effectiveRoute));
  const [incomeExpTab, setIncomeExpTab] = useState<IncomeExpenseTab>(() => resolveIncomeExpenseTab(effectiveRoute));
  const [cashBankTab, setCashBankTab] = useState<CashBankingTab>(() => resolveCashBankingTab(effectiveRoute));
  const [accountingTab, setAccountingTab] = useState<AccountingTab>(() => resolveAccountingTab(effectiveRoute));
  const [taxBudgetTab, setTaxBudgetTab] = useState<TaxBudgetTab>(() => resolveTaxBudgetTab(effectiveRoute));

  useEffect(() => {
    setPaymentHubTab(resolvePaymentHubTab(effectiveRoute));
    setIncomeExpTab(resolveIncomeExpenseTab(effectiveRoute));
    setCashBankTab(resolveCashBankingTab(effectiveRoute));
    setAccountingTab(resolveAccountingTab(effectiveRoute));
    setTaxBudgetTab(resolveTaxBudgetTab(effectiveRoute));
  }, [effectiveRoute]);

  const canViewFinance = permissionService.hasFinancePermission(userRole, 'view', staffGrantedPermissions);
  if (!canViewFinance) {
    return (
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-10 text-center space-y-2">
        <ShieldAlert className="w-8 h-8 text-rose-500 mx-auto" />
        <h3 className="font-bold text-base text-[var(--admin-text)]">Access Restricted</h3>
        <p className="text-xs text-[var(--admin-text-muted)]">
          Your role ({userRole}) does not have permission to view Payments &amp; Finance.
        </p>
      </div>
    );
  }

  // 1. OVERVIEW (Direct Single Page)
  if (pageId === 'financial_dashboard' || pageId === 'payments_overview') {
    return (
      <FinanceOverviewDashboard
        orders={activeOrders}
        products={products}
        expenses={expenses}
        returns={returns}
        purchases={purchases}
        settlements={settlements}
        bankMfsAccounts={bankMfsAccounts}
        beautyBookings={beautyBookings}
        financialTransactions={financialTransactions}
        financeIncomeEntries={financeIncomeEntries}
        financePayables={financePayables}
        financeReceivables={financeReceivables}
        financeCashMovements={financeCashMovements}
        financeAccountTransfers={financeAccountTransfers}
        journalEntries={journalEntries}
        onNavigate={onNavigate}
        lang={lang}
      />
    );
  }

  // 2. TRANSACTIONS (Direct Single Page)
  if (pageId === 'transactions' || pageId === 'receipts') {
    return (
      <FinanceTransactionsView
        orders={activeOrders}
        products={products}
        expenses={expenses}
        returns={returns}
        settlements={settlements}
        beautyBookings={beautyBookings}
        bankMfsAccounts={bankMfsAccounts}
        onSaveBankMfsAccounts={onSaveBankMfsAccounts}
        financeCashMovements={financeCashMovements}
        onSaveFinanceCashMovements={onSaveFinanceCashMovements}
        financialTransactions={financialTransactions}
        financeIncomeEntries={financeIncomeEntries}
        financeAccountTransfers={financeAccountTransfers}
        onSaveFinancialTransactions={onSaveFinancialTransactions || noop}
        userName={userName}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  // 3. PAYMENTS & RECONCILIATION (7 Internal Tabs)
  if (
    pageId === 'payment_verification' ||
    pageId === 'payment_methods' ||
    pageId === 'reconciliation' ||
    pageId === 'failed_payments' ||
    pageId === 'disputes_chargebacks' ||
    pageId === 'supplier_payments' ||
    pageId === 'payables' ||
    pageId === 'cod_settlements_pay' ||
    pageId === 'receivables' ||
    pageId === 'customer_vendor_dues' ||
    pageId === 'refunds' ||
    pageId === 'courier_cod_settlement' ||
    pageId === 'advance_payments'
  ) {
    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-3 rounded-2xl border border-[var(--admin-border)] flex flex-wrap gap-1.5 text-xs">
          {(
            [
              ['methods', 'Methods'],
              ['reconcile', 'Reconcile'],
              ['payables', 'Payables'],
              ['receivables', 'Receivables'],
              ['refunds', 'Refunds'],
              ['cod', 'Courier COD Settlement'],
              ['advances', 'Advance Payment'],
            ] as [PaymentHubTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPaymentHubTab(id)}
              className={`px-3.5 py-2 rounded-xl border cursor-pointer ${paymentHubTab === id ? ACTIVE_TAB_CLS : INACTIVE_TAB_CLS}`}
            >
              {label}
            </button>
          ))}
        </div>

        {(paymentHubTab === 'methods' || paymentHubTab === 'reconcile') && (
          <FinanceMethodsAndReconView
            mode={paymentHubTab}
            orders={activeOrders}
            bankMfsAccounts={bankMfsAccounts}
            paymentMethods={paymentMethods}
            onSavePaymentMethods={onSavePaymentMethods || noop}
            financialTransactions={financialTransactions}
            paymentConfig={paymentConfig}
            onSavePaymentConfig={onSavePaymentConfig}
            onSavePaymentGatewayCredentials={onSavePaymentGatewayCredentials}
            onTestPaymentGateway={onTestPaymentGateway}
            onVerifyBankTransfer={onVerifyBankTransfer}
            reconciliations={reconciliations}
            onSaveReconciliation={onSaveReconciliation}
            financeReconBatches={financeReconBatches}
            onSaveFinanceReconBatches={onSaveFinanceReconBatches || noop}
            userName={userName}
            onNotify={onNotify}
            lang={lang}
          />
        )}

        {(paymentHubTab === 'payables' ||
          paymentHubTab === 'receivables' ||
          paymentHubTab === 'refunds' ||
          paymentHubTab === 'cod') && (
          <FinancePayablesReceivablesRefundsView
            mode={paymentHubTab}
            orders={activeOrders}
            purchases={purchases}
            suppliers={suppliers}
            returns={returns}
            settlements={settlements}
            beautyBookings={beautyBookings}
            bankMfsAccounts={bankMfsAccounts}
            onSaveBankMfsAccounts={onSaveBankMfsAccounts}
            financeCashMovements={financeCashMovements}
            onSaveFinanceCashMovements={onSaveFinanceCashMovements}
            financePayables={financePayables}
            onSaveFinancePayables={onSaveFinancePayables || noop}
            financeReceivables={financeReceivables}
            onSaveFinanceReceivables={onSaveFinanceReceivables || noop}
            financialTransactions={financialTransactions}
            onSaveFinancialTransactions={onSaveFinancialTransactions || noop}
            onSaveOrder={onSaveOrder}
            onSaveSettlement={onSaveSettlement}
            onSaveReturn={onSaveReturn}
            userName={userName}
            onNotify={onNotify}
            lang={lang}
          />
        )}

        {paymentHubTab === 'advances' && (
          <FinanceAdvancesView
            financeAdvances={financeAdvances}
            onSaveFinanceAdvances={onSaveFinanceAdvances || noop}
            customers={customers}
            suppliers={suppliers}
            bankMfsAccounts={bankMfsAccounts}
            onSaveBankMfsAccounts={onSaveBankMfsAccounts}
            financeCashMovements={financeCashMovements}
            onSaveFinanceCashMovements={onSaveFinanceCashMovements}
            financialTransactions={financialTransactions}
            onSaveFinancialTransactions={onSaveFinancialTransactions || noop}
            userName={userName}
            onNotify={onNotify}
            lang={lang}
          />
        )}
      </div>
    );
  }

  // 4. INCOME & EXPENSES (3 Internal Tabs)
  if (
    pageId === 'income_entries' ||
    pageId === 'expense_entries' ||
    pageId === 'expenses' ||
    pageId === 'expense_categories'
  ) {
    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-3 rounded-2xl border border-[var(--admin-border)] flex flex-wrap gap-1.5 text-xs">
          {(
            [
              ['income', 'Income'],
              ['expenses', 'Expenses'],
              ['categories', 'Categories'],
            ] as [IncomeExpenseTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setIncomeExpTab(id)}
              className={`px-3.5 py-2 rounded-xl border cursor-pointer ${incomeExpTab === id ? ACTIVE_TAB_CLS : INACTIVE_TAB_CLS}`}
            >
              {label}
            </button>
          ))}
        </div>

        <FinanceIncomeCashAccountsView
          mode={incomeExpTab}
          expenses={expenses}
          onSaveExpense={onSaveExpense}
          onSaveExpenses={onSaveExpenses}
          financeIncomeEntries={financeIncomeEntries}
          onSaveFinanceIncomeEntries={onSaveFinanceIncomeEntries || noop}
          financeCategories={financeCategories}
          onSaveFinanceCategories={onSaveFinanceCategories || noop}
          financeCashMovements={financeCashMovements}
          onSaveFinanceCashMovements={onSaveFinanceCashMovements || noop}
          bankMfsAccounts={bankMfsAccounts}
          onSaveBankMfsAccounts={onSaveBankMfsAccounts || noop}
          financeAccountTransfers={financeAccountTransfers}
          onExecuteFinanceTransfer={onExecuteFinanceTransfer}
          journalEntries={journalEntries}
          financialTransactions={financialTransactions}
          onSaveFinancialTransactions={onSaveFinancialTransactions}
          financeBudgets={financeBudgets}
          auditLogs={auditLogs}
          userName={userName}
          userRole={userRole}
          staffGrantedPermissions={staffGrantedPermissions}
          onNotify={onNotify}
          onNavigate={onNavigate}
          lang={lang}
        />
      </div>
    );
  }

  // 5. CASH & BANKING (2 Internal Tabs)
  if (
    pageId === 'accounts_cashbook' ||
    pageId === 'cash_management' ||
    pageId === 'bank_settlement_accounts' ||
    pageId === 'payouts_transfers'
  ) {
    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-3 rounded-2xl border border-[var(--admin-border)] flex flex-wrap gap-1.5 text-xs">
          {(
            [
              ['cash', 'Cash'],
              ['accounts', 'Accounts'],
            ] as [CashBankingTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCashBankTab(id)}
              className={`px-3.5 py-2 rounded-xl border cursor-pointer ${cashBankTab === id ? ACTIVE_TAB_CLS : INACTIVE_TAB_CLS}`}
            >
              {label}
            </button>
          ))}
        </div>

        <FinanceIncomeCashAccountsView
          mode={cashBankTab}
          expenses={expenses}
          onSaveExpense={onSaveExpense}
          onSaveExpenses={onSaveExpenses}
          financeIncomeEntries={financeIncomeEntries}
          onSaveFinanceIncomeEntries={onSaveFinanceIncomeEntries || noop}
          financeCategories={financeCategories}
          onSaveFinanceCategories={onSaveFinanceCategories || noop}
          financeCashMovements={financeCashMovements}
          onSaveFinanceCashMovements={onSaveFinanceCashMovements || noop}
          bankMfsAccounts={bankMfsAccounts}
          onSaveBankMfsAccounts={onSaveBankMfsAccounts || noop}
          financeAccountTransfers={financeAccountTransfers}
          onExecuteFinanceTransfer={onExecuteFinanceTransfer}
          journalEntries={journalEntries}
          financialTransactions={financialTransactions}
          onSaveFinancialTransactions={onSaveFinancialTransactions}
          financeBudgets={financeBudgets}
          auditLogs={auditLogs}
          userName={userName}
          userRole={userRole}
          staffGrantedPermissions={staffGrantedPermissions}
          onNotify={onNotify}
          onNavigate={onNavigate}
          lang={lang}
        />
      </div>
    );
  }

  // 6. ACCOUNTING (3 Internal Tabs: Ledger, Chart of Accounts, Journal Entries)
  if (
    pageId === 'financial_audit_logs' ||
    pageId === 'financial_ledger' ||
    pageId === 'chart_of_accounts' ||
    pageId === 'coa' ||
    pageId === 'journal_entries' ||
    pageId === 'journal'
  ) {
    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-3 rounded-2xl border border-[var(--admin-border)] flex flex-wrap gap-1.5 text-xs">
          {(
            [
              ['ledger', 'Ledger'],
              ['coa', 'Chart of Accounts'],
              ['journal', 'Journal Entries'],
            ] as [AccountingTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setAccountingTab(id)}
              className={`px-3.5 py-2 rounded-xl border cursor-pointer ${accountingTab === id ? ACTIVE_TAB_CLS : INACTIVE_TAB_CLS}`}
            >
              {label}
            </button>
          ))}
        </div>

        {accountingTab === 'ledger' && (
          <FinanceIncomeCashAccountsView
            mode="ledger"
            expenses={expenses}
            onSaveExpense={onSaveExpense}
            onSaveExpenses={onSaveExpenses}
            financeIncomeEntries={financeIncomeEntries}
            onSaveFinanceIncomeEntries={onSaveFinanceIncomeEntries || noop}
            financeCategories={financeCategories}
            onSaveFinanceCategories={onSaveFinanceCategories || noop}
            financeCashMovements={financeCashMovements}
            onSaveFinanceCashMovements={onSaveFinanceCashMovements || noop}
            bankMfsAccounts={bankMfsAccounts}
            onSaveBankMfsAccounts={onSaveBankMfsAccounts || noop}
            financeAccountTransfers={financeAccountTransfers}
            onExecuteFinanceTransfer={onExecuteFinanceTransfer}
            journalEntries={journalEntries}
            financialTransactions={financialTransactions}
            onSaveFinancialTransactions={onSaveFinancialTransactions}
            financeBudgets={financeBudgets}
            auditLogs={auditLogs}
            userName={userName}
            userRole={userRole}
            staffGrantedPermissions={staffGrantedPermissions}
            onNotify={onNotify}
            onNavigate={(nextPage) => {
              if (nextPage === 'chart_of_accounts') setAccountingTab('coa');
              else if (nextPage === 'journal_entries') setAccountingTab('journal');
              else onNavigate(nextPage);
            }}
            lang={lang}
          />
        )}

        {accountingTab === 'coa' && (
          <FinanceChartOfAccountsView
            accounts={chartOfAccounts}
            onSaveAccounts={onSaveChartOfAccounts || noop}
            journalEntries={journalEntries}
            bankMfsAccounts={bankMfsAccounts}
            orders={activeOrders}
            expenses={expenses}
            purchases={purchases}
            returns={returns}
            onNavigate={(nextPage) => {
              if (nextPage === 'journal_entries') setAccountingTab('journal');
              else onNavigate(nextPage);
            }}
            onNotify={onNotify}
            lang={lang}
          />
        )}

        {accountingTab === 'journal' && (
          <FinanceJournalEntriesView
            entries={journalEntries}
            onSaveEntries={onSaveJournalEntries || noop}
            accounts={chartOfAccounts}
            userName={userName}
            onNavigate={(nextPage) => {
              if (nextPage === 'chart_of_accounts') setAccountingTab('coa');
              else onNavigate(nextPage);
            }}
            onNotify={onNotify}
            lang={lang}
          />
        )}
      </div>
    );
  }

  // 7. TAX & BUDGET (2 Internal Tabs: Tax, Budget)
  if (
    pageId === 'tax_management' ||
    pageId === 'tax' ||
    pageId === 'vat' ||
    pageId === 'finance_budget' ||
    pageId === 'budget'
  ) {
    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-3 rounded-2xl border border-[var(--admin-border)] flex flex-wrap gap-1.5 text-xs">
          {(
            [
              ['tax', 'Tax'],
              ['budget', 'Budget'],
            ] as [TaxBudgetTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTaxBudgetTab(id)}
              className={`px-3.5 py-2 rounded-xl border cursor-pointer ${taxBudgetTab === id ? ACTIVE_TAB_CLS : INACTIVE_TAB_CLS}`}
            >
              {label}
            </button>
          ))}
        </div>

        {taxBudgetTab === 'tax' ? (
          <FinanceTaxView
            config={config}
            onSaveConfig={onSaveConfig}
            taxRules={taxRules}
            onSaveTaxRules={onSaveTaxRules || noop}
            taxRecords={taxRecords}
            onSaveTaxRecords={onSaveTaxRecords || noop}
            orders={activeOrders}
            expenses={expenses}
            purchases={purchases}
            onNotify={onNotify}
            lang={lang}
          />
        ) : (
          <FinanceBudgetView
            budgets={financeBudgets}
            onSaveBudgets={onSaveFinanceBudgets || noop}
            expenses={expenses}
            orders={activeOrders}
            products={products}
            onNavigate={onNavigate}
            onNotify={onNotify}
            lang={lang}
          />
        )}
      </div>
    );
  }

  // 8. REPORTS (19 Real-Data Views + Read-Only Finance Activity Log)
  return (
    <FinanceReportsView
      orders={activeOrders}
      products={products}
      expenses={expenses}
      purchases={purchases}
      returns={returns}
      beautyBookings={beautyBookings}
      bankMfsAccounts={bankMfsAccounts}
      chartOfAccounts={chartOfAccounts}
      journalEntries={journalEntries}
      financialTransactions={financialTransactions}
      financeIncomeEntries={financeIncomeEntries}
      financePayables={financePayables}
      financeReceivables={financeReceivables}
      financeCashMovements={financeCashMovements}
      financeAccountTransfers={financeAccountTransfers}
      financeBudgets={financeBudgets}
      taxRecords={taxRecords}
      reconciliations={reconciliations}
      financeReconBatches={financeReconBatches}
      auditLogs={auditLogs}
      onNotify={onNotify}
      lang={lang}
    />
  );
};

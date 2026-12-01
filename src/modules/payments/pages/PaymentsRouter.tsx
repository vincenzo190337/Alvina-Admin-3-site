/**
 * ALVINA ERP - PAYMENTS & FINANCE MODULE ROUTER
 * Full accounting & treasury suite: Overview, Unified Transactions Ledger,
 * Payment Methods & Server-Side Gateways, Statement Reconciliation, Payables,
 * Receivables + COD Settlements, Refunds, Income, Expenses, Categories,
 * Cash Register, Bank/MFS Accounts + Atomic Transfers, General Ledger & Audit Trail,
 * Chart of Accounts, Journal Entries, Tax Management, Budgets & Financial Reports.
 */

import React, { useMemo } from 'react';
import { FinanceChartOfAccountsView } from '../components/FinanceChartOfAccountsView';
import { FinanceJournalEntriesView } from '../components/FinanceJournalEntriesView';
import { FinanceTaxView } from '../components/FinanceTaxView';
import { FinanceBudgetView } from '../components/FinanceBudgetView';
import { FinanceOverviewDashboard } from '../components/FinanceOverviewDashboard';
import { FinanceTransactionsView } from '../components/FinanceTransactionsView';
import { FinanceMethodsAndReconView } from '../components/FinanceMethodsAndReconView';
import { FinancePayablesReceivablesRefundsView } from '../components/FinancePayablesReceivablesRefundsView';
import { FinanceIncomeCashAccountsView } from '../components/FinanceIncomeCashAccountsView';
import { FinanceReportsView } from '../components/FinanceReportsView';
import {
  BankMfsAccount,
  BeautyBooking,
  CodSettlement,
  ExpenseRecord,
  FinanceAccountRecord,
  FinanceAccountTransfer,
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
  Supplier,
  SystemConfig,
  WebsitePaymentConfig,
} from '../../../types';

interface PaymentsRouterProps {
  pageId: string;
  orders: Order[];
  products?: Product[];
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
  onSaveExpense: (exp: ExpenseRecord) => void;
  onSaveReconciliation: (rec: ReconciliationRecord) => void;
  onSaveSettlement?: (st: CodSettlement) => void;
  onSaveReturn?: (ret: ReturnRefund) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
  lang?: 'en' | 'bn';
}

export const PaymentsRouter: React.FC<PaymentsRouterProps> = ({
  pageId,
  orders,
  products = [],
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
  onSavePaymentGatewayCredentials,
  onTestPaymentGateway,
  onExecuteFinanceTransfer,
  onVerifyBankTransfer,
  paymentConfig,
  onSavePaymentConfig,
  config,
  onSaveConfig,
  userName = 'Admin',
  onSaveExpense,
  onSaveReconciliation,
  onSaveSettlement,
  onSaveReturn,
  onNotify,
  onNavigate,
  lang = 'en',
}) => {
  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAt), [orders]);
  const noop = () => {};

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
        onNavigate={onNavigate}
        lang={lang}
      />
    );
  }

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

  if (pageId === 'payment_verification' || pageId === 'payment_methods') {
    return (
      <FinanceMethodsAndReconView
        mode="methods"
        orders={activeOrders}
        bankMfsAccounts={bankMfsAccounts}
        paymentMethods={paymentMethods}
        onSavePaymentMethods={onSavePaymentMethods || noop}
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
    );
  }

  if (pageId === 'reconciliation' || pageId === 'failed_payments' || pageId === 'disputes_chargebacks') {
    return (
      <FinanceMethodsAndReconView
        mode="reconcile"
        orders={activeOrders}
        bankMfsAccounts={bankMfsAccounts}
        paymentMethods={paymentMethods}
        onSavePaymentMethods={onSavePaymentMethods || noop}
        paymentConfig={paymentConfig}
        onSavePaymentConfig={onSavePaymentConfig}
        reconciliations={reconciliations}
        onSaveReconciliation={onSaveReconciliation}
        financeReconBatches={financeReconBatches}
        onSaveFinanceReconBatches={onSaveFinanceReconBatches || noop}
        userName={userName}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  if (pageId === 'supplier_payments' || pageId === 'payables') {
    return (
      <FinancePayablesReceivablesRefundsView
        mode="payables"
        orders={activeOrders}
        purchases={purchases}
        suppliers={suppliers}
        returns={returns}
        settlements={settlements}
        beautyBookings={beautyBookings}
        bankMfsAccounts={bankMfsAccounts}
        financePayables={financePayables}
        onSaveFinancePayables={onSaveFinancePayables || noop}
        financeReceivables={financeReceivables}
        onSaveFinanceReceivables={onSaveFinanceReceivables || noop}
        financialTransactions={financialTransactions}
        onSaveFinancialTransactions={onSaveFinancialTransactions || noop}
        onSaveSettlement={onSaveSettlement}
        onSaveReturn={onSaveReturn}
        userName={userName}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  if (pageId === 'cod_settlements_pay' || pageId === 'receivables' || pageId === 'customer_vendor_dues') {
    return (
      <FinancePayablesReceivablesRefundsView
        mode="receivables"
        orders={activeOrders}
        purchases={purchases}
        suppliers={suppliers}
        returns={returns}
        settlements={settlements}
        beautyBookings={beautyBookings}
        bankMfsAccounts={bankMfsAccounts}
        financePayables={financePayables}
        onSaveFinancePayables={onSaveFinancePayables || noop}
        financeReceivables={financeReceivables}
        onSaveFinanceReceivables={onSaveFinanceReceivables || noop}
        financialTransactions={financialTransactions}
        onSaveFinancialTransactions={onSaveFinancialTransactions || noop}
        onSaveSettlement={onSaveSettlement}
        onSaveReturn={onSaveReturn}
        userName={userName}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  if (pageId === 'refunds') {
    return (
      <FinancePayablesReceivablesRefundsView
        mode="refunds"
        orders={activeOrders}
        purchases={purchases}
        suppliers={suppliers}
        returns={returns}
        settlements={settlements}
        beautyBookings={beautyBookings}
        bankMfsAccounts={bankMfsAccounts}
        financePayables={financePayables}
        onSaveFinancePayables={onSaveFinancePayables || noop}
        financeReceivables={financeReceivables}
        onSaveFinanceReceivables={onSaveFinanceReceivables || noop}
        financialTransactions={financialTransactions}
        onSaveFinancialTransactions={onSaveFinancialTransactions || noop}
        onSaveSettlement={onSaveSettlement}
        onSaveReturn={onSaveReturn}
        userName={userName}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  if (
    pageId === 'income_entries' ||
    pageId === 'expense_entries' ||
    pageId === 'expenses' ||
    pageId === 'expense_categories' ||
    pageId === 'accounts_cashbook' ||
    pageId === 'cash_management' ||
    pageId === 'bank_settlement_accounts' ||
    pageId === 'payouts_transfers' ||
    pageId === 'financial_audit_logs' ||
    pageId === 'financial_ledger'
  ) {
    const modeMap: Record<string, 'income' | 'expenses' | 'categories' | 'cash' | 'accounts' | 'ledger'> = {
      income_entries: 'income',
      expense_entries: 'expenses',
      expenses: 'expenses',
      expense_categories: 'categories',
      accounts_cashbook: 'cash',
      cash_management: 'cash',
      bank_settlement_accounts: 'accounts',
      payouts_transfers: 'accounts',
      financial_audit_logs: 'ledger',
      financial_ledger: 'ledger',
    };
    return (
      <FinanceIncomeCashAccountsView
        mode={modeMap[pageId] || 'ledger'}
        expenses={expenses}
        onSaveExpense={onSaveExpense}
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
        financeBudgets={financeBudgets}
        userName={userName}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  if (pageId === 'chart_of_accounts' || pageId === 'coa') {
    return (
      <FinanceChartOfAccountsView
        accounts={chartOfAccounts}
        onSaveAccounts={onSaveChartOfAccounts || noop}
        journalEntries={journalEntries}
        bankMfsAccounts={bankMfsAccounts}
        orders={activeOrders}
        expenses={expenses}
        purchases={purchases}
        returns={returns}
        onNavigate={onNavigate}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  if (pageId === 'journal_entries' || pageId === 'journal') {
    return (
      <FinanceJournalEntriesView
        entries={journalEntries}
        onSaveEntries={onSaveJournalEntries || noop}
        accounts={chartOfAccounts}
        userName={userName}
        onNavigate={onNavigate}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

  if (pageId === 'tax_management' || pageId === 'tax' || pageId === 'vat') {
    return (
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
    );
  }

  if (pageId === 'finance_budget' || pageId === 'budget') {
    return (
      <FinanceBudgetView
        budgets={financeBudgets}
        onSaveBudgets={onSaveFinanceBudgets || noop}
        expenses={expenses}
        orders={activeOrders}
        onNavigate={onNavigate}
        onNotify={onNotify}
        lang={lang}
      />
    );
  }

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
      onNotify={onNotify}
      lang={lang}
    />
  );
};

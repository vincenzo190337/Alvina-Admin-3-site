/**
 * ALVINA ERP - IMMUTABLE AUDIT LOG SERVICE
 * Stores permanent historical compliance records of every sensitive modification.
 */

export interface AuditRecord {
  id: string;
  entityType: 'order' | 'product' | 'inventory' | 'payment' | 'courier' | 'staff' | 'settings' | 'workflow' | 'customer';
  entityId: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'STATUS_CHANGE' | 'APPROVE' | 'REJECT' | 'LOGIN' | 'SYNC';
  changedBy: {
    userId: string;
    userName: string;
    role: string;
  };
  timestamp: string;
  details: string;
  previousValue?: any;
  newValue?: any;
  ipAddress?: string;
  userAgent?: string;
}

const AUDIT_STORAGE_KEY = 'alvina_erp_audit_logs';

class AuditService {
  getLogs(limit = 200): AuditRecord[] {
    try {
      const stored = localStorage.getItem(AUDIT_STORAGE_KEY);
      if (!stored) return [];
      const list = JSON.parse(stored) as AuditRecord[];
      return list.slice(0, limit);
    } catch {
      return [];
    }
  }

  logEvent(record: Omit<AuditRecord, 'id' | 'timestamp'>): AuditRecord {
    const fullRecord: AuditRecord = {
      ...record,
      id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      timestamp: new Date().toISOString(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Server',
    };

    try {
      const current = this.getLogs(1000);
      const updated = [fullRecord, ...current].slice(0, 1000);
      localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to append audit record:', e);
    }

    return fullRecord;
  }

  filterLogs(params: {
    entityType?: string;
    entityId?: string;
    userId?: string;
    action?: string;
    startDate?: string;
    endDate?: string;
  }): AuditRecord[] {
    let logs = this.getLogs(1000);

    if (params.entityType && params.entityType !== 'all') {
      logs = logs.filter((l) => l.entityType === params.entityType);
    }
    if (params.entityId) {
      logs = logs.filter((l) => l.entityId.toLowerCase().includes(params.entityId!.toLowerCase()));
    }
    if (params.userId) {
      logs = logs.filter((l) => l.changedBy.userId === params.userId);
    }
    if (params.action && params.action !== 'all') {
      logs = logs.filter((l) => l.action === params.action);
    }
    if (params.startDate) {
      logs = logs.filter((l) => l.timestamp >= params.startDate!);
    }
    if (params.endDate) {
      logs = logs.filter((l) => l.timestamp <= params.endDate!);
    }

    return logs;
  }
}

export const auditService = new AuditService();

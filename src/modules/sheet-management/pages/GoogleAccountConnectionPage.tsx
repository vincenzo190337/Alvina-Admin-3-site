import React, { useState } from 'react';
import { CheckCircle2, FileText, Loader2, Plug, RefreshCw, ShieldAlert, Unplug } from 'lucide-react';
import type { GoogleAccountRecord, SheetManagementStateBundle } from '../../../types';
import {
  connectGoogleWorkspaceAccount,
  forgetGoogleAccessToken,
  hasActiveGoogleAccessToken,
} from '../../../services/google/googleWorkspaceAuth';
import { sheetManagementApi, type DiscoveredGoogleFile } from '../../../services/api/sheetManagementApi';
import { getSyncStatusBadgeClass } from '../utils/formulaEngine';

interface Props {
  state: SheetManagementStateBundle;
  onStateUpdated: (next: SheetManagementStateBundle) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const GoogleAccountConnectionPage: React.FC<Props> = ({
  state,
  onStateUpdated,
  onNotify,
}) => {
  const [busy, setBusy] = useState(false);
  const [confirmDisconnectEmail, setConfirmDisconnectEmail] = useState<string | null>(null);
  const [driveFilesByAccount, setDriveFilesByAccount] = useState<Record<string, DiscoveredGoogleFile[]>>({});

  const handleOAuthConnect = async (hintEmail?: string) => {
    setBusy(true);
    try {
      const oauth = await connectGoogleWorkspaceAccount(hintEmail);
      const res = await sheetManagementApi.saveGoogleAccount({
        email: oauth.email,
        displayName: oauth.displayName,
        photoURL: oauth.photoURL,
        scopes: oauth.scopes,
        action: hintEmail ? 'reconnect' : 'connect',
      });
      onStateUpdated(res.state);
      onNotify?.('success', `Google account ${oauth.email} connected and ready for live sync.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Google sign-in canceled or failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSafeDisconnect = async () => {
    if (!confirmDisconnectEmail) return;
    setBusy(true);
    try {
      const acc = state.googleAccounts.find((a) => a.email === confirmDisconnectEmail);
      const res = await sheetManagementApi.saveGoogleAccount({
        email: confirmDisconnectEmail,
        displayName: acc?.displayName || confirmDisconnectEmail,
        scopes: acc?.scopes || [],
        action: 'disconnect',
      });
      forgetGoogleAccessToken(confirmDisconnectEmail);
      onStateUpdated(res.state);
      setConfirmDisconnectEmail(null);
      onNotify?.('info', `Disconnected ${confirmDisconnectEmail} safely. Google Drive files untouched.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to disconnect account.');
    } finally {
      setBusy(false);
    }
  };

  const handleListDriveFiles = async (email: string) => {
    setBusy(true);
    try {
      const res = await sheetManagementApi.discoverGoogleFiles(email);
      setDriveFilesByAccount((prev) => ({ ...prev, [email]: res.files || [] }));
      onNotify?.('success', `Loaded ${res.files?.length || 0} Google Sheets, Docs & PDFs for ${email}.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Session expired — click Reconnect Google Account first.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Connection Action Header */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Plug className="w-5 h-5 text-[#0F2342] dark:text-[#60A5FA]" />
            Google Account Connection (OAuth 2.0)
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Authorize one or more Google accounts with Drive & Sheets scopes. Access tokens remain strictly in active session memory and are never written to client storage.
          </p>
        </div>

        {/* Official Google Sign-In Button styling */}
        <button
          type="button"
          disabled={busy}
          onClick={() => handleOAuthConnect()}
          className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-[#1F1F1F] border border-[#747775] text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50 shrink-0"
        >
          {busy ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#4285F4]" />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.585-5.17 3.585-8.97z" />
              <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96h-3.98v3.14C3.515 21.3 7.565 24 12.255 24z" />
              <path fill="#FBBC05" d="M5.535 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62h-3.98C.725 8.27.255 10.09.255 12s.47 3.73 1.3 5.38l3.98-3.14z" />
              <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0 7.565 0 3.515 2.7 1.555 6.62l3.98 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
            </svg>
          )}
          <span>Sign in with Google</span>
        </button>
      </div>

      {/* Connected Google Accounts */}
      <div className="space-y-3">
        {state.googleAccounts.length === 0 ? (
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-10 text-center space-y-2">
            <Plug className="w-8 h-8 mx-auto text-[var(--admin-text-muted)] opacity-50" />
            <div className="text-sm font-bold text-[var(--admin-text)]">No Google accounts connected yet</div>
            <p className="text-xs text-[var(--admin-text-muted)] max-w-md mx-auto">
              Click "Sign in with Google" above to authorize Google Drive & Sheets API access for live two-way spreadsheet synchronization.
            </p>
          </div>
        ) : (
          state.googleAccounts.map((acc: GoogleAccountRecord) => {
            const sessionTokenLive = hasActiveGoogleAccessToken(acc.email);
            const effectiveStatus =
              acc.status === 'Disconnected'
                ? 'Disconnected'
                : sessionTokenLive
                ? acc.status
                : 'Token Expired';
            const files = driveFilesByAccount[acc.email] || [];

            return (
              <div
                key={acc.id}
                className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {acc.photoURL ? (
                      <img src={acc.photoURL} alt={acc.displayName} className="w-11 h-11 rounded-full object-cover border border-[var(--admin-border)]" />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#0F2342] text-white keep-white flex items-center justify-center font-bold text-sm">
                        {acc.displayName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-[var(--admin-text)]">{acc.displayName}</span>
                        <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${getSyncStatusBadgeClass(effectiveStatus)}`}>
                          {effectiveStatus}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--admin-text-muted)]">{acc.email}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                        Connected by {acc.connectedBy} · {new Date(acc.connectedAt).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleOAuthConnect(acc.email)}
                      className="px-3 py-1.5 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      {effectiveStatus === 'Connected' ? 'Refresh Token' : 'Reconnect'}
                    </button>
                    {acc.status !== 'Disconnected' && (
                      <>
                        <button
                          type="button"
                          disabled={busy || !sessionTokenLive}
                          onClick={() => handleListDriveFiles(acc.email)}
                          className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Load Drive Files
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmDisconnectEmail(acc.email)}
                          className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-500/20 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Unplug className="w-3.5 h-3.5" />
                          Disconnect
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Scopes & Expiry warning */}
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-semibold text-[var(--admin-text-muted)]">Authorized Scopes:</span>
                  {acc.scopes.map((sc) => (
                    <span key={sc} className="px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)]">
                      {sc.replace('https://www.googleapis.com/auth/', '')}
                    </span>
                  ))}
                </div>

                {!sessionTokenLive && acc.status !== 'Disconnected' && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>Browser session restarted or OAuth token expired. Click "Reconnect" to resume live Google Sheets & Drive API operations.</span>
                  </div>
                )}

                {files.length > 0 && (
                  <div className="rounded-xl border border-[var(--admin-border)] overflow-hidden">
                    <div className="px-3.5 py-2 bg-[var(--admin-surface-alt)] text-[11px] font-bold text-[var(--admin-text)]">
                      Discovered Google Sheets, Docs & PDFs ({files.length})
                    </div>
                    <div className="max-h-48 overflow-y-auto divide-y divide-[var(--admin-border)] text-xs">
                      {files.map((f) => (
                        <div key={f.id} className="px-3.5 py-2 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--admin-text)] truncate">{f.name}</div>
                            <div className="text-[10px] font-mono text-[var(--admin-text-muted)] truncate">{f.mimeType}</div>
                          </div>
                          {f.webViewLink && (
                            <a
                              href={f.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-bold text-[#0F2342] dark:text-[#60A5FA] shrink-0 hover:underline"
                            >
                              Open →
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Disconnect confirmation modal */}
      {confirmDisconnectEmail && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">Safe Disconnect Google Account</h4>
            <p className="text-xs text-[var(--admin-text-muted)]">
              Disconnecting <strong>{confirmDisconnectEmail}</strong> removes the live sync session from ALVINA and marks linked spreadsheets as Disabled. Your Google Drive files and Google Sheets are never deleted.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDisconnectEmail(null)}
                className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSafeDisconnect}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white keep-white text-xs font-bold cursor-pointer flex items-center gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Confirm Disconnect
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

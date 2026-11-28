import React, { useState } from 'react';
import { WebsiteLead, WebsiteCustomerFeedback, Language } from '../types';
import {
  UserCheck,
  ShoppingCart,
  Phone,
  MessageSquare,
  Search,
  Plus,
  Trash2,
  ArrowRight,
  Eye,
} from 'lucide-react';
import { WhatsAppChatModal } from '../components/WhatsAppChatModal';

interface WebsiteLeadsViewProps {
  leads: WebsiteLead[];
  onSaveLead: (lead: WebsiteLead) => void;
  onDeleteLead: (id: number) => void;
  onConvertToOrder?: (lead: WebsiteLead) => void;
  websiteCustomerFeedback?: WebsiteCustomerFeedback[];
  onSaveWebsiteCustomerFeedback?: (fb: WebsiteCustomerFeedback) => void;
  lang?: Language;
}

export const WebsiteLeadsView: React.FC<WebsiteLeadsViewProps> = ({
  leads,
  onSaveLead,
  onDeleteLead,
  onConvertToOrder,
  websiteCustomerFeedback = [],
  onSaveWebsiteCustomerFeedback,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [searchTerm, setSearchTerm] = useState('');
  const [filterActivity, setFilterActivity] = useState<string>('All');
  const [chatTarget, setChatTarget] = useState<{ phone: string; name: string } | null>(null);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newDress, setNewDress] = useState('');
  const [newCartTotal, setNewCartTotal] = useState<number>(3200);
  const [newActivity, setNewActivity] = useState<WebsiteLead['activityType']>('Added to Cart');
  const [leadFormError, setLeadFormError] = useState<string | null>(null);

  const filteredLeads = leads.filter((l) => {
    const matchesSearch =
      l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.phone.includes(searchTerm) ||
      l.viewedDress.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesActivity = filterActivity === 'All' || l.activityType === filterActivity;
    return matchesSearch && matchesActivity;
  });

  const handleCreateManualLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim() || !newDress.trim()) {
      setLeadFormError(isBn ? 'কাস্টমার নাম, ফোন ও পছন্দের ড্রেস পূরণ করুন!' : 'Please enter customer name, phone, and viewed product.');
      return;
    }
    setLeadFormError(null);

    const lead: WebsiteLead = {
      id: Date.now(),
      name: newName.trim(),
      phone: newPhone.trim(),
      viewedDress: newDress.trim(),
      cartItems: [
        {
          name: newDress.trim(),
          size: '38',
          price: Number(newCartTotal) || 2800,
        },
      ],
      cartTotal: Number(newCartTotal) || 2800,
      timestamp: new Date().toISOString(),
      activityType: newActivity,
      status: 'New Lead',
    };

    onSaveLead(lead);
    setIsManualModalOpen(false);
    setNewName('');
    setNewPhone('');
    setNewDress('');
  };

  const handleStatusChange = (lead: WebsiteLead, status: WebsiteLead['status']) => {
    onSaveLead({ ...lead, status });
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#60A5FA]" />
            <span>{isBn ? 'ভিজিটর লিড ও ড্রপ-কার্ট' : 'Visitor Leads'}</span>
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsManualModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isBn ? 'নতুন লিড এন্ট্রি' : 'New Lead Entry'}</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <span className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'মোট ক্যাপচার করা লিড' : 'Total Captured Leads'}</span>
          <div className="text-xl font-bold text-[var(--admin-text)] mt-1">{leads.length}</div>
          <span className="text-[10px] text-[#60A5FA]">{isBn ? 'সক্রিয় ভিজিটর' : 'Active Visitors'}</span>
        </div>
        <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <span className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'ড্রপ / পরিত্যক্ত কার্ট' : 'Dropped / Abandoned Carts'}</span>
          <div className="text-xl font-bold text-[#f59e0b] mt-1">
            {leads.filter((l) => l.activityType === 'Added to Cart').length}
          </div>
          <span className="text-[10px] text-[var(--admin-text-muted)]">{isBn ? 'কার্টে ড্রেস রেখে গেছে' : 'Items left in cart'}</span>
        </div>
        <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <span className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'চেকআউট পেজ লিডস' : 'Checkout Initiated'}</span>
          <div className="text-xl font-bold text-rose-400 mt-1">
            {leads.filter((l) => l.activityType === 'Initiated Checkout').length}
          </div>
          <span className="text-[10px] text-[var(--admin-text-muted)]">{isBn ? 'অর্ডারের খুব কাছাকাছি' : 'High intent prospects'}</span>
        </div>
        <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <span className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'সম্ভাব্য বিক্রয় মূল্য' : 'Potential Pipeline Value'}</span>
          <div className="text-xl font-bold text-[#10b981] mt-1 font-mono">
            ৳{leads.reduce((s, l) => s + l.cartTotal, 0).toLocaleString()}
          </div>
          <span className="text-[10px] text-[var(--admin-success-text)]">{isBn ? 'রিকভারি টার্গেট' : 'Recovery Target'}</span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={isBn ? 'নাম, ফোন নম্বর বা ড্রেস দিয়ে খুঁজুন...' : 'Search by name, phone, or product...'}
            className="w-full pl-9 pr-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          {['All', 'Added to Cart', 'Initiated Checkout', 'Viewed Product'].map((act) => (
            <button
              key={act}
              onClick={() => setFilterActivity(act)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                filterActivity === act
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)]'
              }`}
            >
              {isBn
                ? act === 'All'
                  ? 'সকল লিড'
                  : act === 'Added to Cart'
                  ? 'কার্টে যুক্ত'
                  : act === 'Initiated Checkout'
                  ? 'চেকআউট পেজ'
                  : 'পণ্য ভিউ'
                : act === 'All'
                ? 'All Leads'
                : act}
            </button>
          ))}
        </div>
      </div>

      {/* Leads Table */}
      <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                <th className="py-3 px-4 font-semibold">{isBn ? 'গ্রাহকের নাম ও ফোন' : 'Visitor & Phone'}</th>
                <th className="py-3 px-4 font-semibold">{isBn ? 'পছন্দকৃত ড্রেস ও আইটেম' : 'Viewed / Cart Items'}</th>
                <th className="py-3 px-4 font-semibold">{isBn ? 'কার্ট ভ্যালু' : 'Cart Value'}</th>
                <th className="py-3 px-4 font-semibold">{isBn ? 'ওয়েবসাইট অ্যাক্টিভিটি' : 'Activity'}</th>
                <th className="py-3 px-4 font-semibold">{isBn ? 'সময় ও তারিখ' : 'Date'}</th>
                <th className="py-3 px-4 font-semibold">{isBn ? 'ফলো-আপ স্ট্যাটাস' : 'Follow-up Status'}</th>
                <th className="py-3 px-4 font-semibold text-right">{isBn ? 'হোয়াটসঅ্যাপ ও অ্যাকশন' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'কোনো লিড রেকর্ড পাওয়া যায়নি।' : 'No website leads recorded yet.'}
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-[var(--admin-text)] text-sm">{lead.name}</div>
                      <div className="font-mono text-xs text-[#60A5FA] flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" />
                        <span>{lead.phone}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-medium text-[var(--admin-soft-text)]">{lead.viewedDress}</div>
                      {lead.cartItems && lead.cartItems.length > 0 && (
                        <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                          Size: {lead.cartItems[0]?.size || '38'} · {lead.cartItems.length} item(s)
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 font-mono font-bold text-[#10b981]">
                      ৳{lead.cartTotal.toLocaleString()}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                          lead.activityType === 'Initiated Checkout'
                            ? 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] border border-[var(--admin-error-border)]'
                            : lead.activityType === 'Added to Cart'
                            ? 'bg-[var(--admin-warning-bg)] text-[#fcd34d] border border-[var(--admin-warning-border)]'
                            : 'bg-[var(--admin-info-bg)] text-[var(--admin-info-text)] border border-[var(--admin-border)]'
                        }`}
                      >
                        {lead.activityType === 'Added to Cart' && <ShoppingCart className="w-3 h-3" />}
                        {lead.activityType === 'Initiated Checkout' && <ArrowRight className="w-3 h-3" />}
                        {lead.activityType === 'Viewed Product' && <Eye className="w-3 h-3" />}
                        <span>{lead.activityType}</span>
                      </span>
                    </td>

                    <td className="py-3 px-4 text-[var(--admin-text-muted)] font-mono text-[11px]">
                      {lead.timestamp.slice(0, 10)}
                    </td>

                    <td className="py-3 px-4">
                      <select
                        value={lead.status}
                        onChange={(e) => handleStatusChange(lead, e.target.value as any)}
                        className="px-2 py-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[11px] text-[var(--admin-text)] outline-none"
                      >
                        <option value="New Lead">{isBn ? 'নতুন লিড (New)' : 'New Lead'}</option>
                        <option value="WhatsApp Contacted">{isBn ? 'মেসেজ পাঠানো হয়েছে' : 'WhatsApp Contacted'}</option>
                        <option value="Converted to Order">{isBn ? 'অর্ডার সম্পন্ন হয়েছে' : 'Converted to Order'}</option>
                        <option value="Dismissed">{isBn ? 'বাতিল' : 'Dismissed'}</option>
                      </select>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setChatTarget({ phone: lead.phone, name: lead.name })}
                          className="px-2.5 py-1.5 rounded-lg bg-[#25D366]/20 text-[#25D366] hover:bg-[#25D366] hover:text-white font-bold transition-all flex items-center gap-1 cursor-pointer"
                          title={isBn ? 'সরাসরি হোয়াটসঅ্যাপ মেসেজ পাঠান' : 'Send WhatsApp message'}
                        >
                          <MessageSquare className="w-3.5 h-3.5 fill-current" />
                          <span>WhatsApp</span>
                        </button>

                        {onConvertToOrder && (
                          <button
                            onClick={() => onConvertToOrder(lead)}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[#2563EB] hover:text-white font-semibold transition-all cursor-pointer"
                            title={isBn ? 'অর্ডারে রূপান্তর করুন' : 'Convert to order'}
                          >
                            {isBn ? 'অর্ডার তৈরি' : 'Create Order'}
                          </button>
                        )}

                        <button
                          onClick={() => onDeleteLead(lead.id)}
                          className="p-1.5 rounded-lg text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)] transition-colors cursor-pointer"
                          title={isBn ? 'মুছে ফেলুন' : 'Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Feedback Summary if synced */}
      {websiteCustomerFeedback.length > 0 && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[var(--admin-text)] uppercase tracking-wider">
              Storefront Customer Inquiries ({websiteCustomerFeedback.length})
            </h3>
            <span className="text-[11px] font-mono text-amber-400">
              {websiteCustomerFeedback.filter((f) => f.status === 'New').length} Pending
            </span>
          </div>
          <div className="divide-y divide-[var(--admin-border)] text-xs">
            {websiteCustomerFeedback.slice(0, 4).map((fb) => (
              <div key={fb.id} className="py-2 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-[var(--admin-text)] truncate">
                    {fb.customerName} · {fb.subject}
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] truncate">{fb.message}</div>
                </div>
                {onSaveWebsiteCustomerFeedback ? (
                  <select
                    value={fb.status}
                    onChange={(e) =>
                      onSaveWebsiteCustomerFeedback({
                        ...fb,
                        status: e.target.value as WebsiteCustomerFeedback['status'],
                      })
                    }
                    className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)]"
                  >
                    <option value="New">New</option>
                    <option value="Reviewed">Reviewed</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#2563EB]/15 text-[#60A5FA]">
                    {fb.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Manual Lead Modal */}
      {isManualModalOpen && (
        <div className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs">
            <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#60A5FA]" />
              <span>{isBn ? 'নতুন কাস্টমার লিড যুক্ত করুন' : 'Add Manual Customer Lead'}</span>
            </h3>

            <form onSubmit={handleCreateManualLead} className="space-y-3">
              {leadFormError && (
                <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-semibold">
                  {leadFormError}
                </div>
              )}
              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'গ্রাহকের নাম *' : 'Customer Name *'}</label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Customer Full Name"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ফোন নম্বর *' : 'Phone Number *'}</label>
                <input
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'দেখা বা কার্টে রাখা ড্রেস *' : 'Viewed or Cart Product *'}</label>
                <input
                  required
                  value={newDress}
                  onChange={(e) => setNewDress(e.target.value)}
                  placeholder="e.g. Three-Piece Cotton Block Print"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'কার্ট মূল্য (৳)' : 'Cart Value (৳)'}</label>
                  <input
                    type="number"
                    value={newCartTotal}
                    onChange={(e) => setNewCartTotal(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'অ্যাক্টিভিটি লেভেল' : 'Activity Level'}</label>
                  <select
                    value={newActivity}
                    onChange={(e) => setNewActivity(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  >
                    <option value="Added to Cart">Added to Cart</option>
                    <option value="Initiated Checkout">Initiated Checkout</option>
                    <option value="Viewed Product">Viewed Product</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsManualModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#2563EB] text-white font-bold hover:bg-[#1D4ED8] cursor-pointer"
                >
                  {isBn ? 'লিড সেভ করুন' : 'Save Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WhatsApp Chat Modal */}
      {chatTarget && (
        <WhatsAppChatModal
          isOpen={true}
          onClose={() => setChatTarget(null)}
          defaultPhone={chatTarget.phone}
          defaultCustomerName={chatTarget.name}
        />
      )}
    </div>
  );
};

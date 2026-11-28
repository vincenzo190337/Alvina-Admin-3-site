/**
 * ALVINA ERP - CATEGORIES MANAGEMENT VIEW
 * Manage all 8 primary departments and nested subcategories,
 * sort order, visibility, category banners, icons and SEO tags without code changes.
 */

import React, { useState } from 'react';
import { DynamicCategory, Language } from '../types';
import {
  Layers,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  Sparkles,
  Tag,
  Check,
  Image as ImageIcon,
  FolderTree,
} from 'lucide-react';

interface CategoriesManagementViewProps {
  categories: DynamicCategory[];
  onSaveCategory: (category: DynamicCategory) => void;
  onDeleteCategory: (id: string) => void;
  lang?: Language;
}

const DEPARTMENTS: DynamicCategory['mainDepartment'][] = [
  "Women's Clothing",
  "Girls' Clothing",
  'Jewellery',
  'Skincare',
  'Makeup & Beauty',
  'Hair & Personal Care',
  'Bags & Accessories',
  'Footwear',
];

export const CategoriesManagementView: React.FC<CategoriesManagementViewProps> = ({
  categories,
  onSaveCategory,
  onDeleteCategory,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [selectedDept, setSelectedDept] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<DynamicCategory | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [banglaName, setBanglaName] = useState('');
  const [mainDepartment, setMainDepartment] = useState<DynamicCategory['mainDepartment']>("Women's Clothing");
  const [subcategoriesText, setSubcategoriesText] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [isActive, setIsActive] = useState(true);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setName('');
    setBanglaName('');
    setMainDepartment("Women's Clothing");
    setSubcategoriesText('');
    setSortOrder(String(categories.length + 1));
    setIsActive(true);
    setSeoTitle('');
    setSeoDescription('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: DynamicCategory) => {
    setEditingCategory(c);
    setName(c.name);
    setBanglaName(c.banglaName);
    setMainDepartment(c.mainDepartment);
    setSubcategoriesText(c.subcategories.join(', '));
    setSortOrder(String(c.sortOrder));
    setIsActive(c.isActive);
    setSeoTitle(c.seoTitle || '');
    setSeoDescription(c.seoDescription || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const subcats = subcategoriesText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const savedCategory: DynamicCategory = {
      id: editingCategory ? editingCategory.id : `cat-${Date.now()}`,
      name: name.trim(),
      banglaName: banglaName.trim() || name.trim(),
      mainDepartment,
      subcategories: subcats,
      sortOrder: Number(sortOrder) || 1,
      isActive,
      seoTitle: seoTitle.trim(),
      seoDescription: seoDescription.trim(),
    };

    onSaveCategory(savedCategory);
    setIsModalOpen(false);
  };

  const filteredCategories = categories.filter((c) => {
    const matchesDept = selectedDept === 'All' || c.mainDepartment === selectedDept;
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.banglaName.includes(searchTerm) ||
      c.subcategories.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesDept && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <FolderTree className="w-5 h-5 text-[var(--admin-text)]" />
            <span>{isBn ? 'ডাইনামিক ক্যাটাগরি ও সাব-ক্যাটাগরি কন্ট্রোল' : 'Dynamic Categories & Subcategories'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'কোড পরিবর্তন ছাড়াই আলভিনা ফ্যাশন, জুয়েলারি ও বিউটির ক্যাটাগরি সাজান ও নতুন সাব-ক্যাটাগরি যোগ করুন'
              : 'Add, reorder, edit and activate categories and nested subcategories for the website'}
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--admin-accent)] hover:bg-[var(--admin-accent-hover)] text-[var(--admin-accent-text)] font-bold text-xs shadow-md transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isBn ? 'নতুন ক্যাটাগরি যোগ করুন' : '+ Add New Category'}</span>
        </button>
      </div>

      {/* Filter Tabs by Department */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setSelectedDept('All')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            selectedDept === 'All'
              ? 'bg-[var(--admin-accent)] text-[var(--admin-accent-text)] shadow-md'
              : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)]'
          }`}
        >
          {isBn ? 'সকল ডিপার্টমেন্ট' : 'All Departments'}
        </button>
        {DEPARTMENTS.map((dept) => (
          <button
            key={dept}
            onClick={() => setSelectedDept(dept)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              selectedDept === dept
                ? 'bg-[var(--admin-accent)] text-[var(--admin-accent-text)] shadow-md'
                : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)]'
            }`}
          >
            {dept}
          </button>
        ))}
      </div>

      {/* Search Bar */}
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
        <input
          type="text"
          placeholder={isBn ? 'ক্যাটাগরি বা সাবক্যাটাগরি খুঁজুন...' : 'Search categories...'}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl pl-9 pr-3 py-2 text-xs text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] focus:outline-none focus:border-[var(--admin-accent)]"
        />
      </div>

      {/* Categories Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCategories.map((c) => (
          <div
            key={c.id}
            className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:border-[var(--admin-border)] transition-all space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold text-[var(--admin-text-muted)] uppercase tracking-wider block">
                  {c.mainDepartment}
                </span>
                <h4 className="text-base font-bold text-[var(--admin-text)] mt-0.5">{c.name}</h4>
                <div className="text-xs text-[var(--admin-text)]">{c.banglaName}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    c.isActive
                      ? 'bg-[var(--admin-surface)] text-[var(--admin-text)] border-[var(--admin-border)]'
                      : 'bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)] border-[var(--admin-border)]'
                  }`}
                >
                  {c.isActive ? 'Active' : 'Hidden'}
                </span>
              </div>
            </div>

            {/* Subcategories Tags */}
            <div className="space-y-1.5">
              <span className="text-[10px] text-[var(--admin-text-muted)] block font-medium">
                সাব-ক্যাটাগরি ({c.subcategories.length} টি):
              </span>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                {c.subcategories.map((sub, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border border-[var(--admin-border)]"
                  >
                    {sub}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-[var(--admin-border)] flex items-center justify-between text-xs">
              <span className="text-[var(--admin-text-muted)] text-[10px]">অর্ডার ক্রমানুসার: #{c.sortOrder}</span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenEdit(c)}
                  className="flex items-center gap-1 text-[var(--admin-text)] hover:text-[var(--admin-text-muted)] transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>এডিট</span>
                </button>
                <button
                  onClick={() => onDeleteCategory(c.id)}
                  className="flex items-center gap-1 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ডিলিট</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Category Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] p-6 rounded-3xl space-y-4 text-[var(--admin-text)] my-8">
            <h4 className="text-base font-bold flex items-center gap-2">
              <Layers className="w-4 h-4 text-[var(--admin-text)]" />
              <span>{editingCategory ? 'ক্যাটাগরি সম্পাদনা করুন' : 'নতুন ক্যাটাগরি যোগ করুন'}</span>
            </h4>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs text-[var(--admin-text-muted)] block mb-1">মূল ডিপার্টমেন্ট (Main Department)</label>
                <select
                  value={mainDepartment}
                  onChange={(e) => setMainDepartment(e.target.value as any)}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)]"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[var(--admin-text-muted)] block mb-1">ক্যাটাগরি নাম (English)</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Three-Piece"
                    className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="text-xs text-[var(--admin-text-muted)] block mb-1">ক্যাটাগরি নাম (বাংলা)</label>
                  <input
                    type="text"
                    value={banglaName}
                    onChange={(e) => setBanglaName(e.target.value)}
                    placeholder="যেমন: থ্রি-পিস কালেকশন"
                    className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-[var(--admin-text-muted)] block mb-1">
                  সাব-ক্যাটাগরি তালিকা (কমা দিয়ে লিখুন)
                </label>
                <textarea
                  rows={3}
                  value={subcategoriesText}
                  onChange={(e) => setSubcategoriesText(e.target.value)}
                  placeholder="Cotton, Silk, Lawn, Party Wear, Summer Special..."
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl p-3 text-xs text-[var(--admin-text)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[var(--admin-text-muted)] block mb-1">সিরিয়াল / সাজানোর ক্রম (Order)</label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)]"
                  />
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="catActive"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 accent-[var(--admin-accent)] rounded cursor-pointer"
                  />
                  <label htmlFor="catActive" className="text-xs text-[var(--admin-text)] cursor-pointer">
                    ওয়েবসাইটে সক্রিয় রাখুন (Active)
                  </label>
                </div>
              </div>

              {/* SEO Tags */}
              <div className="space-y-2 pt-2 border-t border-[var(--admin-border)]">
                <span className="text-[11px] font-bold text-[var(--admin-text-muted)] uppercase block">
                  এসইও ও গুগল সার্চ অপ্টিমাইজেশন (ঐচ্ছিক)
                </span>
                <input
                  type="text"
                  placeholder="Meta SEO Title"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-1.5 text-xs text-[var(--admin-text)]"
                />
                <input
                  type="text"
                  placeholder="Meta Description"
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-1.5 text-xs text-[var(--admin-text)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)]"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs bg-[var(--admin-accent)] text-[var(--admin-accent-text)] font-bold hover:bg-[var(--admin-accent-hover)] cursor-pointer"
                >
                  {editingCategory ? 'আপডেট করুন' : 'ক্যাটাগরি সেভ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

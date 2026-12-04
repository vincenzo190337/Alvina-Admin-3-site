import React, { useState } from 'react';
import { Sparkles, Plus, Trash2, MapPin, Eye, Check } from 'lucide-react';
import {
  Language,
  Product,
  ShopLookConfig,
  ShopLookItem,
  ShopLookProductPin,
} from '../../types';
import { INITIAL_SHOP_LOOK_CONFIG } from '../../data/initialData';
import { GalleryImageField } from '../../components/media/GalleryImageField';

interface WebsiteShopTheLookViewProps {
  shopLookConfig?: ShopLookConfig;
  onSaveShopLookConfig?: (next: ShopLookConfig) => void;
  products: Product[];
  onNavigate?: (pageId: string) => void;
  lang?: Language;
}

export const WebsiteShopTheLookView: React.FC<WebsiteShopTheLookViewProps> = ({
  shopLookConfig = INITIAL_SHOP_LOOK_CONFIG,
  onSaveShopLookConfig,
  products,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [editingLookId, setEditingLookId] = useState<string | null>(
    shopLookConfig.items[0]?.id || null
  );
  const [newPinProductId, setNewPinProductId] = useState<number>(products[0]?.id || 0);
  const [newPinRole, setNewPinRole] = useState<string>('Kurti');
  const [newPinSize, setNewPinSize] = useState<string>('38');

  const activeLook =
    shopLookConfig.items.find((l) => l.id === editingLookId) ||
    shopLookConfig.items[0] ||
    null;

  const updateLook = (lookId: string, patch: Partial<ShopLookItem>) => {
    onSaveShopLookConfig?.({
      ...shopLookConfig,
      items: shopLookConfig.items.map((it) => (it.id === lookId ? { ...it, ...patch } : it)),
    });
  };

  const handleAddLook = () => {
    const firstProd = products[0];
    const created: ShopLookItem = {
      id: `look-${Date.now()}`,
      title: 'New Curated Look',
      division: 'Dress',
      modelImage: '/src/assets/images/lookbook_festive_ensemble_1795194794865.jpg',
      description: 'Complete curated ALVINA ensemble.',
      bundlePrice: firstProd ? firstProd.price : 4500,
      discountPercent: 10,
      sizeOptions: ['36', '38', '40', '42', '44'],
      allowIndividualPurchase: true,
      sortOrder: shopLookConfig.items.length + 1,
      status: 'Active',
      products: firstProd
        ? [{ productId: firstProd.id, roleLabel: 'Kurti', xPercent: 48, yPercent: 38, defaultSize: '38' }]
        : [],
    };
    onSaveShopLookConfig?.({
      ...shopLookConfig,
      items: [created, ...shopLookConfig.items],
    });
    setEditingLookId(created.id);
  };

  const handleImageClickAddPin = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activeLook || !newPinProductId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPercent = Math.max(5, Math.min(95, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const yPercent = Math.max(5, Math.min(95, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    const nextPins: ShopLookProductPin[] = [
      ...activeLook.products,
      {
        productId: newPinProductId,
        roleLabel: newPinRole.trim() || 'Item',
        xPercent,
        yPercent,
        defaultSize: newPinSize.trim() || 'Free Size',
      },
    ];
    updateLook(activeLook.id, { products: nextPins });
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Header & Global Settings */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#B83B5E]" />
              <span>{isBn ? 'শপ দ্য লুক' : 'Shop the Look'}</span>
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAddLook}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Look</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
            <span className="font-bold">Enable Shop the Look</span>
            <input
              type="checkbox"
              checked={shopLookConfig.enabled}
              onChange={(e) =>
                onSaveShopLookConfig?.({ ...shopLookConfig, enabled: e.target.checked })
              }
              className="accent-[#0F2342] w-4 h-4"
            />
          </label>
          <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
            <span className="font-bold">Hide Unnecessary Image Pins</span>
            <input
              type="checkbox"
              checked={shopLookConfig.hideUnnecessaryPins}
              onChange={(e) =>
                onSaveShopLookConfig?.({ ...shopLookConfig, hideUnnecessaryPins: e.target.checked })
              }
              className="accent-[#0F2342] w-4 h-4"
            />
          </label>
          <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
            <span className="font-bold">Enable Autoplay</span>
            <input
              type="checkbox"
              checked={shopLookConfig.autoplay}
              onChange={(e) =>
                onSaveShopLookConfig?.({ ...shopLookConfig, autoplay: e.target.checked })
              }
              className="accent-[#0F2342] w-4 h-4"
            />
          </label>
          <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between gap-2">
            <span className="font-bold">Autoplay (ms)</span>
            <input
              type="number"
              min={2000}
              step={500}
              value={shopLookConfig.autoplayIntervalMs}
              onChange={(e) =>
                onSaveShopLookConfig?.({
                  ...shopLookConfig,
                  autoplayIntervalMs: Math.max(2000, Number(e.target.value)),
                })
              }
              className="w-24 px-2 py-1 rounded-lg border border-[var(--admin-border)] font-mono text-right"
            />
          </div>
        </div>
      </div>

      {/* Look List + Visual Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-2">
          {shopLookConfig.items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setEditingLookId(item.id)}
              className={`w-full p-3 rounded-2xl border text-left flex items-center gap-3 cursor-pointer ${
                activeLook?.id === item.id
                  ? 'bg-[var(--admin-surface)] border-[#0F2342]'
                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'
              }`}
            >
              <img
                src={item.modelImage}
                alt={item.title}
                className="w-14 h-16 rounded-xl object-cover border border-[var(--admin-border)] shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-[var(--admin-text)] truncate">{item.title}</div>
                <div className="text-[11px] text-[var(--admin-text-muted)]">
                  {item.division} · {item.products.length} Pieces · ৳{item.bundlePrice.toLocaleString()}
                </div>
                <span
                  className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    item.status === 'Active'
                      ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                  }`}
                >
                  {item.status}
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8 p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
          {activeLook ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--admin-border)]">
                <h3 className="text-sm font-bold text-[var(--admin-text)]">Edit Look: {activeLook.title}</h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateLook(activeLook.id, {
                        status: activeLook.status === 'Active' ? 'Inactive' : 'Active',
                      })
                    }
                    className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{activeLook.status}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = shopLookConfig.items.filter((i) => i.id !== activeLook.id);
                      onSaveShopLookConfig?.({ ...shopLookConfig, items: next });
                      setEditingLookId(next[0]?.id || null);
                    }}
                    className="px-3 py-1.5 rounded-xl text-rose-500 border border-rose-500/30 font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={activeLook.title}
                  onChange={(e) => updateLook(activeLook.id, { title: e.target.value })}
                  placeholder="Look Name"
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)]"
                />
                <select
                  value={activeLook.division}
                  onChange={(e) => updateLook(activeLook.id, { division: e.target.value as any })}
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)]"
                >
                  <option value="Dress">Dress Look</option>
                  <option value="Skincare">Skincare Routine</option>
                  <option value="Mixed">Mixed Bundle</option>
                </select>
                <input
                  type="number"
                  value={activeLook.sortOrder}
                  onChange={(e) => updateLook(activeLook.id, { sortOrder: Number(e.target.value) })}
                  placeholder="Sort Order"
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)] font-mono"
                />
                <input
                  type="number"
                  value={activeLook.bundlePrice}
                  onChange={(e) => updateLook(activeLook.id, { bundlePrice: Number(e.target.value) })}
                  placeholder="Bundle Price (৳)"
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)] font-mono"
                />
                <input
                  type="number"
                  value={activeLook.discountPercent}
                  onChange={(e) => updateLook(activeLook.id, { discountPercent: Number(e.target.value) })}
                  placeholder="Discount %"
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)] font-mono"
                />
                <label className="px-3 py-2 rounded-xl border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                  <span>Allow Individual Add</span>
                  <input
                    type="checkbox"
                    checked={activeLook.allowIndividualPurchase}
                    onChange={(e) =>
                      updateLook(activeLook.id, { allowIndividualPurchase: e.target.checked })
                    }
                    className="accent-[#0F2342]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <GalleryImageField
                  label={isBn ? 'মডেল / লুক ছবি' : 'Model / Look Image'}
                  value={activeLook.modelImage}
                  onChange={(url) => updateLook(activeLook.id, { modelImage: url })}
                  folder="Banners"
                  previewShape="square"
                  lang={lang}
                />
                <input
                  type="text"
                  value={activeLook.sizeOptions.join(', ')}
                  onChange={(e) =>
                    updateLook(activeLook.id, {
                      sizeOptions: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="Sizes comma-separated (36, 38, 40...)"
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)] font-mono"
                />
              </div>

              <textarea
                rows={2}
                value={activeLook.description}
                onChange={(e) => updateLook(activeLook.id, { description: e.target.value })}
                placeholder="Look description..."
                className="w-full px-3 py-2 rounded-xl border border-[var(--admin-border)]"
              />

              {/* Visual Pin Placer + Included Pieces */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-[var(--admin-border)]">
                <div className="md:col-span-5 space-y-2">
                  <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#B83B5E]" />
                    <span>Click Photo to Place Product Pin</span>
                  </div>
                  <div
                    onClick={handleImageClickAddPin}
                    className="relative aspect-[3/4] rounded-xl overflow-hidden border border-[var(--admin-border)] cursor-crosshair select-none"
                  >
                    <img
                      src={activeLook.modelImage}
                      alt={activeLook.title}
                      className="w-full h-full object-cover"
                    />
                    {!shopLookConfig.hideUnnecessaryPins &&
                      activeLook.products.map((pin, idx) => (
                        <div
                          key={`${pin.productId}-${idx}`}
                          style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#B83B5E] text-white font-bold text-[10px] flex items-center justify-center border-2 border-white shadow"
                          title={pin.roleLabel}
                        >
                          {idx + 1}
                        </div>
                      ))}
                  </div>
                </div>

                <div className="md:col-span-7 space-y-3">
                  <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                    <div className="font-bold text-[var(--admin-text)]">Next Pin / Piece Configuration</div>
                    <select
                      value={newPinProductId}
                      onChange={(e) => setNewPinProductId(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-lg border border-[var(--admin-border)]"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (৳{p.offer > 0 && p.offer < p.price ? p.offer : p.price})
                        </option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newPinRole}
                        onChange={(e) => setNewPinRole(e.target.value)}
                        placeholder="Piece Role (e.g. Kurti, Pant, Dupatta)"
                        className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)]"
                      />
                      <input
                        type="text"
                        value={newPinSize}
                        onChange={(e) => setNewPinSize(e.target.value)}
                        placeholder="Default Size"
                        className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!newPinProductId) return;
                        updateLook(activeLook.id, {
                          products: [
                            ...activeLook.products,
                            {
                              productId: newPinProductId,
                              roleLabel: newPinRole.trim() || 'Piece',
                              xPercent: 50,
                              yPercent: 50,
                              defaultSize: newPinSize.trim() || '38',
                            },
                          ],
                        });
                      }}
                      className="w-full py-1.5 rounded-lg bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
                    >
                      + Add Piece Directly
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-bold text-[var(--admin-text)]">
                      Included Pieces ({activeLook.products.length})
                    </div>
                    {activeLook.products.map((pin, idx) => {
                      const prod = products.find((p) => p.id === pin.productId);
                      return (
                        <div
                          key={`${pin.productId}-${idx}`}
                          className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-[var(--admin-text)]">
                              #{idx + 1} {pin.roleLabel} — {prod?.name || `Product #${pin.productId}`}
                            </div>
                            <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                              Pos: {pin.xPercent}%, {pin.yPercent}% · Default Size: {pin.defaultSize || '38'}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              updateLook(activeLook.id, {
                                products: activeLook.products.filter((_, pIdx) => pIdx !== idx),
                              })
                            }
                            className="p-1.5 rounded-lg text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-[var(--admin-text-muted)]">
              Click "Add Look" to create your first curated Shop the Look ensemble.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

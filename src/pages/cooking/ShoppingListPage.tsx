import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Loader2,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { apiFetch } from '../../auth/apiClient';
import { useCooking } from '../../context/CookingContext';
import type { ShoppingCategory, ShoppingListItem } from '../../types/cookingPlatform';

const CATEGORIES: ShoppingCategory[] = [
  'Vegetables',
  'Fruits',
  'Dairy',
  'Meat',
  'Grains',
  'Spices',
  'Other',
];

const CATEGORY_COLORS: Record<ShoppingCategory, string> = {
  Vegetables: '#10b981',
  Fruits: '#fb923c',
  Dairy: '#38bdf8',
  Meat: '#f43f5e',
  Grains: '#eab308',
  Spices: '#c084fc',
  Other: '#94a3b8',
};

export const ShoppingListPage: React.FC = () => {
  const { showToast } = useCooking();
  const [items, setItems] = useState<ShoppingListItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [name, setName] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('1');
  const [unit, setUnit] = useState<string>('');
  const [category, setCategory] = useState<ShoppingCategory>('Vegetables');
  const [adding, setAdding] = useState<boolean>(false);
  const [hidePurchased, setHidePurchased] = useState<boolean>(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/shopping-list');
      if (res.ok) {
        const d = await res.json();
        setItems(Array.isArray(d.items) ? d.items : []);
      }
    } catch {
      showToast('Could not load shopping list.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    try {
      const res = await apiFetch('/api/shopping-list/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredientName: name.trim(),
          quantity: quantity.trim() || '1',
          unit: unit.trim(),
          category,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        showToast(d.error || 'Could not add item.', 'error');
        return;
      }
      setItems(Array.isArray(d.items) ? d.items : []);
      setName('');
      setQuantity('1');
      setUnit('');
      showToast('Item added to My List');
    } finally {
      setAdding(false);
    }
  };

  const togglePurchased = async (item: ShoppingListItem) => {
    const nextState = !item.isPurchased;
    setItems((prev) =>
      prev.map((i) => (i.itemId === item.itemId ? { ...i, isPurchased: nextState } : i))
    );
    const res = await apiFetch(`/api/shopping-list/items/${item.itemId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPurchased: nextState }),
    });
    if (!res.ok) {
      setItems((prev) =>
        prev.map((i) => (i.itemId === item.itemId ? { ...i, isPurchased: item.isPurchased } : i))
      );
      showToast('Could not update item.', 'error');
    }
  };

  const updateQuantity = async (item: ShoppingListItem, newQty: string) => {
    setItems((prev) =>
      prev.map((i) => (i.itemId === item.itemId ? { ...i, quantity: newQty } : i))
    );
    await apiFetch(`/api/shopping-list/items/${item.itemId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: newQty }),
    });
  };

  const removeItem = async (itemId: number) => {
    const res = await apiFetch(`/api/shopping-list/items/${itemId}`, { method: 'DELETE' });
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.itemId !== itemId));
    } else {
      showToast('Could not delete item.', 'error');
    }
  };

  const remainingCount = useMemo(() => items.filter((i) => !i.isPurchased).length, [items]);
  const purchasedCount = useMemo(() => items.filter((i) => i.isPurchased).length, [items]);

  const grouped = useMemo(() => {
    const visible = hidePurchased ? items.filter((i) => !i.isPurchased) : items;
    const map = new Map<ShoppingCategory, ShoppingListItem[]>();
    for (const cat of CATEGORIES) {
      const catItems = visible.filter((i) => i.category === cat);
      if (catItems.length > 0) map.set(cat, catItems);
    }
    return map;
  }, [items, hidePurchased]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#34d399]">
            <ShoppingBag className="w-4 h-4" />
            Smart Grocery Sync
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#eef4f0] mt-1">
            My List
          </h1>
          <p className="text-sm text-[#8ba396] mt-1 tabular-nums">
            <span className="text-[#6ee7b7] font-semibold">{remainingCount} remaining</span> ·{' '}
            {purchasedCount} purchased
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#c2d4ca] cursor-pointer">
          <input
            type="checkbox"
            checked={hidePurchased}
            onChange={(e) => setHidePurchased(e.target.checked)}
            className="accent-[#10b981] w-4 h-4 rounded"
          />
          Hide purchased items
        </label>
      </div>

      {/* Add Custom Item Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-2xl bg-[#111f18] border border-[#1f3328] p-4 grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add grocery item (e.g. Baby spinach)"
          className="sm:col-span-5 rounded-xl bg-[#0b1410] border border-[#233b2e] px-3.5 py-2.5 text-sm text-[#eef4f0] placeholder:text-[#5d7367]"
        />
        <input
          type="text"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="Qty"
          className="sm:col-span-2 rounded-xl bg-[#0b1410] border border-[#233b2e] px-3 py-2.5 text-sm text-[#eef4f0] tabular-nums"
        />
        <input
          type="text"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          placeholder="Unit (g, pcs)"
          className="sm:col-span-2 rounded-xl bg-[#0b1410] border border-[#233b2e] px-3 py-2.5 text-sm text-[#eef4f0]"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as ShoppingCategory)}
          className="sm:col-span-2 rounded-xl bg-[#0b1410] border border-[#233b2e] px-3 py-2.5 text-sm text-[#eef4f0]"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={adding}
          className="sm:col-span-1 rounded-xl bg-[#10b981] hover:bg-[#059669] disabled:opacity-60 text-[#052e16] font-semibold text-sm flex items-center justify-center py-2.5 px-3 cursor-pointer"
          aria-label="Add item to shopping list"
        >
          {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
        </button>
      </form>

      {loading ? (
        <div className="py-16 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#10b981]" />
        </div>
      ) : grouped.size === 0 ? (
        <div className="rounded-2xl bg-[#111f18] border border-dashed border-[#233b2e] p-10 text-center space-y-2">
          <ShoppingBag className="w-8 h-8 text-[#34d399] mx-auto" />
          <h2 className="font-display text-lg font-semibold text-[#eef4f0]">
            Your grocery list is clear
          </h2>
          <p className="text-sm text-[#8ba396] max-w-md mx-auto">
            Add items above, tap the bag icon on any recipe, or export your weekly meal plan ingredients here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {Array.from(grouped.entries()).map(([cat, catItems]) => (
            <section
              key={cat}
              className="rounded-2xl bg-[#111f18] border border-[#1f3328] overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-[#1c3025] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                  />
                  <h2 className="font-display text-sm font-semibold text-[#eef4f0]">{cat}</h2>
                </div>
                <span className="text-xs text-[#8ba396] tabular-nums">
                  {catItems.filter((i) => !i.isPurchased).length} left
                </span>
              </div>

              <ul className="divide-y divide-[#1a2b22]">
                {catItems.map((item) => (
                  <li
                    key={item.itemId}
                    className="px-4 py-3 flex items-center gap-3 hover:bg-[#14251c]/60 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => void togglePurchased(item)}
                      aria-label={
                        item.isPurchased
                          ? `Mark ${item.ingredientName} unpurchased`
                          : `Mark ${item.ingredientName} purchased`
                      }
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                        item.isPurchased
                          ? 'bg-[#10b981] border-[#34d399] text-[#052e16]'
                          : 'border-[#314c3d] bg-[#0b1410] hover:border-[#10b981]'
                      }`}
                    >
                      {item.isPurchased && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>

                    <span
                      className={`flex-1 text-sm ${
                        item.isPurchased ? 'line-through text-[#6f8679]' : 'text-[#eef4f0]'
                      }`}
                    >
                      {item.ingredientName}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        aria-label={`Quantity for ${item.ingredientName}`}
                        defaultValue={item.quantity}
                        onBlur={(e) => {
                          if (e.target.value !== item.quantity) {
                            void updateQuantity(item, e.target.value);
                          }
                        }}
                        className="w-16 rounded-lg bg-[#0b1410] border border-[#233b2e] px-2 py-1 text-xs text-[#dcfce7] text-right tabular-nums"
                      />
                      {item.unit && (
                        <span className="text-xs text-[#8ba396] w-10 truncate">{item.unit}</span>
                      )}
                      <button
                        type="button"
                        onClick={() => void removeItem(item.itemId)}
                        aria-label={`Remove ${item.ingredientName}`}
                        className="w-8 h-8 rounded-lg hover:bg-[#3f1d20] text-[#a5bbb0] hover:text-[#fca5a5] flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

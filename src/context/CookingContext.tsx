import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../auth/apiClient';
import type {
  NotificationItem,
  RecipeRecord,
  ShoppingCategory,
  UserProfileData,
} from '../types/cookingPlatform';
import { useAuth } from './AuthContext';

interface CookingContextValue {
  profile: UserProfileData | null;
  profileLoading: boolean;
  aiConfigured: boolean;
  paymentConfigured: boolean;
  unreadNotifications: number;
  notifications: NotificationItem[];
  selectedRecipe: RecipeRecord | null;
  toast: { message: string; type: 'success' | 'error' } | null;
  refreshProfile: () => Promise<UserProfileData | null>;
  saveProfile: (updates: Partial<UserProfileData>) => Promise<UserProfileData | null>;
  refreshNotifications: () => Promise<void>;
  openRecipe: (recipe: RecipeRecord) => void;
  closeRecipe: () => void;
  showToast: (message: string, type?: 'success' | 'error') => void;
  toggleRecipeFavorite: (recipeId: number) => Promise<boolean>;
  addIngredientsToList: (
    items: Array<{
      ingredientName: string;
      quantity?: string;
      unit?: string;
      category?: ShoppingCategory;
      sourceRecipeId?: number | null;
    }>,
    label?: string
  ) => Promise<void>;
}

const CookingContext = createContext<CookingContextValue | null>(null);

export const CookingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [profileLoading, setProfileLoading] = useState<boolean>(false);
  const [aiConfigured, setAiConfigured] = useState<boolean>(false);
  const [paymentConfigured, setPaymentConfigured] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeRecord | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3400);
  }, []);

  const refreshProfile = useCallback(async (): Promise<UserProfileData | null> => {
    if (!user) return null;
    setProfileLoading(true);
    try {
      const [profRes, statusRes] = await Promise.all([
        apiFetch('/api/profile'),
        apiFetch('/api/platform/status'),
      ]);
      if (statusRes.ok) {
        const st = await statusRes.json();
        setAiConfigured(Boolean(st.aiConfigured));
        setPaymentConfigured(Boolean(st.paymentConfigured));
      }
      if (profRes.ok) {
        const data = await profRes.json();
        setProfile(data.profile);
        return data.profile as UserProfileData;
      }
    } catch {
      // silent fallback
    } finally {
      setProfileLoading(false);
    }
    return null;
  }, [user]);

  const refreshNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiFetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void refreshProfile();
      void refreshNotifications();
    } else {
      setProfile(null);
      setNotifications([]);
      setSelectedRecipe(null);
    }
  }, [user, refreshProfile, refreshNotifications]);

  const saveProfile = useCallback(
    async (updates: Partial<UserProfileData>): Promise<UserProfileData | null> => {
      const res = await apiFetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Unable to save profile preferences.', 'error');
        return null;
      }
      setProfile(data.profile);
      void refreshNotifications();
      return data.profile as UserProfileData;
    },
    [refreshNotifications, showToast]
  );

  const toggleRecipeFavorite = useCallback(
    async (recipeId: number): Promise<boolean> => {
      const res = await apiFetch(`/api/recipes/${recipeId}/favorite`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not update favorite.', 'error');
        return false;
      }
      showToast(data.isFavorite ? 'Saved to Favorites' : 'Removed from Favorites');
      setSelectedRecipe((prev) =>
        prev && prev.recipeId === recipeId ? { ...prev, isFavorite: data.isFavorite } : prev
      );
      return Boolean(data.isFavorite);
    },
    [showToast]
  );

  const addIngredientsToList = useCallback(
    async (
      items: Array<{
        ingredientName: string;
        quantity?: string;
        unit?: string;
        category?: ShoppingCategory;
        sourceRecipeId?: number | null;
      }>,
      label?: string
    ) => {
      const res = await apiFetch('/api/shopping-list/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        showToast(d.error || 'Could not add items to shopping list.', 'error');
        return;
      }
      showToast(label || `Added ${items.length} item${items.length === 1 ? '' : 's'} to My List`);
    },
    [showToast]
  );

  const openRecipe = useCallback((recipe: RecipeRecord) => {
    setSelectedRecipe(recipe);
    void apiFetch(`/api/recipes/${recipe.recipeId}/interact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'view' }),
    }).catch(() => {});
  }, []);

  const closeRecipe = useCallback(() => setSelectedRecipe(null), []);

  const unreadNotifications = notifications.filter((n) => !n.isRead).length;

  return (
    <CookingContext.Provider
      value={{
        profile,
        profileLoading,
        aiConfigured,
        paymentConfigured,
        unreadNotifications,
        notifications,
        selectedRecipe,
        toast,
        refreshProfile,
        saveProfile,
        refreshNotifications,
        openRecipe,
        closeRecipe,
        showToast,
        toggleRecipeFavorite,
        addIngredientsToList,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 md:bottom-6 right-4 z-50 px-4 py-3 rounded-xl text-sm font-medium border shadow-lg transition-all ${
            toast.type === 'error'
              ? 'bg-[#2a1215] border-[#7f1d1d] text-[#fecaca]'
              : 'bg-[#0f291e] border-[#10b981]/50 text-[#d1fae5]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </CookingContext.Provider>
  );
};

export function useCooking(): CookingContextValue {
  const ctx = useContext(CookingContext);
  if (!ctx) throw new Error('useCooking must be used inside CookingProvider');
  return ctx;
}

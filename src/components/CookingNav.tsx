import React from 'react';
import {
  Activity,
  Bell,
  Calendar,
  Home,
  MoreHorizontal,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCooking } from '../context/CookingContext';
import type { PlatformPageId } from '../types/cookingPlatform';

interface CookingNavProps {
  currentPage: PlatformPageId;
  onNavigate: (page: PlatformPageId) => void;
}

const DESKTOP_LINKS: Array<{ id: PlatformPageId; label: string }> = [
  { id: 'cooking-home', label: 'Dashboard' },
  { id: 'ai-scan', label: 'AI Food Scan' },
  { id: 'ai-meal-planner', label: 'AI Meal Planner' },
  { id: 'diet-tracker', label: 'Diet Tracker' },
];

const MOBILE_LINKS: Array<{
  id: PlatformPageId;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'cooking-home', label: 'Home', icon: Home },
  { id: 'ai-scan', label: 'AI Scan', icon: Sparkles },
  { id: 'ai-meal-planner', label: 'Planner', icon: Calendar },
  { id: 'diet-tracker', label: 'Tracker', icon: Activity },
  { id: 'more', label: 'More', icon: MoreHorizontal },
];

export const CookingNav: React.FC<CookingNavProps> = ({ currentPage, onNavigate }) => {
  const { user } = useAuth();
  const { unreadNotifications, profile } = useCooking();

  const initial = (profile?.displayName || user?.displayName || 'S').charAt(0).toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-40 h-[68px] sm:h-[76px] bg-[#0b1410]/95 backdrop-blur-md border-b border-[#1c2f25]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => onNavigate('cooking-home')}
            aria-label="SMART MEAL ANALYZER Home"
            className="flex items-center h-full text-left shrink-0 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10b981] rounded-lg"
          >
            <img
              src="/assets/aistudio/smart_meal_logo_light.png"
              alt="SMART MEAL"
              className="h-14 sm:h-[64px] w-auto max-w-none object-contain shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
            />
          </button>

          {/* Desktop & Tablet Navigation */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
            {DESKTOP_LINKS.map((link) => {
              const active = currentPage === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onNavigate(link.id)}
                  className={`px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#162d22] text-[#6ee7b7]'
                      : 'text-[#a5bbb0] hover:text-[#eef4f0] hover:bg-[#12221a]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              aria-label={`Notifications${unreadNotifications > 0 ? `, ${unreadNotifications} unread` : ''}`}
              className={`relative w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                currentPage === 'notifications'
                  ? 'bg-[#162d22] text-[#6ee7b7]'
                  : 'bg-[#111f18] border border-[#1f3328] text-[#c2d4ca] hover:border-[#10b981]/50'
              }`}
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#fb923c] text-[#1c1006] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('more')}
              aria-label="Open profile and settings"
              className="w-9 h-9 rounded-xl bg-[#163024] border border-[#234736] hover:border-[#10b981] text-[#6ee7b7] text-sm font-bold flex items-center justify-center overflow-hidden cursor-pointer shrink-0"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={profile?.displayName || user.displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                initial
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#0b1410]/95 backdrop-blur-md border-t border-[#1c2f25] px-1 grid grid-cols-5"
      >
        {MOBILE_LINKS.map((item) => {
          const Icon = item.icon;
          const active =
            currentPage === item.id ||
            (item.id === 'more' &&
              (currentPage === 'notifications' ||
                currentPage === 'shopping-list'));
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                active ? 'text-[#34d399]' : 'text-[#8ba396]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};

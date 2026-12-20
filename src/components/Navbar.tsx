import React, { useState } from 'react';
import { LogOut, Menu, UserCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { PageId } from '../types/smartMeal';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
}

const NAV_ITEMS: Array<{ id: PageId; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'freshness-analysis', label: 'Freshness Analysis' },
  { id: 'label-scanner', label: 'Label Scanner' },
  { id: 'diet-tracker', label: 'Diet Tracker' },
  { id: 'contact', label: 'Contact' },
];

export const Navbar: React.FC<NavbarProps> = ({ currentPage, onNavigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const { user, logout, loadingAction } = useAuth();

  const handleSelect = (page: PageId) => {
    onNavigate(page);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const initials = (user?.displayName || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-[#e4e8e1]">
      <div className="relative z-[3] max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 lg:gap-4">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex items-center gap-2.5 text-left shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d] rounded-lg py-1 cursor-pointer"
          aria-label="SMART MEAL Home"
        >
          <img
            src="/assets/aistudio/smart_meal_logo_dark.png"
            alt="SMART MEAL"
            className="h-10 w-auto object-contain shrink-0"
          />
        </button>

        {/* Single-row Desktop Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden xl:flex items-center gap-3 2xl:gap-4 text-[13px] font-medium text-[#4a5d52]"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d] rounded ${
                  active
                    ? 'text-[#15803d] font-semibold'
                    : 'text-[#4a5d52] hover:text-[#14221b]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-[#15803d] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Desktop Profile + Logout */}
        {user && (
          <div className="hidden xl:flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl bg-[#f3f6f1] border border-[#e4e8e1]">
              {user.photoURL && !avatarError ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="w-6 h-6 rounded-full object-cover shrink-0"
                />
              ) : (
                <span className="w-6 h-6 rounded-full bg-[#15803d] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  {user.isGuest ? <UserCheck className="w-3.5 h-3.5" /> : initials}
                </span>
              )}
              <span className="text-xs font-semibold text-[#14221b] max-w-[90px] truncate">
                {user.displayName}
              </span>
              {user.isGuest && (
                <span className="text-[10px] font-semibold text-[#c2410c] bg-[#fff7ed] px-1.5 py-0.5 rounded shrink-0">
                  Guest
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={logout}
              disabled={loadingAction === 'logout'}
              title="Sign out"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#e4e8e1] bg-white hover:bg-[#fef2f2] hover:border-[#fecaca] hover:text-[#b91c1c] text-xs font-semibold text-[#43564b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        )}

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="xl:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#e4e8e1] text-[#14221b] hover:bg-[#f2f5f0] transition-colors shrink-0"
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile / Tablet Navigation Drawer */}
      {mobileOpen && (
        <div className="xl:hidden bg-white border-t border-[#e4e8e1] px-4 py-3 space-y-3">
          {user && (
            <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#f5f7f3] border border-[#e4e8e1]">
              <div className="flex items-center gap-2.5 min-w-0">
                {user.photoURL && !avatarError ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="w-8 h-8 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span className="w-8 h-8 rounded-full bg-[#15803d] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {user.isGuest ? <UserCheck className="w-4 h-4" /> : initials}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#14221b] truncate">{user.displayName}</p>
                  <p className="text-[11px] text-[#55695e] truncate">
                    {user.isGuest ? 'Guest Session' : user.email || 'Signed In'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void logout();
                }}
                disabled={loadingAction === 'logout'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#fecaca] bg-[#fef2f2] text-[#b91c1c] text-xs font-semibold shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          )}

          <nav
            aria-label="Mobile navigation"
            className="grid grid-cols-2 sm:grid-cols-3 gap-1.5"
          >
            {NAV_ITEMS.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`px-3 py-2.5 rounded-lg text-sm text-left font-medium transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'bg-[#edf7f0] text-[#15803d] font-semibold'
                      : 'text-[#394b41] hover:bg-[#f5f6f1]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
};

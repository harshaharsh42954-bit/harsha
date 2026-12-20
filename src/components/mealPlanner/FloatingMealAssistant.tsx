import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import { useMealPlanner } from '../../context/MealPlannerContext';
import type { PlatformPageId } from '../../types/cookingPlatform';
import { FoodixWheel, type FoodixMode } from './FoodixWheel';
import { PlannerChatPanel } from './PlannerChatPanel';

interface FloatingMealAssistantProps {
  currentPage: PlatformPageId;
  onNavigate: (page: PlatformPageId) => void;
  hasMobileBottomNav?: boolean;
}

const FOODIX_TAGLINE = 'Your Smart Companion for Better Nutrition.';
const FOODIX_WELCOME = "Hey! I'm FOODIX AI. Let's make your meals smarter.";

export const FloatingMealAssistant: React.FC<FloatingMealAssistantProps> = ({
  currentPage,
  onNavigate,
  hasMobileBottomNav = true,
}) => {
  const {
    floatingOpen,
    setFloatingOpen,
    floatingExpanded,
    setFloatingExpanded,
    chatMessages,
    chatLoading,
  } = useMealPlanner();

  const [hovered, setHovered] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isResponding, setIsResponding] = useState(false);
  const [panelMounted, setPanelMounted] = useState(floatingOpen);
  const [panelVisible, setPanelVisible] = useState(floatingOpen);

  const prevCountRef = useRef(chatMessages.length);
  const respondTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  // Smooth open / close transition mounting so closing collapses cleanly back into the wheel
  useEffect(() => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    if (floatingOpen) {
      setPanelMounted(true);
      const raf = window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setPanelVisible(true));
      });
      return () => window.cancelAnimationFrame(raf);
    }

    setPanelVisible(false);
    setIsListening(false);
    closeTimerRef.current = window.setTimeout(() => {
      setPanelMounted(false);
    }, 300);

    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, [floatingOpen]);

  // Brief calm responding glow when a new assistant reply arrives
  useEffect(() => {
    if (chatMessages.length > prevCountRef.current) {
      const latest = chatMessages[chatMessages.length - 1];
      if (latest?.role === 'assistant') {
        setIsResponding(true);
        if (respondTimerRef.current) window.clearTimeout(respondTimerRef.current);
        respondTimerRef.current = window.setTimeout(() => {
          setIsResponding(false);
        }, 3600);
      }
    }
    prevCountRef.current = chatMessages.length;
  }, [chatMessages]);

  useEffect(() => {
    return () => {
      if (respondTimerRef.current) window.clearTimeout(respondTimerRef.current);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!floatingOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFloatingOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [floatingOpen, setFloatingOpen]);

  const bottomOffsetClass = hasMobileBottomNav
    ? 'bottom-20 md:bottom-6'
    : 'bottom-5 md:bottom-6';

  const triggerMode: FoodixMode = chatLoading
    ? 'analyzing'
    : hovered
    ? 'hover'
    : isResponding
    ? 'responding'
    : 'idle';

  const panelWheelMode: FoodixMode = chatLoading
    ? 'analyzing'
    : isListening
    ? 'listening'
    : isResponding
    ? 'responding'
    : 'idle';

  const headerSubtitle = chatLoading
    ? 'Analysing your meal…'
    : isListening
    ? 'Listening…'
    : isResponding
    ? 'Here to help — ask a follow-up'
    : FOODIX_TAGLINE;

  const sizeClass = floatingExpanded
    ? 'inset-x-3 top-16 md:inset-x-auto md:top-auto md:right-6 md:w-[520px] md:h-[650px]'
    : 'inset-x-3 top-20 md:inset-x-auto md:top-auto md:right-6 md:w-[392px] md:h-[560px]';

  return (
    <>
      {/* Floating circular FOODIX AI nutrition wheel trigger */}
      <button
        type="button"
        onClick={() => setFloatingOpen(true)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        aria-label="Open FOODIX AI"
        aria-expanded={floatingOpen}
        aria-controls="foodix-ai-panel"
        className={`fixed right-3 md:right-5 ${bottomOffsetClass} z-40 group flex flex-col items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent cursor-pointer transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          floatingOpen
            ? 'opacity-0 scale-50 pointer-events-none'
            : 'opacity-100 scale-100'
        }`}
      >
        <div
          className="liquidGL relative flex items-center justify-center w-[78px] h-[78px] sm:w-[88px] sm:h-[88px] aspect-square rounded-full"
        >
          <div className="relative z-[3] w-full h-full flex items-center justify-center">
            <FoodixWheel
              mode={triggerMode}
              size={88}
              variant="floating"
              className="w-full h-full"
            />
          </div>

          {/* Subtle message counter when conversation has started */}
          {chatMessages.length > 0 && (
            <span
              className="absolute z-[4] top-1 right-1 min-w-[20px] h-5 px-1.5 rounded-full bg-[#059669] border-2 border-white text-white text-[10px] font-bold tabular-nums flex items-center justify-center shadow-[0_4px_12px_rgba(5,150,105,0.45)]"
              aria-label={`${chatMessages.length} messages`}
            >
              {chatMessages.length > 99 ? '99+' : chatMessages.length}
            </span>
          )}
        </div>

        {/* Hover / Focus glowing FOODIX AI pill label */}
        <span
          className={`pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#042318]/95 border border-[#34d399]/80 shadow-[0_6px_20px_rgba(16,185,129,0.5)] whitespace-nowrap transition-all duration-250 ease-out ${
            hovered || chatLoading
              ? 'opacity-100 translate-y-0 scale-100'
              : 'opacity-0 translate-y-1.5 scale-90'
          }`}
        >
          <svg
            viewBox="0 0 16 16"
            className="w-2.5 h-2.5 text-[#6ee7b7] shrink-0"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M8 0.5L9.9 6.1L15.5 8L9.9 9.9L8 15.5L6.1 9.9L0.5 8L6.1 6.1L8 0.5Z" />
          </svg>
          <span className="font-display text-[10px] font-bold tracking-[0.08em] text-white">
            FOODIX <span className="text-[#6ee7b7]">AI</span>
          </span>
        </span>
      </button>

      {/* Smoothly expanding green-and-white FOODIX AI chat panel */}
      {panelMounted && (
        <aside
          id="foodix-ai-panel"
          data-liquid-ignore=""
          role="dialog"
          aria-modal="false"
          aria-label="FOODIX AI Nutrition Assistant"
          className={`fixed ${sizeClass} ${bottomOffsetClass} z-50 origin-bottom-right rounded-3xl bg-white border border-[#cce6d7] shadow-[0_24px_64px_rgba(4,78,55,0.28),0_0_0_1px_rgba(16,185,129,0.12)] flex flex-col overflow-hidden text-[#0f2419] transition-[transform,opacity,width,height] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            panelVisible
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-75 translate-y-6 pointer-events-none'
          }`}
        >
          {/* Premium Emerald Header */}
          <div className="shrink-0 relative px-4 py-3.5 bg-gradient-to-r from-[#065f46] via-[#059669] to-[#10b981] text-white flex items-center justify-between gap-2 overflow-hidden">
            {/* Soft ambient header sheen */}
            <span
              className="pointer-events-none absolute -top-12 -right-8 w-36 h-36 rounded-full bg-emerald-200/20 blur-2xl"
              aria-hidden="true"
            />

            <div className="relative flex items-center gap-3 min-w-0">
              <span className="shrink-0 rounded-full bg-white/15 ring-2 ring-white/35 p-0.5 shadow-[0_6px_18px_rgba(2,44,34,0.3)]">
                <FoodixWheel variant="avatar" mode={panelWheelMode} size={42} />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-display text-[15px] font-bold tracking-wide text-white truncate">
                    FOODIX AI
                  </h2>
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      chatLoading
                        ? 'bg-[#fef08a] animate-ping'
                        : isListening
                        ? 'bg-[#a7f3d0] animate-pulse'
                        : 'bg-[#6ee7b7]'
                    }`}
                    aria-hidden="true"
                  />
                </div>
                <p className="text-[11px] text-emerald-50/95 truncate font-medium">
                  {headerSubtitle}
                </p>
              </div>
            </div>

            <div className="relative flex items-center gap-1 shrink-0">
              {currentPage !== 'ai-meal-planner' && (
                <button
                  type="button"
                  onClick={() => {
                    setFloatingOpen(false);
                    onNavigate('ai-meal-planner');
                  }}
                  title="Open full AI Meal Planner page"
                  aria-label="Open full AI Meal Planner page"
                  className="h-8 px-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Planner</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setFloatingExpanded(!floatingExpanded)}
                aria-label={floatingExpanded ? 'Minimize FOODIX AI window' : 'Expand FOODIX AI window'}
                className="hidden md:flex w-8 h-8 rounded-xl hover:bg-white/20 text-emerald-50 hover:text-white items-center justify-center transition-colors cursor-pointer"
              >
                {floatingExpanded ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setFloatingOpen(false)}
                aria-label="Close FOODIX AI"
                className="w-8 h-8 rounded-xl hover:bg-white/20 text-emerald-50 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Synced FOODIX AI Chat Body */}
          <div className="flex-1 min-h-0">
            <PlannerChatPanel
              compact={!floatingExpanded}
              theme="light"
              assistantName="FOODIX AI"
              welcomeMessage={FOODIX_WELCOME}
              onListeningChange={setIsListening}
            />
          </div>
        </aside>
      )}
    </>
  );
};

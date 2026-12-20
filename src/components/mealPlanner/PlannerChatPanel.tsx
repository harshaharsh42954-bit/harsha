import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChefHat,
  Send,
  Trash2,
  User,
} from 'lucide-react';
import { useMealPlanner } from '../../context/MealPlannerContext';
import { SUGGESTED_PLANNER_PROMPTS } from '../../types/mealPlanner';
import { FoodixWheel } from './FoodixWheel';

interface PlannerChatPanelProps {
  compact?: boolean;
  onAfterSend?: () => void;
  theme?: 'dark' | 'light';
  assistantName?: string;
  welcomeMessage?: string;
  onListeningChange?: (listening: boolean) => void;
}

export const PlannerChatPanel: React.FC<PlannerChatPanelProps> = ({
  compact = false,
  onAfterSend,
  theme = 'dark',
  assistantName = 'AI Meal Assistant',
  welcomeMessage,
  onListeningChange,
}) => {
  const {
    chatMessages,
    chatLoading,
    chatError,
    clearChatError,
    sendChatMessage,
    clearChat,
    activePlan,
  } = useMealPlanner();

  const [draft, setDraft] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const isLight = theme === 'light';

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [chatMessages.length, chatLoading]);

  useEffect(() => {
    onListeningChange?.(inputFocused && !chatLoading);
  }, [inputFocused, chatLoading, onListeningChange]);

  const submitPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 2 || chatLoading) return;
    setDraft('');
    onAfterSend?.();
    await sendChatMessage(trimmed);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitPrompt(draft);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitPrompt(draft);
    }
  };

  const lastMessage = chatMessages[chatMessages.length - 1];
  const lastFollowUps =
    !chatLoading && lastMessage?.role === 'assistant' && lastMessage.suggestedFollowUps?.length
      ? lastMessage.suggestedFollowUps
      : [];

  return (
    <div className={`flex flex-col h-full min-h-0 ${isLight ? 'bg-white text-[#0f2419]' : ''}`}>
      {/* Subtle Context Strip */}
      <div
        className={`flex items-center justify-between gap-2 border-b ${
          isLight
            ? 'border-[#d8ebe0] bg-[#f4faf6]'
            : 'border-[#1c2f25]'
        } ${compact ? 'px-3.5 py-2' : 'px-4 py-2.5'}`}
      >
        <p className={`text-xs truncate ${isLight ? 'text-[#3c6350] font-medium' : 'text-[#8ba396]'}`}>
          {activePlan
            ? `Context: ${activePlan.title} (${activePlan.durationDays}d)`
            : 'Food, nutrition, swaps & meal planning only'}
        </p>
        {chatMessages.length > 0 && (
          <button
            type="button"
            onClick={clearChat}
            className={`inline-flex items-center gap-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isLight
                ? 'text-[#4f7361] hover:text-[#dc2626]'
                : 'text-[#8ba396] hover:text-[#fca5a5]'
            }`}
            aria-label="Clear chat history"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
      </div>

      {/* Messages Viewport */}
      <div
        className={`flex-1 overflow-y-auto space-y-3 ${
          isLight ? 'bg-gradient-to-b from-[#f8fcfa] via-white to-[#f4faf6]' : ''
        } ${compact ? 'p-3.5' : 'p-4 sm:p-5'}`}
      >
        {chatMessages.length === 0 ? (
          <div className="space-y-4 py-2">
            <div
              className={
                isLight
                  ? 'rounded-2xl bg-[#effaf4] border border-[#cde9da] p-4 shadow-[0_6px_18px_rgba(16,185,129,0.08)] space-y-2'
                  : 'space-y-1.5'
              }
            >
              <div
                className={`inline-flex items-center gap-2 font-semibold ${
                  isLight ? 'text-[13px] text-[#047857]' : 'text-xs font-medium text-[#6ee7b7]'
                }`}
              >
                {isLight ? (
                  <FoodixWheel variant="avatar" mode="idle" size={26} />
                ) : (
                  <ChefHat className="w-4 h-4" />
                )}
                <span>{welcomeMessage || `Ask your ${assistantName}`}</span>
              </div>
              <p
                className={`leading-relaxed ${
                  isLight
                    ? `text-[#2c4a3b] ${compact ? 'text-[12.5px]' : 'text-sm'}`
                    : `text-[#c7d6ce] ${compact ? 'text-xs' : 'text-sm'}`
                }`}
              >
                Ask for recipe swaps, pantry meal ideas, allergy-safe alternatives, or prep tips.
                Conversations stay in this session only and are never stored in the database.
              </p>
            </div>

            <div className="space-y-2">
              <p className={`text-xs font-medium ${isLight ? 'text-[#4c725e]' : 'text-[#8ba396]'}`}>
                Suggested prompts
              </p>
              <div className="flex flex-col gap-1.5">
                {SUGGESTED_PLANNER_PROMPTS.slice(0, compact ? 3 : 4).map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void submitPrompt(prompt)}
                    disabled={chatLoading}
                    className={`text-left rounded-xl border px-3 py-2 text-xs transition-all cursor-pointer ${
                      isLight
                        ? 'bg-white hover:bg-[#ecfdf5] border-[#d3e8dc] hover:border-[#10b981] text-[#173626] shadow-[0_2px_8px_rgba(16,185,129,0.06)] hover:-translate-y-[1px]'
                        : 'bg-[#0d1712] hover:bg-[#15271e] border-[#1f3328] hover:border-[#10b981]/50 text-[#d6e4dc]'
                    }`}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          chatMessages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser &&
                  (isLight ? (
                    <span className="shrink-0 mt-0.5" aria-hidden="true">
                      <FoodixWheel
                        variant="avatar"
                        mode={msg.isRefusal ? 'idle' : 'responding'}
                        size={28}
                      />
                    </span>
                  ) : (
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        msg.isRefusal
                          ? 'bg-[#3b2615] text-[#fb923c]'
                          : 'bg-[#163024] text-[#6ee7b7]'
                      }`}
                      aria-hidden="true"
                    >
                      <ChefHat className="w-4 h-4" />
                    </span>
                  ))}

                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? isLight
                        ? 'bg-gradient-to-br from-[#10b981] to-[#059669] text-white font-medium rounded-tr-sm shadow-[0_6px_16px_rgba(16,185,129,0.28)]'
                        : 'bg-[#10b981] text-[#052e16] font-medium rounded-tr-sm'
                      : msg.isRefusal
                      ? isLight
                        ? 'bg-[#fff7ed] border border-[#fed7aa] text-[#7c2d12] rounded-tl-sm shadow-sm'
                        : 'bg-[#1d1812] border border-[#523922] text-[#f3dfc9] rounded-tl-sm'
                      : isLight
                      ? 'bg-white border border-[#d6ebe0] text-[#112a1d] rounded-tl-sm shadow-[0_4px_14px_rgba(15,36,25,0.06)]'
                      : 'bg-[#0d1712] border border-[#1f3328] text-[#e4efe9] rounded-tl-sm'
                  }`}
                >
                  {!isUser && msg.isRefusal && (
                    <p
                      className={`text-[11px] font-semibold mb-1 ${
                        isLight ? 'text-[#c2410c]' : 'text-[#fb923c]'
                      }`}
                    >
                      Off-topic / Safety notice
                    </p>
                  )}
                  <p className={compact ? 'text-[13px]' : 'text-sm'}>{msg.content}</p>
                </div>

                {isUser && (
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      isLight
                        ? 'bg-[#e6f6ed] text-[#047857]'
                        : 'bg-[#1c3327] text-[#a5bbb0]'
                    }`}
                    aria-hidden="true"
                  >
                    <User className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>
            );
          })
        )}

        {chatLoading && (
          <div className="flex items-start gap-2.5" aria-live="polite" aria-label={`${assistantName} is analyzing`}>
            {isLight ? (
              <span className="shrink-0 mt-0.5" aria-hidden="true">
                <FoodixWheel variant="avatar" mode="analyzing" size={30} />
              </span>
            ) : (
              <span className="w-7 h-7 rounded-lg bg-[#163024] text-[#6ee7b7] flex items-center justify-center shrink-0">
                <ChefHat className="w-4 h-4" />
              </span>
            )}
            <div
              className={`rounded-2xl rounded-tl-sm border px-4 py-3 flex items-center gap-2 ${
                isLight
                  ? 'bg-[#effaf4] border-[#b7e4cc] text-[#047857] shadow-sm'
                  : 'bg-[#0d1712] border-[#1f3328]'
              }`}
            >
              {isLight && (
                <span className="text-xs font-medium tracking-tight">Analysing meal…</span>
              )}
              <span className="flex items-center gap-1">
                <span
                  className={`w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:0ms] ${
                    isLight ? 'bg-[#059669]' : 'bg-[#6ee7b7]'
                  }`}
                />
                <span
                  className={`w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:150ms] ${
                    isLight ? 'bg-[#10b981]' : 'bg-[#6ee7b7]'
                  }`}
                />
                <span
                  className={`w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:300ms] ${
                    isLight ? 'bg-[#34d399]' : 'bg-[#6ee7b7]'
                  }`}
                />
              </span>
            </div>
          </div>
        )}

        {lastFollowUps.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1 pl-9">
            {lastFollowUps.map((followUp) => (
              <button
                key={followUp}
                type="button"
                onClick={() => void submitPrompt(followUp)}
                className={`text-left rounded-lg border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                  isLight
                    ? 'bg-[#ecfdf5] hover:bg-[#d1fae5] border-[#a7f3d0] text-[#065f46] font-medium'
                    : 'bg-[#13251c] hover:bg-[#1a3327] border-[#223d30] text-[#9ed9bc]'
                }`}
              >
                {followUp}
              </button>
            ))}
          </div>
        )}

        {chatError && (
          <div
            role="alert"
            className={`rounded-xl border px-3 py-2.5 text-xs flex items-start justify-between gap-2 ${
              isLight
                ? 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
                : 'bg-[#271516] border-[#5b2427] text-[#fecaca]'
            }`}
          >
            <span className="flex items-start gap-2">
              <AlertCircle
                className={`w-4 h-4 shrink-0 mt-0.5 ${isLight ? 'text-[#dc2626]' : 'text-[#f87171]'}`}
              />
              <span>{chatError}</span>
            </span>
            <button
              type="button"
              onClick={clearChatError}
              className={`underline shrink-0 cursor-pointer ${
                isLight ? 'text-[#b91c1c] hover:text-[#7f1d1d]' : 'text-[#fca5a5] hover:text-white'
              }`}
            >
              Dismiss
            </button>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className={`border-t ${
          isLight
            ? 'border-[#d8ebe0] bg-white'
            : 'border-[#1c2f25] bg-[#0d1712]/70'
        } ${compact ? 'p-3' : 'p-3.5 sm:p-4'}`}
      >
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            rows={1}
            value={draft}
            maxLength={1000}
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about meals, swaps, or ingredients..."
            aria-label={`Message ${assistantName}`}
            className={`flex-1 resize-none rounded-xl border focus:outline-none px-3.5 py-2.5 text-sm max-h-28 transition-colors ${
              isLight
                ? 'bg-[#f4faf6] border-[#cce6d8] focus:border-[#10b981] focus:bg-white text-[#0f2419] placeholder:text-[#658a76]'
                : 'bg-[#111f18] border-[#233b2e] focus:border-[#10b981] text-[#eef4f0] placeholder:text-[#6f8679]'
            }`}
          />
          <button
            type="submit"
            disabled={chatLoading || draft.trim().length < 2}
            aria-label="Send message"
            className={`h-10 w-10 rounded-xl disabled:opacity-45 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
              isLight
                ? 'bg-gradient-to-br from-[#10b981] to-[#059669] hover:from-[#059669] hover:to-[#047857] text-white shadow-[0_6px_14px_rgba(16,185,129,0.28)]'
                : 'bg-[#10b981] hover:bg-[#059669] disabled:hover:bg-[#10b981] text-[#052e16]'
            }`}
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className={`text-[11px] mt-1.5 ${isLight ? 'text-[#5b7f6c]' : 'text-[#6f8679]'}`}>
          Nutrition figures are approximate AI estimates, not medical advice.
        </p>
      </form>
    </div>
  );
};

import React, { useEffect } from 'react';
import { Clock, ShieldAlert, X } from 'lucide-react';
import type { PlannedMealItem } from '../../types/mealPlanner';

interface PlannerRecipeModalProps {
  meal: PlannedMealItem | null;
  disclaimer: string;
  onClose: () => void;
}

export const PlannerRecipeModal: React.FC<PlannerRecipeModalProps> = ({
  meal,
  disclaimer,
  onClose,
}) => {
  useEffect(() => {
    if (!meal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [meal, onClose]);

  if (!meal) return null;

  const totalTime = meal.prepTimeMin + meal.cookTimeMin;
  const nutrition = meal.estimatedNutrition;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="planner-recipe-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#111f18] border border-[#233d30] text-[#eef4f0] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[#111f18]/95 backdrop-blur-sm border-b border-[#1f3328] px-5 py-4 flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-xs text-[#6ee7b7] flex items-center gap-2 flex-wrap">
              <span>{meal.slot}</span>
              <span aria-hidden="true">·</span>
              <span>{meal.dietTag}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums text-[#a5bbb0]">
                <Clock className="w-3.5 h-3.5" />
                {totalTime} min total ({meal.prepTimeMin}m prep
                {meal.cookTimeMin > 0 ? ` / ${meal.cookTimeMin}m cook` : ''})
              </span>
            </p>
            <h2
              id="planner-recipe-title"
              className="font-display text-xl sm:text-2xl font-bold text-white leading-tight text-balance"
            >
              {meal.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close recipe details"
            className="w-9 h-9 rounded-xl bg-[#0d1712] hover:bg-[#1a2f24] border border-[#1f3328] text-[#c7d6ce] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-6">
          {meal.description && (
            <p className="text-sm text-[#c7d6ce] leading-relaxed">{meal.description}</p>
          )}

          {/* Approximate Nutrition Strip */}
          <div className="space-y-2 border-y border-[#1f3328] py-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#eef4f0]">Approx. AI nutrition estimate</p>
              <span className="text-[11px] text-[#8ba396]">Per serving · Estimate only</span>
            </div>
            <div className="grid grid-cols-4 gap-3 tabular-nums">
              {[
                { label: 'Calories', value: `${nutrition.calories}`, unit: 'kcal', color: '#10b981' },
                { label: 'Carbs', value: `${nutrition.carbohydratesG}`, unit: 'g', color: '#fb923c' },
                { label: 'Protein', value: `${nutrition.proteinG}`, unit: 'g', color: '#38bdf8' },
                { label: 'Fat', value: `${nutrition.fatG}`, unit: 'g', color: '#a78bfa' },
              ].map((stat) => (
                <div key={stat.label} className="space-y-0.5">
                  <p className="text-xs text-[#8ba396]">{stat.label}</p>
                  <p className="font-display text-lg sm:text-xl font-bold text-white">
                    {stat.value}
                    <span className="text-xs font-normal ml-0.5" style={{ color: stat.color }}>
                      {stat.unit}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Allergen Info */}
          <div className="flex items-start gap-2 text-xs text-[#a5bbb0]">
            <ShieldAlert className="w-4 h-4 text-[#fb923c] shrink-0 mt-0.5" />
            <span>
              {meal.allergens.length > 0
                ? `Flagged possible allergens: ${meal.allergens.map((a) => a.replace(/_/g, ' ')).join(', ')}.`
                : 'No common listed allergens flagged by the AI estimate. Always check packaged ingredient labels.'}
            </span>
          </div>

          {/* Ingredients & Steps */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-6">
            <div className="sm:col-span-2 space-y-2.5">
              <h3 className="font-display text-base font-semibold text-white">Ingredients</h3>
              {meal.ingredients.length === 0 ? (
                <p className="text-xs text-[#8ba396]">No ingredient details provided.</p>
              ) : (
                <ul className="space-y-2 text-sm text-[#d6e4dc]">
                  {meal.ingredients.map((ing, idx) => (
                    <li
                      key={`${ing.item}-${idx}`}
                      className="flex items-baseline justify-between gap-2 pb-1.5 border-b border-[#192b22] last:border-b-0"
                    >
                      <span>{ing.item}</span>
                      {ing.amount && (
                        <span className="text-xs text-[#8ba396] tabular-nums shrink-0 text-right">
                          {ing.amount}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="sm:col-span-3 space-y-2.5">
              <h3 className="font-display text-base font-semibold text-white">Instructions</h3>
              {meal.instructions.length === 0 ? (
                <p className="text-xs text-[#8ba396]">No step-by-step instructions provided.</p>
              ) : (
                <ol className="space-y-3 text-sm text-[#d6e4dc] leading-relaxed">
                  {meal.instructions.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-lg bg-[#163024] text-[#6ee7b7] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>

          <p className="text-[11px] text-[#6f8679] pt-2 border-t border-[#1c2f25] leading-relaxed">
            {disclaimer}
          </p>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import type { PageId } from '../types/smartMeal';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const go = (page: PageId) => {
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-white border-t border-[#e4e8e1] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#e4e8e1]">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5 mb-3">
              <img
                src="/assets/aistudio/smart_meal_logo_dark.png"
                alt="SMART MEAL"
                className="h-11 w-auto object-contain"
              />
            </div>
            <p className="text-sm font-medium text-[#15803d] mb-2">
              Analyze Your Food. Understand Your Nutrition. Eat Smart.
            </p>
            <p className="text-sm text-[#4a5d52] max-w-md leading-relaxed">
              SMART MEAL ANALYZER is an academic web prototype combining appearance analysis,
              packaged-food OCR, and daily diet tracking.
            </p>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-sm font-semibold text-[#14221b] mb-3">Analysis Modules</h3>
            <ul className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm text-[#4a5d52]">
              <li>
                <button
                  type="button"
                  onClick={() => go('freshness-analysis')}
                  className="hover:text-[#15803d] transition-colors"
                >
                  Freshness Analysis
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('label-scanner')}
                  className="hover:text-[#15803d] transition-colors"
                >
                  Label Scanner
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('diet-tracker')}
                  className="hover:text-[#15803d] transition-colors"
                >
                  Diet Tracker
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-[#14221b] mb-3">Project Information</h3>
            <div className="space-y-2 text-sm text-[#4a5d52]">
              <p>Project: SMART MEAL ANALYZER</p>
              <p>Domain: AI & Machine Learning</p>
              <p>
                <button
                  type="button"
                  onClick={() => go('about')}
                  className="text-[#15803d] hover:underline font-medium"
                >
                  Read Synopsis & Scope
                </button>
              </p>
              <p>
                <button
                  type="button"
                  onClick={() => go('contact')}
                  className="text-[#15803d] hover:underline font-medium"
                >
                  Contact Project Team
                </button>
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5d6f64]">
          <p>
            SMART MEAL · Educational Prototype — Nutrition values are reference estimates and do not
            constitute medical or clinical dietary advice.
          </p>
          <p className="whitespace-nowrap">SQLite · Chart.js · OCR Prototype</p>
        </div>
      </div>
    </footer>
  );
};

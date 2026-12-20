import React from 'react';
import { ArrowRight, Eye, LayoutDashboard, ScanText, Utensils } from 'lucide-react';
import type { PageId } from '../types/smartMeal';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { ResilientImage } from '../components/ResilientImage';
import { TiltCard } from '../components/TiltCard';
import ScrollFloat from '../components/ScrollFloat';

interface HomePageProps {
  onNavigate: (page: PageId) => void;
}

const MODULES: Array<{
  number: string;
  id: PageId;
  title: string;
  subtitle: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  cta: string;
  span?: string;
}> = [
  {
    number: '01.',
    id: 'freshness-analysis',
    title: 'Freshness & Appearance Analysis',
    subtitle: 'Color & surface observations',
    description:
      'Inspect visible RGB channels, brightness, contrast, and texture clarity with transparent safety guidance and zero unverified claims.',
    icon: Eye,
    cta: 'Inspect Appearance',
  },
  {
    number: '02.',
    id: 'label-scanner',
    title: 'Barcode & OCR Label Scanner',
    subtitle: 'Packaged label text extraction',
    description:
      'Run OCR on packaged food Nutrition Facts panels, review and correct extracted values, and record product barcodes cleanly.',
    icon: ScanText,
    cta: 'Scan Food Label',
  },
  {
    number: '03.',
    id: 'diet-tracker',
    title: 'Smart Diet Tracker',
    subtitle: 'Daily meal diary & intake totals',
    description:
      'Log meals across Breakfast, Lunch, Evening Snacks, and Dinner into SQLite and monitor your daily calorie and macro totals.',
    icon: LayoutDashboard,
    cta: 'Track Daily Meals',
  },
];

const BENEFITS = [
  {
    title: 'Single Unified Workflow',
    detail:
      'Combines image exploration, serving calculation, label OCR, and daily meal logging instead of switching between disconnected apps.',
  },
  {
    title: 'Transparent & Honest Calculations',
    detail:
      'Every nutrient figure shows the exact proportional formula against a structured SQLite reference table with clear educational disclaimers.',
  },
  {
    title: 'Practical Everyday Foods',
    detail:
      'Pre-loaded with common daily staples including Rice, Idli, Dosa, Chapati, Dal, Sambar, Banana, Apple, Milk, Eggs, Oats, Bread, and Curd.',
  },
  {
    title: 'Live Chart.js Visualization',
    detail:
      'Adding, editing, or deleting a meal immediately recalculates daily Calories, Protein, Carbohydrates, and Fat across all four dashboard charts.',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const scrollToModules = () => {
    const el = document.getElementById('modules-overview');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-20 pb-8">
      {/* Hero Section */}
      <section className="pt-8 sm:pt-12 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 w-96 h-96 rounded-full bg-[#dcfce7]/50 blur-3xl animate-orbit-drift"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center py-2">
              <p className="text-sm font-medium text-[#15803d] mb-3 animate-stagger-1">
                SMART MEAL ANALYZER · AI & Machine Learning Mini-Project
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold tracking-tight leading-[1.1] text-[#14221b] text-balance mb-5 animate-stagger-2">
                SMART MEAL – Your Smart Food Analysis Companion
              </h1>
              <p className="text-base sm:text-lg text-[#43564b] leading-relaxed max-w-xl mb-8 animate-stagger-3">
                Discover what&apos;s on your plate. Analyze food, understand nutrition and track your
                daily meals in one place.
              </p>

              <div className="flex flex-wrap items-center gap-3 animate-stagger-4">
                <button
                  type="button"
                  onClick={() => onNavigate('diet-tracker')}
                  className="btn-spring inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#15803d] text-white text-sm font-semibold hover:bg-[#166534] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d] focus-visible:ring-offset-2"
                >
                  Open Diet Tracker
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={scrollToModules}
                  className="btn-spring inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-[#d6ded6] text-[#14221b] text-sm font-semibold hover:bg-[#f2f5f0] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]"
                >
                  Explore Features
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 animate-stagger-3">
              <TiltCard
                intensity={5}
                className="rounded-2xl border border-[#e4e8e1] bg-white h-full min-h-[280px] sm:min-h-[360px] group"
              >
                <div className="w-full h-full animate-float-slow">
                  <ResilientImage
                    src="/src/assets/images/hero_smart_meal_1797530137509.jpg"
                    alt="Balanced meal bowls with steamed rice, dal, fresh greens, sliced avocado, banana, and whole grain chapati on cream linen"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                {/* Interactive optical scan beam on hover */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute inset-0 overflow-hidden"
                >
                  <div className="w-full h-16 bg-gradient-to-b from-transparent via-[#22c55e]/25 to-transparent border-b border-[#16a34a]/50 animate-scan-sweep" />
                </div>
              </TiltCard>
            </div>
          </div>

          {/* Summary Strip below Hero Split */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-[#e4e8e1] rounded-2xl p-6 animate-stagger-4">
            <div>
              <p className="text-xs text-[#5d6f64] mb-1">Core Modules</p>
              <p className="font-display text-2xl font-bold text-[#14221b] tabular-nums">
                <AnimatedCounter value={3} decimals={0} /> Integrated
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5d6f64] mb-1">Reference Foods</p>
              <p className="font-display text-2xl font-bold text-[#14221b] tabular-nums">
                <AnimatedCounter value={14} decimals={0} /> Daily Staples
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5d6f64] mb-1">Storage Engine</p>
              <p className="font-display text-2xl font-bold text-[#14221b]">SQLite Database</p>
            </div>
            <div>
              <p className="text-xs text-[#5d6f64] mb-1">Visual Analytics</p>
              <p className="font-display text-2xl font-bold text-[#14221b] tabular-nums">
                <AnimatedCounter value={4} decimals={0} /> Chart.js Views
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Three Modules Section */}
      <section id="modules-overview" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-sm font-medium text-[#15803d] mb-2">Three Integrated Modules</p>
          <ScrollFloat
            effect="float"
            splitBy="words"
            fromColor="#15803d"
            animationDuration={0.95}
            ease="back.out(1.6)"
            scrollStart="top bottom+=5%"
            scrollEnd="bottom center+=15%"
            stagger={0.04}
            distance={85}
            stretch={1.5}
            textClassName="font-display text-2xl sm:text-3xl font-bold text-[#14221b] tracking-tight text-balance"
          >
            Everything needed to inspect food and track daily nutrition
          </ScrollFloat>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <TiltCard
                key={mod.id}
                intensity={4}
                className={`bg-white border border-[#e4e8e1] rounded-2xl p-6 flex flex-col justify-between hover:border-[#9ec4aa] ${mod.span || ''}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-sm font-semibold text-[#15803d]">
                      {mod.number}
                    </span>
                    <Icon className="w-5 h-5 text-[#15803d]" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#14221b] mb-1">
                    {mod.title}
                  </h3>
                  <p className="text-xs text-[#5d6f64] mb-3">{mod.subtitle}</p>
                  <p className="text-sm text-[#43564b] leading-relaxed mb-6">{mod.description}</p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate(mod.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn-spring inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803d] hover:text-[#166534] whitespace-nowrap"
                  >
                    {mod.cta}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </TiltCard>
            );
          })}
        </div>
      </section>

      {/* About the Project Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-[#e4e8e1] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 min-h-[240px]">
            <ResilientImage
              src="/src/assets/images/about_kitchen_prep_1797530137597.jpg"
              alt="Nutrition kitchen counter with glass jars of oats and lentils, mixed vegetables, fresh apples, and digital food scale"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#15803d] mb-2">About SMART MEAL</p>
            <ScrollFloat
              effect="float"
              splitBy="words"
              fromColor="#15803d"
              animationDuration={0.95}
              ease="back.out(1.6)"
              scrollStart="top bottom+=5%"
              scrollEnd="bottom center+=15%"
              stagger={0.04}
              distance={85}
              stretch={1.5}
              containerClassName="mb-4"
              textClassName="font-display text-2xl sm:text-3xl font-bold text-[#14221b] text-balance"
            >
              Built to bring fragmented food and nutrition tools together
            </ScrollFloat>
            <p className="text-sm sm:text-base text-[#43564b] leading-relaxed mb-4">
              Food choices affect everyday nutrition, yet users often struggle to estimate meal
              calories, interpret packaged-food labels, and keep consistent meal records across
              separate tools.
            </p>
            <p className="text-sm sm:text-base text-[#43564b] leading-relaxed mb-6">
              SMART MEAL combines food image input, proportional nutrition estimation, pixel-level
              appearance observations, packaged-food OCR, and SQLite diet tracking inside one
              transparent web interface.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  onNavigate('about');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#edf7f0] text-[#15803d] text-sm font-semibold hover:bg-[#dcf0e2] transition-colors whitespace-nowrap"
              >
                Read Full Synopsis
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-8">
          <p className="text-sm font-medium text-[#15803d] mb-2">Why SMART MEAL</p>
          <ScrollFloat
            effect="float"
            splitBy="words"
            fromColor="#15803d"
            animationDuration={0.95}
            ease="back.out(1.6)"
            scrollStart="top bottom+=5%"
            scrollEnd="bottom center+=15%"
            stagger={0.04}
            distance={85}
            stretch={1.5}
            textClassName="font-display text-2xl sm:text-3xl font-bold text-[#14221b] text-balance"
          >
            Practical benefits for everyday nutrition awareness
          </ScrollFloat>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {BENEFITS.map((b, idx) => (
            <div
              key={b.title}
              className="bg-white border border-[#e4e8e1] rounded-2xl p-6 flex items-start gap-4"
            >
              <div className="w-9 h-9 rounded-xl bg-[#edf7f0] text-[#15803d] font-mono text-sm font-semibold flex items-center justify-center shrink-0">
                0{idx + 1}
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-[#14221b] mb-1.5">
                  {b.title}
                </h3>
                <p className="text-sm text-[#43564b] leading-relaxed">{b.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Quick Start CTA Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-[#15803d] text-white p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-[#dcfce7] text-sm font-medium mb-2">
              <Utensils className="w-4 h-4" aria-hidden="true" />
              <span>Ready to explore your meals?</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-balance">
              Upload a meal photo or calculate your daily nutrition in seconds
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                onNavigate('label-scanner');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-5 py-3 rounded-xl bg-white text-[#15803d] text-sm font-semibold hover:bg-[#f0fdf4] transition-colors whitespace-nowrap"
            >
              Label Scanner
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate('diet-tracker');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-5 py-3 rounded-xl bg-[#166534] border border-[#22a052] text-white text-sm font-semibold hover:bg-[#14532d] transition-colors whitespace-nowrap"
            >
              Open Diet Tracker
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

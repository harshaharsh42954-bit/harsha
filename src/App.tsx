import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { CookingNav } from './components/CookingNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { LoginScreen } from './components/LoginScreen';
import { Navbar } from './components/Navbar';
import { OnboardingFlow } from './components/OnboardingFlow';
import { WelcomeScreen } from './components/WelcomeScreen';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CookingProvider, useCooking } from './context/CookingContext';
import { MealPlannerProvider } from './context/MealPlannerContext';
import { FloatingMealAssistant } from './components/mealPlanner/FloatingMealAssistant';
import { GlobalScrollMotion } from './components/GlobalScrollMotion';
import { useLiquidGL } from './hooks/useLiquidGL';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { DietTrackerPage } from './pages/DietTrackerPage';
import { FreshnessAnalysisPage } from './pages/FreshnessAnalysisPage';
import { HomePage } from './pages/HomePage';
import { LabelScannerPage } from './pages/LabelScannerPage';
import { AiMealPlannerPage } from './pages/cooking/AiMealPlannerPage';
import { AiNutritionScanPage } from './pages/cooking/AiNutritionScanPage';
import { CookingDashboardPage } from './pages/cooking/CookingDashboardPage';
import { MoreSettingsPage } from './pages/cooking/MoreSettingsPage';
import { NotificationsPage } from './pages/cooking/NotificationsPage';
import { ShoppingListPage } from './pages/cooking/ShoppingListPage';
import type { PlatformPageId } from './types/cookingPlatform';
import type { PageId } from './types/smartMeal';

const LEGACY_PAGES = new Set<PlatformPageId>([
  'home',
  'about',
  'freshness-analysis',
  'label-scanner',
  'contact',
]);

function AppContent() {
  const { authReady, user, showWelcome, dismissWelcome } = useAuth();
  const { profile, profileLoading } = useCooking();
  const [currentPage, setCurrentPage] = useState<PlatformPageId>('cooking-home');
  const [replayOnboarding, setReplayOnboarding] = useState(false);
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);

  const isLegacyPage = LEGACY_PAGES.has(currentPage);
  useLiquidGL(`${currentPage}-${Boolean(user)}-${showWelcome}`);

  useEffect(() => {
    if (!user) {
      setCurrentPage('cooking-home');
      setReplayOnboarding(false);
      setOnboardingDismissed(false);
    }
  }, [user]);

  const navigateTo = (page: PlatformPageId) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!authReady || (user && profileLoading && !profile)) {
    return (
      <div className="min-h-screen bg-[#0b1410] text-[#eef4f0] flex flex-col items-center justify-center gap-4 p-6">
        <img
          src="/assets/aistudio/smart_meal_logo_light.png"
          alt="SMART MEAL"
          className="h-14 w-auto object-contain"
        />
        <Loader2 className="w-6 h-6 animate-spin text-[#10b981]" />
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  if (showWelcome) {
    return (
      <WelcomeScreen
        onStartAnalyzing={() => {
          dismissWelcome();
          if (profile && !profile.onboardingCompleted) {
            setOnboardingDismissed(false);
          } else {
            navigateTo('cooking-home');
          }
        }}
      />
    );
  }

  const shouldShowOnboarding =
    replayOnboarding || (Boolean(profile) && !profile?.onboardingCompleted && !onboardingDismissed);

  if (shouldShowOnboarding) {
    return (
      <OnboardingFlow
        onComplete={(goToAiScan) => {
          setReplayOnboarding(false);
          setOnboardingDismissed(true);
          navigateTo(goToAiScan ? 'ai-scan' : 'cooking-home');
        }}
      />
    );
  }

  const renderLegacyPage = () => {
    const legacyNavigate = (p: PageId) => navigateTo(p);
    switch (currentPage) {
      case 'home':
        return <HomePage onNavigate={legacyNavigate} />;
      case 'about':
        return <AboutPage />;
      case 'freshness-analysis':
        return <FreshnessAnalysisPage />;
      case 'label-scanner':
        return <LabelScannerPage />;
      case 'diet-tracker':
        return <DietTrackerPage />;
      case 'contact':
        return <ContactPage />;
      default:
        return <HomePage onNavigate={legacyNavigate} />;
    }
  };

  if (isLegacyPage) {
    return (
      <div className="min-h-screen flex flex-col bg-[#faf9f5] text-[#14221b]">
        <div className="bg-[#0b1410] text-[#d1fae5] px-4 py-2 flex items-center justify-between text-xs border-b border-[#1c2f25]">
          <button
            type="button"
            onClick={() => navigateTo('cooking-home')}
            className="inline-flex items-center gap-1.5 font-semibold text-[#6ee7b7] hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </button>
          <span className="hidden sm:inline text-[#8ba396]">SMART MEAL Analysis Suite</span>
        </div>
        <Navbar currentPage={currentPage as PageId} onNavigate={(p) => navigateTo(p)} />
        <main className="flex-1">
          <div key={currentPage} className="animate-page-enter">
            {renderLegacyPage()}
          </div>
        </main>
        <Footer onNavigate={(p) => navigateTo(p)} />
        <GlobalScrollMotion pageKey={currentPage} />
        <FloatingMealAssistant
          currentPage={currentPage}
          onNavigate={navigateTo}
          hasMobileBottomNav={false}
        />
      </div>
    );
  }

  const renderMainPage = () => {
    switch (currentPage) {
      case 'cooking-home':
        return <CookingDashboardPage onNavigate={navigateTo} />;
      case 'ai-scan':
        return <AiNutritionScanPage onNavigate={navigateTo} />;
      case 'ai-meal-planner':
        return <AiMealPlannerPage />;
      case 'diet-tracker':
        return <DietTrackerPage />;
      case 'shopping-list':
        return <ShoppingListPage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'more':
        return (
          <MoreSettingsPage
            onNavigate={navigateTo}
            onReplayOnboarding={() => setReplayOnboarding(true)}
          />
        );
      default:
        return <CookingDashboardPage onNavigate={navigateTo} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0b1410] text-[#eef4f0] pb-16 md:pb-0">
      <CookingNav currentPage={currentPage} onNavigate={navigateTo} />
      <main className="flex-1">
        <div key={currentPage} className="animate-page-enter">
          {renderMainPage()}
        </div>
      </main>
      <GlobalScrollMotion pageKey={currentPage} />
      <FloatingMealAssistant
        currentPage={currentPage}
        onNavigate={navigateTo}
        hasMobileBottomNav={true}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CookingProvider>
          <MealPlannerProvider>
            <AppContent />
          </MealPlannerProvider>
        </CookingProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './components/auth/AuthContext';
import { SurveyProvider } from './components/survey/SurveyContext';
import { Dashboard } from './components/dashboard/Dashboard';
import { AIGenerationScreen } from './components/survey/AIGenerationScreen';
import { EditModeScreen } from './components/survey/EditModeScreen';
import { AnalyticsScreen } from './components/survey/AnalyticsScreen';
import { LiveSurveyScreen } from './components/survey/LiveSurveyScreen';
import { Toaster } from 'sonner@2.0.3';

type AppScreen = 
  | { type: 'dashboard' }
  | { type: 'generate', surveyId: string }
  | { type: 'edit', surveyId: string }
  | { type: 'analytics', surveyId: string }
  | { type: 'live-survey', surveyId: string };

function AppContent() {
  const { isLoading } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<AppScreen>({ type: 'dashboard' });

  // Check for public survey URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const publicSurveyId = urlParams.get('survey');
    if (publicSurveyId) {
      setCurrentScreen({ type: 'live-survey', surveyId: publicSurveyId });
    }
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Show public survey if accessed via public URL
  if (currentScreen.type === 'live-survey') {
    return <LiveSurveyScreen surveyId={currentScreen.surveyId} />;
  }

  // Main app - user is always authenticated now
  return (
    <SurveyProvider>
      <div className="min-h-screen bg-background">
        {currentScreen.type === 'dashboard' && (
          <div className="animate-page-enter">
            <Dashboard onNavigate={setCurrentScreen} />
          </div>
        )}
        
        {currentScreen.type === 'generate' && (
          <div className="animate-page-enter">
            <AIGenerationScreen 
              surveyId={currentScreen.surveyId}
              onNavigate={setCurrentScreen}
            />
          </div>
        )}
        
        {currentScreen.type === 'edit' && (
          <div className="animate-page-enter">
            <EditModeScreen 
              surveyId={currentScreen.surveyId}
              onNavigate={setCurrentScreen}
            />
          </div>
        )}
        
        {currentScreen.type === 'analytics' && (
          <div className="animate-page-enter">
            <AnalyticsScreen 
              surveyId={currentScreen.surveyId}
              onNavigate={setCurrentScreen}
            />
          </div>
        )}
      </div>
    </SurveyProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
      <Toaster position="top-right" />
    </AuthProvider>
  );
}
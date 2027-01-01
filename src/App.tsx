import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import { AuthScreen } from './components/layout/AuthScreen';
import { AppShell } from './components/layout/AppShell';
import { Dashboard } from './pages/Dashboard';
import { CheckInPage } from './pages/CheckInPage';
import { DiaryPage } from './pages/DiaryPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { TradingPage } from './pages/TradingPage';
import { FinancePage } from './pages/FinancePage';
import { ReadingPage } from './pages/ReadingPage';
import { ReviewsPage } from './pages/ReviewsPage';
import { SettingsPage } from './pages/SettingsPage';

const AppContent: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { loading: dataLoading } = useData();

  if (authLoading || (user && dataLoading)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas text-secondary">
        <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
        <p className="text-xs font-medium tracking-wide">Opening your private vault...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/checkin" element={<CheckInPage />} />
        <Route path="/diary" element={<DiaryPage />} />
        <Route path="/roadmap" element={<RoadmapPage />} />
        <Route path="/trading" element={<TradingPage />} />
        <Route path="/finance" element={<FinancePage />} />
        <Route path="/reading" element={<ReadingPage />} />
        <Route path="/reviews" element={<ReviewsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
};

export default function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <DataProvider>
          <AppContent />
        </DataProvider>
      </AuthProvider>
    </HashRouter>
  );
}

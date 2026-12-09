/**
 * Main App Component
 *
 * Everything runs in the browser: the classifier (ONNX Runtime Web),
 * nutrition lookups (bundled USDA data) and storage (localStorage).
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import { UserProvider } from './context/UserContext';
import AdvisorPage from './pages/AdvisorPage';
import ProfilePage from './pages/ProfilePage';
import ScanPage from './pages/ScanPage';
import TodayPage from './pages/TodayPage';

function App() {
  return (
    <BrowserRouter>
      <UserProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<ScanPage />} />
            <Route path="/today" element={<TodayPage />} />
            <Route path="/advisor" element={<AdvisorPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            {/* Old paths */}
            <Route path="/history" element={<Navigate to="/today" replace />} />
            <Route path="/chat" element={<Navigate to="/advisor" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </UserProvider>
    </BrowserRouter>
  );
}

export default App;

/**
 * Main App Component
 *
 * Root component for the Food Recognition application. Everything runs in the
 * browser: the classifier (ONNX Runtime Web), nutrition lookups (bundled USDA
 * data) and storage (localStorage). There is no backend.
 */

import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { UserProvider, useUser } from './context/UserContext';
import { ChatProvider } from './context/ChatContext';
import ImageUpload from './components/ImageUpload';
import ResultsDisplay from './components/ResultsDisplay';
import UserProfileSetup from './components/UserProfileSetup';
import ChatInterface from './components/Chat/ChatInterface';
import MealHistoryPanel from './components/MealHistoryPanel';
import { classifyImage, loadModel } from './lib/classifier';
import { clearAllData } from './lib/storage';
import './styles/App.css';

// Main Home Page (Food Analysis)
function HomePage() {
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [modelStatus, setModelStatus] = useState('loading'); // loading | ready | error
  const [predictions, setPredictions] = useState(null);
  const [error, setError] = useState(null);

  // Start downloading the model straight away so it's ready by the time a photo is chosen
  useEffect(() => {
    let cancelled = false;
    loadModel()
      .then(() => !cancelled && setModelStatus('ready'))
      .catch((err) => {
        console.error('Model failed to load:', err);
        if (!cancelled) setModelStatus('error');
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  const handleImageSelect = (file) => {
    setSelectedImage(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
    setError(null);
    setPredictions(null);
  };

  const handleAnalyse = async () => {
    if (!selectedImage) return;
    setLoading(true);
    setError(null);
    try {
      const results = await classifyImage(selectedImage);
      setModelStatus('ready');
      setPredictions(results);
    } catch (err) {
      console.error('Analysis failed:', err);
      setError(modelStatus === 'error'
        ? 'The recognition model could not be downloaded. Check your connection and try again.'
        : "Couldn't read this image. Please try a JPG, PNG or WebP photo.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    handleImageSelect(null);
    setLoading(false);
  };

  return (
    <main className="app-main">
      {!predictions ? (
        <ImageUpload
          selectedImage={selectedImage}
          previewUrl={previewUrl}
          loading={loading}
          modelStatus={modelStatus}
          onImageSelect={handleImageSelect}
          onAnalyse={handleAnalyse}
          onError={setError}
        />
      ) : (
        <ResultsDisplay
          predictions={predictions}
          previewUrl={previewUrl}
          onReset={handleReset}
        />
      )}

      {error && (
        <div className="error-message">
          <div className="error-icon">!</div>
          <p>{error}</p>
          <button onClick={handleReset} className="btn-secondary">
            Try Again
          </button>
        </div>
      )}
    </main>
  );
}

// Profile Page
function ProfilePage() {
  const { profile } = useUser();
  const [showSetup, setShowSetup] = useState(!profile);

  const handleClearData = () => {
    if (window.confirm('Delete your profile, meal history and conversations from this browser?')) {
      clearAllData();
      window.location.reload();
    }
  };

  if (showSetup) {
    return (
      <div className="profile-page">
        <UserProfileSetup
          onComplete={() => setShowSetup(false)}
          onSkip={() => setShowSetup(false)}
        />
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-view">
        <h2>Your Profile</h2>
        {profile ? (
          <div className="profile-details">
            <div className="profile-section">
              <h3>Health Goals</h3>
              <div className="tag-list">
                {(profile.health_goals || []).map(goal => (
                  <span key={goal} className="tag">{goal.replace(/_/g, ' ')}</span>
                ))}
                {(!profile.health_goals || profile.health_goals.length === 0) && (
                  <span className="no-data">No goals set</span>
                )}
              </div>
            </div>
            <div className="profile-section">
              <h3>Dietary Restrictions</h3>
              <div className="tag-list">
                {(profile.dietary_restrictions || []).map(r => (
                  <span key={r} className="tag">{r.replace(/_/g, ' ')}</span>
                ))}
                {(!profile.dietary_restrictions || profile.dietary_restrictions.length === 0) && (
                  <span className="no-data">No restrictions</span>
                )}
              </div>
            </div>
            {profile.allergies?.length > 0 && (
              <div className="profile-section">
                <h3>Allergies</h3>
                <div className="tag-list">
                  {profile.allergies.map(a => <span key={a} className="tag">{a}</span>)}
                </div>
              </div>
            )}
            {profile.calorie_target && (
              <div className="profile-section">
                <h3>Daily Calorie Target</h3>
                <p className="calorie-target">{profile.calorie_target} kcal</p>
              </div>
            )}
          </div>
        ) : (
          <p>No profile set up yet.</p>
        )}
        <button className="btn-primary" onClick={() => setShowSetup(true)}>
          Edit Profile
        </button>
        <p className="privacy-note">
          Your profile, meals and conversations are stored only in this browser.{' '}
          <button className="btn-link" onClick={handleClearData}>Delete my data</button>
        </p>
      </div>
    </div>
  );
}

// History Page
function HistoryPage() {
  return (
    <div className="history-page">
      <MealHistoryPanel />
    </div>
  );
}

// Chat Page
function ChatPage() {
  return (
    <ChatProvider>
      <div className="chat-page">
        <ChatInterface />
      </div>
    </ChatProvider>
  );
}

// Navigation Component
function Navigation() {
  const linkClass = ({ isActive }) => `nav-link${isActive ? ' active' : ''}`;
  return (
    <nav className="app-nav">
      <div className="nav-brand">
        <NavLink to="/">AI Food Recognition</NavLink>
      </div>

      <div className="nav-links">
        <NavLink to="/" end className={linkClass}>Analyse</NavLink>
        <NavLink to="/chat" className={linkClass}>Diet Advisor</NavLink>
        <NavLink to="/history" className={linkClass}>History</NavLink>
        <NavLink to="/profile" className={linkClass}>Profile</NavLink>
      </div>
    </nav>
  );
}

// Main App with Router
function AppContent() {
  return (
    <div className="App">
      <Navigation />

      <div className="app-container">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Routes>
      </div>

      <footer className="app-footer">
        <p>
          Powered by EfficientNet-B3 (runs on your device) | USDA FoodData Central
        </p>
        <p className="footer-note">
          BSc Computer Science Final Year Project
        </p>
      </footer>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <UserProvider>
        <AppContent />
      </UserProvider>
    </BrowserRouter>
  );
}

export default App;

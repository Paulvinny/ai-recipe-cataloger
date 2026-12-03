import { useState, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

import Navbar from './components/Navbar';
import StatsBar from './components/StatsBar';
import AnalyzePanel from './components/AnalyzePanel';
import CatalogList from './components/CatalogList';
import EntryDetail from './components/EntryDetail';
import ChatPanel from './components/ChatPanel';
import PublicSearch from './components/PublicSearch';
import AuthPage from './components/AuthPage';
import { getToken, getStoredUser, removeToken, getMe } from './api';

import './index.css';

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.2 } },
};

function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [currentPage, setCurrentPage] = useState('analyze');
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [catalogFilter, setCatalogFilter] = useState('');

  // Check if user is already logged in
  useEffect(() => {
    const token = getToken();
    if (token) {
      const stored = getStoredUser();
      if (stored) {
        setUser(stored);
        setAuthChecked(true);
      } else {
        getMe()
          .then((data) => setUser(data.user))
          .catch(() => removeToken())
          .finally(() => setAuthChecked(true));
      }
    } else {
      setAuthChecked(true);
    }
  }, []);

  const handleLogin = useCallback((userData) => {
    setUser(userData);
  }, []);

  const handleLogout = useCallback(() => {
    removeToken();
    setUser(null);
    setCurrentPage('analyze');
  }, []);

  const navigate = useCallback((page) => {
    if (page !== 'detail') setSelectedEntry(null);
    setCurrentPage(page);
  }, []);

  const viewEntry = useCallback((entry) => {
    setSelectedEntry(entry);
    setCurrentPage('detail');
  }, []);

  const handleSaveToCatalog = useCallback(() => {
    setRefreshTrigger((p) => p + 1);
    setCurrentPage('catalog');
  }, []);

  const handleBack = useCallback(() => {
    setRefreshTrigger((p) => p + 1);
    setSelectedEntry(null);
    setCurrentPage('catalog');
  }, []);

  const handleEntryUpdate = useCallback((updated) => {
    setSelectedEntry(updated);
    setRefreshTrigger((p) => p + 1);
  }, []);

  const handleEntryDelete = useCallback(() => {
    setSelectedEntry(null);
    setRefreshTrigger((p) => p + 1);
    setCurrentPage('catalog');
  }, []);

  const handleFilterCatalog = useCallback((filter) => {
    setCatalogFilter(filter);
    setCurrentPage('catalog');
  }, []);

  // Show nothing while checking auth
  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="text-5xl"
        >
          🍽️
        </motion.div>
      </div>
    );
  }

  // Not logged in — show auth page
  if (!user) {
    return <AuthPage key={Date.now()} onLogin={handleLogin} />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'analyze':
        return (
          <motion.div key="analyze" {...pageVariants}>
            <AnalyzePanel onSaveToCatalog={handleSaveToCatalog} />
          </motion.div>
        );
      case 'catalog':
        return (
          <motion.div key="catalog" {...pageVariants}>
            <CatalogList
              onViewEntry={viewEntry}
              refreshTrigger={refreshTrigger}
              initialStatusFilter={catalogFilter}
            />
          </motion.div>
        );
      case 'detail':
        return (
          <motion.div key="detail" {...pageVariants}>
            <EntryDetail
              entry={selectedEntry}
              onBack={handleBack}
              onUpdate={handleEntryUpdate}
              onDelete={handleEntryDelete}
              currentUserId={user?.id}
            />
          </motion.div>
        );
      case 'chat':
        return (
          <motion.div key="chat" {...pageVariants}>
            <ChatPanel />
          </motion.div>
        );
      case 'search':
        return (
          <motion.div key="search" {...pageVariants}>
            <PublicSearch onViewEntry={viewEntry} />
          </motion.div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar currentPage={currentPage} onNavigate={navigate} user={user} onLogout={handleLogout} />
      <StatsBar refreshTrigger={refreshTrigger} onFilterCatalog={handleFilterCatalog} />
      <main className="max-w-7xl mx-auto px-4 md:px-8 py-6">
        <AnimatePresence mode="wait">
          {renderPage()}
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;

import { useCallback } from 'react';
import { motion } from 'framer-motion';

const NAV_ITEMS = [
  { key: 'analyze', label: '🔬 Analyze', color: 'bg-yellow-300' },
  { key: 'catalog', label: '📚 Catalog', color: 'bg-blue-300' },
  { key: 'search', label: '🌍 Discover', color: 'bg-green-300' },
  { key: 'chat', label: '💬 Chef AI', color: 'bg-purple-300' },
];

export default function Navbar({ currentPage, onNavigate, user, onLogout }) {
  const handleNav = useCallback(
    (page) => () => onNavigate(page),
    [onNavigate],
  );

  return (
    <motion.nav
      initial={{ y: -60 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      className="bg-white border-b-[3px] border-black px-4 md:px-6 py-3 flex items-center justify-between shadow-[4px_4px_0px_#000] sticky top-0 z-50"
    >
      {/* Logo */}
      <motion.h1
        className="text-lg md:text-2xl font-black tracking-tight select-none cursor-pointer"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={handleNav('analyze')}
      >
        <span className="inline-block mr-1">🍽️</span>
        <span className="bg-gradient-to-r from-orange-500 via-red-500 to-purple-500 bg-clip-text text-transparent">
          AI Recipe Cataloger
        </span>
      </motion.h1>

      {/* Nav buttons */}
      <div className="flex items-center gap-2">
        {NAV_ITEMS.map(({ key, label, color }) => {
          const isActive = currentPage === key;
          return (
            <motion.button
              key={key}
              type="button"
              onClick={handleNav(key)}
              whileHover={{ scale: 1.05, y: -1 }}
              whileTap={{ scale: 0.95 }}
              className={[
                'neu-btn px-3 md:px-4 py-2 rounded-lg text-xs md:text-sm',
                isActive ? `${color}` : 'bg-white hover:bg-gray-50',
              ].join(' ')}
            >
              {label}
            </motion.button>
          );
        })}

        {/* User info & Logout */}
        {user && (
          <div className="flex items-center gap-2 ml-3 pl-3 border-l-2 border-black">
            <span className="text-xs md:text-sm font-bold hidden sm:inline">
              👤 {user.name}
            </span>
            <motion.button
              type="button"
              onClick={onLogout}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="neu-btn bg-red-200 hover:bg-red-300 px-3 py-2 rounded-lg text-xs md:text-sm"
            >
              Logout
            </motion.button>
          </div>
        )}
      </div>
    </motion.nav>
  );
}

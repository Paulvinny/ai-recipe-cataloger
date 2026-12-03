import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getCatalog, deleteEntry } from '../api';

const CUISINES = ['All', 'Indian', 'Italian', 'Chinese', 'Mexican', 'Japanese', 'American', 'Thai', 'Mediterranean'];
const STATUSES = ['All', 'Draft', 'Published'];
const MEALTYPES = ['All', 'Breakfast', 'Lunch', 'Dinner', 'Snack'];

function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

function SkeletonCard() {
  return (
    <div className="neu-card rounded-xl p-6 animate-pulse">
      <div className="h-6 bg-gray-300 rounded w-3/4 mb-4" />
      <div className="h-4 bg-gray-200 rounded w-full mb-2" />
      <div className="h-4 bg-gray-200 rounded w-5/6 mb-5" />
      <div className="flex gap-2 mb-5">
        <div className="h-6 w-16 bg-gray-200 rounded" />
        <div className="h-6 w-20 bg-gray-200 rounded" />
      </div>
      <div className="h-10 bg-gray-200 rounded w-full" />
    </div>
  );
}

function EmptyState({ search }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="col-span-full flex flex-col items-center justify-center py-24 text-center"
    >
      <span className="text-7xl mb-6">🍽️</span>
      <h3 className="text-2xl font-black mb-3">No recipes found</h3>
      <p className="text-gray-600 max-w-md text-lg">
        {search
          ? `Nothing matched "${search}". Try a different search or adjust your filters.`
          : 'Your catalog is empty. Head to Analyze and add some recipes!'}
      </p>
    </motion.div>
  );
}

const statusColor = { draft: 'bg-yellow-300', published: 'bg-green-300' };

function RecipeCard({ entry, onView, onDelete }) {
  const [confirming, setConfirming] = useState(false);

  const handleDelete = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    try {
      await deleteEntry(entry._id);
      onDelete(entry._id);
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.25 }}
      className="neu-card rounded-xl p-6 flex flex-col h-full"
    >
      {/* Title */}
      <h3 className="text-xl font-black leading-tight mb-3 line-clamp-1">
        {entry.title || 'Untitled Recipe'}
      </h3>

      {/* Description */}
      <p className="text-sm text-gray-600 mb-4 line-clamp-2 flex-grow leading-relaxed">
        {entry.shortDescription || 'No description available.'}
      </p>

      {/* Badges */}
      <div className="flex flex-wrap gap-2 mb-4">
        <span className={`neu-badge rounded-md ${statusColor[entry.status] || 'bg-gray-200'}`}>
          {entry.status || 'draft'}
        </span>
        {entry.cuisineType && (
          <span className="neu-badge rounded-md bg-blue-200">{entry.cuisineType}</span>
        )}
        {entry.nutrition?.calories != null && (
          <span className="neu-badge rounded-md bg-purple-200">{entry.nutrition.calories} kcal</span>
        )}
      </div>

      {/* Dietary labels */}
      {entry.dietaryLabels?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-5">
          {entry.dietaryLabels.slice(0, 3).map((label) => (
            <span key={label} className="text-xs font-semibold bg-green-100 border border-green-400 rounded-full px-2 py-0.5">
              {label}
            </span>
          ))}
          {entry.dietaryLabels.length > 3 && (
            <span className="text-xs font-semibold text-gray-500">+{entry.dietaryLabels.length - 3}</span>
          )}
        </div>
      )}

      {/* Actions — properly spaced */}
      <div className="flex gap-3 mt-auto pt-2">
        <button
          type="button"
          onClick={() => onView(entry)}
          className="neu-btn flex-1 rounded-lg px-4 py-2.5 text-sm bg-blue-200 hover:bg-blue-300"
        >
          👁️ View
        </button>
        <button
          type="button"
          onClick={handleDelete}
          onBlur={() => setConfirming(false)}
          className={`neu-btn rounded-lg px-4 py-2.5 text-sm ${
            confirming ? 'bg-red-400 text-white' : 'bg-red-200 hover:bg-red-300'
          }`}
        >
          {confirming ? 'Sure?' : '🗑️'}
        </button>
      </div>
    </motion.div>
  );
}

export default function CatalogList({ onViewEntry, refreshTrigger, initialStatusFilter = '' }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [status, setStatus] = useState(initialStatusFilter);
  const [mealType, setMealType] = useState('');
  const fetchIdRef = useRef(0);

  const debouncedSearch = useDebounce(search, 300);

  // Update status when initialStatusFilter changes (from stats bar click)
  useEffect(() => {
    setStatus(initialStatusFilter);
  }, [initialStatusFilter]);

  useEffect(() => {
    const id = ++fetchIdRef.current;
    setLoading(true);

    const params = {};
    if (debouncedSearch) params.search = debouncedSearch;
    if (cuisine) params.cuisine = cuisine;
    if (status) params.status = status;
    if (mealType) params.mealType = mealType;

    let cancelled = false;

    getCatalog(params)
      .then((data) => {
        if (!cancelled && id === fetchIdRef.current) {
          setEntries(Array.isArray(data) ? data : []);
        }
      })
      .catch(() => {
        if (!cancelled && id === fetchIdRef.current) setEntries([]);
      })
      .finally(() => {
        if (!cancelled && id === fetchIdRef.current) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [debouncedSearch, cuisine, status, mealType, refreshTrigger]);

  const handleLocalDelete = (id) => {
    setEntries((prev) => prev.filter((e) => e._id !== id));
  };

  return (
    <section className="w-full">
      {/* Search & Filters */}
      <div className="mb-8">
        <input
          type="text"
          placeholder="🔍 Search recipes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="neu-input w-full rounded-xl px-5 py-4 text-base bg-white placeholder-gray-400 mb-5"
        />

        <div className="flex flex-wrap gap-3">
          <select
            value={cuisine}
            onChange={(e) => setCuisine(e.target.value)}
            className="neu-input rounded-lg px-4 py-3 text-sm bg-white cursor-pointer"
          >
            {CUISINES.map((c) => (
              <option key={c} value={c === 'All' ? '' : c}>{c === 'All' ? '🌍 All Cuisines' : c}</option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="neu-input rounded-lg px-4 py-3 text-sm bg-white cursor-pointer"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s === 'All' ? '' : s.toLowerCase()}>{s === 'All' ? '📋 All Status' : s}</option>
            ))}
          </select>

          <select
            value={mealType}
            onChange={(e) => setMealType(e.target.value)}
            className="neu-input rounded-lg px-4 py-3 text-sm bg-white cursor-pointer"
          >
            {MEALTYPES.map((m) => (
              <option key={m} value={m === 'All' ? '' : m}>{m === 'All' ? '🍴 All Meals' : m}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Count */}
      {!loading && (
        <p className="text-sm font-bold text-gray-600 mb-5">
          {entries.length} recipe{entries.length !== 1 ? 's' : ''} found
        </p>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
        ) : entries.length === 0 ? (
          <EmptyState search={debouncedSearch} />
        ) : (
          <AnimatePresence mode="popLayout">
            {entries.map((entry) => (
              <RecipeCard
                key={entry._id}
                entry={entry}
                onView={onViewEntry}
                onDelete={handleLocalDelete}
              />
            ))}
          </AnimatePresence>
        )}
      </div>
    </section>
  );
}

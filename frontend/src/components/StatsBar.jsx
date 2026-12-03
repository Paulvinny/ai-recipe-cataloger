import { useEffect, useState, useRef } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { getCatalogStats } from '../api';

function AnimatedNumber({ value }) {
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.round(v));
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const controls = animate(mv, value, { duration: 0.8, ease: 'easeOut' });
    return controls.stop;
  }, [mv, value]);

  useEffect(() => {
    const unsubscribe = rounded.on('change', (v) => setDisplay(v));
    return unsubscribe;
  }, [rounded]);

  return <motion.span>{display}</motion.span>;
}

const CARDS = [
  { key: 'total', label: 'Total Recipes', emoji: '📊', bg: 'bg-blue-200', filter: '' },
  { key: 'published', label: 'Published', emoji: '✅', bg: 'bg-green-200', filter: 'published' },
  { key: 'draft', label: 'Drafts', emoji: '📝', bg: 'bg-orange-200', filter: 'draft' },
];

export default function StatsBar({ refreshTrigger, onFilterCatalog }) {
  const [stats, setStats] = useState({ total: 0, published: 0, draft: 0, cuisineDistribution: [] });
  const intervalRef = useRef(null);

  const fetchAll = async () => {
    try {
      const data = await getCatalogStats();
      setStats({
        total: data.total ?? 0,
        published: data.published ?? 0,
        draft: data.draft ?? 0,
        cuisineDistribution: data.cuisineDistribution ?? [],
      });
    } catch { /* ignore */ }
  };

  useEffect(() => {
    fetchAll();
    intervalRef.current = setInterval(fetchAll, 30000);
    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    if (refreshTrigger > 0) fetchAll();
  }, [refreshTrigger]);

  return (
    <div className="px-4 md:px-8 py-5">
      <div className="flex flex-wrap items-center gap-4">
        {CARDS.map(({ key, label, emoji, bg, filter }, i) => (
          <motion.button
            key={key}
            type="button"
            onClick={() => onFilterCatalog?.(filter)}
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1, type: 'spring', stiffness: 200 }}
            whileHover={{ scale: 1.06, y: -3 }}
            whileTap={{ scale: 0.97 }}
            className={`neu-card ${bg} rounded-xl px-6 py-4 flex items-center gap-4 cursor-pointer min-w-[160px]`}
          >
            <span className="text-2xl">{emoji}</span>
            <div className="text-left">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-600">{label}</p>
              <p className="text-3xl font-black leading-none">
                <AnimatedNumber value={stats[key]} />
              </p>
            </div>
          </motion.button>
        ))}

        {/* Cuisine badges */}
        {stats.cuisineDistribution.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            {stats.cuisineDistribution.map(({ cuisine, count }, i) => (
              <motion.span
                key={cuisine}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.05 }}
                className="neu-badge rounded-full bg-yellow-200"
              >
                {cuisine} {count}
              </motion.span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

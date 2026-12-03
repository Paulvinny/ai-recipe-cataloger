import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { analyzeImage, analyzeText, analyzeCombined, analyzeBatch, saveEntry } from '../api';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const TABS = [
  { key: 'image', label: '📷 Image' },
  { key: 'text', label: '✏️ Text' },
  { key: 'combined', label: '🔗 Combined' },
  { key: 'batch', label: '📦 Batch' },
];

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_TEXT_LENGTH = 2000;
const MAX_BATCH_ITEMS = 5;

const TAB_VARIANTS = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25 } },
  exit: { opacity: 0, y: -12, transition: { duration: 0.15 } },
};

const CARD_VARIANTS = {
  initial: { opacity: 0, scale: 0.95, y: 20 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function validateFile(file) {
  if (!file) return 'No file selected.';
  if (!ACCEPTED_TYPES.includes(file.type)) return 'Only JPEG, PNG, and WebP images are allowed.';
  if (file.size > MAX_FILE_SIZE) return 'File must be under 10 MB.';
  return null;
}

function ConfidenceBar({ value }) {
  const pct = Math.round((value ?? 0) * 100);
  const color =
    pct >= 80 ? 'bg-green-400' : pct >= 50 ? 'bg-yellow-300' : 'bg-red-300';

  return (
    <div className="w-full">
      <div className="flex justify-between text-sm font-bold mb-1">
        <span>Confidence</span>
        <span>{pct}%</span>
      </div>
      <div className="w-full h-4 bg-gray-200 border-2 border-black rounded-sm overflow-hidden">
        <motion.div
          className={`h-full ${color}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ResultCard — displays one analysis result
// ---------------------------------------------------------------------------

function ResultCard({ result, onSave, index = 0 }) {
  const data = result?.data ?? result;

  const handleCopyJSON = useCallback(() => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2)).catch(() => {
      /* clipboard may be blocked in some browsers */
    });
  }, [data]);

  return (
    <motion.div
      className="neu-card rounded-xl p-6 mb-6"
      variants={CARD_VARIANTS}
      initial="initial"
      animate="animate"
      transition={{ delay: index * 0.1 }}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <h3 className="text-2xl font-black">{data.title ?? 'Unknown Dish'}</h3>
        {data.confidence != null && (
          <div className="w-48 shrink-0">
            <ConfidenceBar value={data.confidence} />
          </div>
        )}
      </div>

      {/* Meta row */}
      <div className="flex flex-wrap gap-2 mb-4">
        {data.cuisineType && (
          <span className="neu-badge bg-blue-200 rounded-md">🌍 {data.cuisineType}</span>
        )}
        {data.mealType && (
          <span className="neu-badge bg-yellow-200 rounded-md">🍽️ {data.mealType}</span>
        )}
        {data.difficulty && (
          <span className="neu-badge bg-purple-200 rounded-md">📊 {data.difficulty}</span>
        )}
      </div>

      {/* Short description */}
      {data.shortDescription && (
        <p className="text-gray-700 mb-4 leading-relaxed">{data.shortDescription}</p>
      )}

      {/* Ingredients */}
      {data.ingredients?.length > 0 && (
        <div className="mb-4">
          <h4 className="font-bold text-lg mb-2">🧾 Ingredients</h4>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 list-disc list-inside text-sm">
            {data.ingredients.map((ing, i) => (
              <li key={i}>{typeof ing === 'string' ? ing : `${ing.name ?? ''} ${ing.quantity ?? ''}`.trim()}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Nutrition */}
      {data.nutrition && (
        <div className="mb-4">
          <h4 className="font-bold text-lg mb-2">📊 Nutrition</h4>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              { label: 'Calories', value: data.nutrition.calories, unit: 'kcal', bg: 'bg-orange-200' },
              { label: 'Protein', value: data.nutrition.protein, unit: 'g', bg: 'bg-red-200' },
              { label: 'Carbs', value: data.nutrition.carbs, unit: 'g', bg: 'bg-yellow-200' },
              { label: 'Fat', value: data.nutrition.fat, unit: 'g', bg: 'bg-blue-200' },
              { label: 'Fiber', value: data.nutrition.fiber, unit: 'g', bg: 'bg-green-200' },
            ].map(({ label, value, unit, bg }) => (
              <div
                key={label}
                className={`${bg} border-2 border-black rounded-lg p-2 text-center shadow-[2px_2px_0px_#000]`}
              >
                <div className="text-xs font-semibold uppercase">{label}</div>
                <div className="text-lg font-black">{value ?? '—'}</div>
                <div className="text-xs text-gray-600">{unit}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recipe steps */}
      {(data.recipeSteps?.length > 0 || data.steps?.length > 0) && (
        <div className="mb-4">
          <h4 className="font-bold text-lg mb-2">👨‍🍳 Steps</h4>
          <ol className="list-decimal list-inside space-y-1 text-sm">
            {(data.recipeSteps || data.steps).map((step, i) => (
              <li key={i} className="leading-relaxed">{step}</li>
            ))}
          </ol>
        </div>
      )}

      {/* Dietary labels */}
      {data.dietaryLabels?.length > 0 && (
        <div className="mb-4">
          <h4 className="font-bold text-lg mb-2">🥗 Dietary</h4>
          <div className="flex flex-wrap gap-2">
            {data.dietaryLabels.map((label) => (
              <span key={label} className="neu-badge bg-green-200 rounded-full">
                {label}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Tags */}
      {data.tags?.length > 0 && (
        <div className="mb-5">
          <h4 className="font-bold text-lg mb-2">🏷️ Tags</h4>
          <div className="flex flex-wrap gap-2">
            {data.tags.map((tag) => (
              <span key={tag} className="neu-badge bg-yellow-200 rounded-full">
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3 pt-2 border-t-2 border-black">
        <button
          type="button"
          className="neu-btn bg-green-300 px-5 py-2 rounded-lg text-sm"
          onClick={() => onSave(data)}
        >
          💾 Save to Catalog
        </button>
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Drop zone — reusable image upload area
// ---------------------------------------------------------------------------

function DropZone({ file, preview, onFile, error }) {
  const [dragActive, setDragActive] = useState(false);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragActive(false);
      const dropped = e.dataTransfer.files?.[0];
      if (dropped) onFile(dropped);
    },
    [onFile],
  );

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setDragActive(true);
  }, []);

  const handleDragLeave = useCallback(() => setDragActive(false), []);

  const handleInputChange = useCallback(
    (e) => {
      const selected = e.target.files?.[0];
      if (selected) onFile(selected);
    },
    [onFile],
  );

  return (
    <div>
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`
          relative flex flex-col items-center justify-center gap-3
          border-3 border-dashed rounded-xl p-8 cursor-pointer
          transition-all duration-200
          ${dragActive
            ? 'border-green-500 bg-green-100 shadow-[4px_4px_0px_#000] scale-[1.01]'
            : 'border-black bg-white hover:bg-yellow-50'
          }
        `}
        role="button"
        tabIndex={0}
        aria-label="Upload image. Drag and drop or click to browse."
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.currentTarget.querySelector('input[type=file]')?.click();
          }
        }}
      >
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          onChange={handleInputChange}
          aria-label="Choose image file"
        />

        {preview ? (
          <img
            src={preview}
            alt="Preview of selected food image"
            className="max-h-56 rounded-lg border-2 border-black shadow-[3px_3px_0px_#000]"
          />
        ) : (
          <>
            <span className="text-5xl" aria-hidden="true">📤</span>
            <p className="font-bold text-lg">Drag &amp; drop your food image here</p>
            <p className="text-sm text-gray-500">JPEG, PNG, or WebP — max 10 MB</p>
          </>
        )}

        {file && (
          <p className="text-sm font-semibold mt-1">
            {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
          </p>
        )}
      </div>

      {error && (
        <p className="mt-2 text-sm font-bold text-red-600 bg-red-100 border-2 border-red-400 rounded-md px-3 py-1">
          {error}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// TextInput — reusable textarea with char count
// ---------------------------------------------------------------------------

function TextInput({ value, onChange, placeholder, maxLength = MAX_TEXT_LENGTH }) {
  return (
    <div>
      <textarea
        className="neu-input w-full rounded-lg p-4 text-sm resize-y min-h-[120px] bg-white"
        placeholder={placeholder ?? 'Describe a dish, ingredient, or recipe…'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={maxLength}
        aria-label="Food description"
      />
      <div className="flex justify-end mt-1">
        <span className={`text-xs font-semibold ${value.length >= maxLength ? 'text-red-500' : 'text-gray-400'}`}>
          {value.length}/{maxLength}
        </span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function AnalyzePanel({ onResult, onSaveToCatalog }) {
  // Active tab
  const [activeTab, setActiveTab] = useState('image');

  // Image state
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageError, setImageError] = useState(null);

  // Text state
  const [textValue, setTextValue] = useState('');

  // Combined state
  const [comboFile, setComboFile] = useState(null);
  const [comboPreview, setComboPreview] = useState(null);
  const [comboFileError, setComboFileError] = useState(null);
  const [comboText, setComboText] = useState('');

  // Batch state
  const [batchItems, setBatchItems] = useState(['']);

  // Shared state
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null); // single result or array
  const [submitError, setSubmitError] = useState(null);

  // --- File selection helpers ------------------------------------------------

  const handleImageFile = useCallback((file) => {
    const err = validateFile(file);
    setImageError(err);
    if (err) {
      setImageFile(null);
      setImagePreview(null);
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setImagePreview(e.target.result);
    reader.readAsDataURL(file);
  }, []);

  const handleComboFile = useCallback((file) => {
    const err = validateFile(file);
    setComboFileError(err);
    if (err) {
      setComboFile(null);
      setComboPreview(null);
      return;
    }
    setComboFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setComboPreview(e.target.result);
    reader.readAsDataURL(file);
  }, []);

  // --- Batch helpers ---------------------------------------------------------

  const addBatchItem = useCallback(() => {
    setBatchItems((prev) => (prev.length < MAX_BATCH_ITEMS ? [...prev, ''] : prev));
  }, []);

  const removeBatchItem = useCallback((index) => {
    setBatchItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  }, []);

  const updateBatchItem = useCallback((index, value) => {
    setBatchItems((prev) => prev.map((item, i) => (i === index ? value : item)));
  }, []);

  // --- Submit ----------------------------------------------------------------

  const canSubmit = useCallback(() => {
    if (loading) return false;
    switch (activeTab) {
      case 'image':
        return !!imageFile && !imageError;
      case 'text':
        return textValue.trim().length > 0;
      case 'combined':
        return !!comboFile && !comboFileError;
      case 'batch':
        return batchItems.some((t) => t.trim().length > 0);
      default:
        return false;
    }
  }, [activeTab, imageFile, imageError, textValue, comboFile, comboFileError, batchItems, loading]);

  const handleSubmit = useCallback(async () => {
    setLoading(true);
    setSubmitError(null);
    setResults(null);

    try {
      let res;
      switch (activeTab) {
        case 'image':
          res = await analyzeImage(imageFile);
          break;
        case 'text':
          res = await analyzeText(textValue.trim());
          break;
        case 'combined':
          res = await analyzeCombined(comboFile, comboText.trim());
          break;
        case 'batch': {
          const descriptions = batchItems.map((t) => t.trim()).filter(Boolean);
          res = await analyzeBatch(descriptions);
          break;
        }
        default:
          return;
      }

      // Normalize: batch returns { data: [...] }, single returns { data: {...} }
      if (activeTab === 'batch') {
        setResults(Array.isArray(res?.data) ? res.data : [res?.data]);
      } else {
        setResults([res?.data ?? res]);
      }

      onResult?.(res);
    } catch (err) {
      setSubmitError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, imageFile, textValue, comboFile, comboText, batchItems, onResult]);

  // --- Save handler ----------------------------------------------------------

  const handleSave = useCallback(
    async (data) => {
      try {
        await saveEntry(data);
        onSaveToCatalog?.(data);
      } catch (err) {
        setSubmitError('Failed to save to catalog: ' + (err.message || 'Unknown error'));
      }
    },
    [onSaveToCatalog],
  );

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <section className="w-full max-w-4xl mx-auto">
      {/* Tab bar */}
      <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Analysis mode">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            role="tab"
            type="button"
            aria-selected={activeTab === tab.key}
            aria-controls={`panel-${tab.key}`}
            className={`
              neu-btn rounded-lg px-5 py-2 text-sm
              ${activeTab === tab.key ? 'bg-yellow-300 scale-105' : 'bg-white hover:bg-yellow-100'}
            `}
            onClick={() => {
              setActiveTab(tab.key);
              setResults(null);
              setSubmitError(null);
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          variants={TAB_VARIANTS}
          initial="initial"
          animate="animate"
          exit="exit"
          id={`panel-${activeTab}`}
          role="tabpanel"
          className="neu-card rounded-xl p-6 mb-6"
        >
          {/* ---- Image tab ------------------------------------------------- */}
          {activeTab === 'image' && (
            <div className="space-y-4">
              <h2 className="text-xl font-black">📷 Image Analysis</h2>
              <p className="text-sm text-gray-600">
                Upload a photo of any dish and let AI identify it.
              </p>
              <DropZone
                file={imageFile}
                preview={imagePreview}
                onFile={handleImageFile}
                error={imageError}
              />
            </div>
          )}

          {/* ---- Text tab -------------------------------------------------- */}
          {activeTab === 'text' && (
            <div className="space-y-4">
              <h2 className="text-xl font-black">✏️ Text Analysis</h2>
              <p className="text-sm text-gray-600">
                Describe a dish, ingredient list, or recipe in your own words.
              </p>
              <TextInput value={textValue} onChange={setTextValue} />
            </div>
          )}

          {/* ---- Combined tab ---------------------------------------------- */}
          {activeTab === 'combined' && (
            <div className="space-y-4">
              <h2 className="text-xl font-black">🔗 Combined Analysis</h2>
              <p className="text-sm text-gray-600">
                Upload an image and add text for the most accurate results.
              </p>
              <DropZone
                file={comboFile}
                preview={comboPreview}
                onFile={handleComboFile}
                error={comboFileError}
              />
              <TextInput
                value={comboText}
                onChange={setComboText}
                placeholder="Add context — e.g. 'homemade with extra garlic'…"
              />
            </div>
          )}

          {/* ---- Batch tab ------------------------------------------------- */}
          {activeTab === 'batch' && (
            <div className="space-y-4">
              <h2 className="text-xl font-black">📦 Batch Analysis</h2>
              <p className="text-sm text-gray-600">
                Describe up to {MAX_BATCH_ITEMS} dishes at once. Each gets its own result card.
              </p>

              <div className="space-y-3">
                {batchItems.map((item, i) => (
                  <div key={i} className="flex gap-2 items-start">
                    <span className="mt-3 font-black text-sm text-gray-500 w-6 text-right shrink-0">
                      {i + 1}.
                    </span>
                    <div className="flex-1">
                      <TextInput
                        value={item}
                        onChange={(v) => updateBatchItem(i, v)}
                        placeholder={`Dish #${i + 1} description…`}
                      />
                    </div>
                    <button
                      type="button"
                      className="neu-btn bg-red-300 rounded-lg px-3 py-2 text-sm mt-1 shrink-0"
                      onClick={() => removeBatchItem(i)}
                      disabled={batchItems.length <= 1}
                      aria-label={`Remove item ${i + 1}`}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              {batchItems.length < MAX_BATCH_ITEMS && (
                <button
                  type="button"
                  className="neu-btn bg-blue-300 rounded-lg px-4 py-2 text-sm"
                  onClick={addBatchItem}
                >
                  ＋ Add Item
                </button>
              )}
            </div>
          )}

          {/* Submit button */}
          <div className="mt-6">
            <button
              type="button"
              className={`
                neu-btn rounded-xl px-8 py-3 text-base w-full sm:w-auto
                ${canSubmit() ? 'bg-yellow-300 hover:bg-yellow-400' : 'bg-gray-200 cursor-not-allowed opacity-60'}
              `}
              disabled={!canSubmit()}
              onClick={handleSubmit}
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <svg
                    className="animate-spin h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                    />
                  </svg>
                  Analyzing…
                </span>
              ) : (
                '🔍 Analyze'
              )}
            </button>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Error message */}
      {submitError && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="neu-card rounded-xl p-4 mb-6 bg-red-100 border-red-400"
        >
          <p className="font-bold text-red-700">⚠️ {submitError}</p>
        </motion.div>
      )}

      {/* Results */}
      {results && results.length > 0 && (
        <div>
          <h2 className="text-2xl font-black mb-4">
            {results.length > 1 ? `📋 Results (${results.length})` : '📋 Result'}
          </h2>
          {results.map((r, i) => (
            <ResultCard key={i} result={r} onSave={handleSave} index={i} />
          ))}
        </div>
      )}
    </section>
  );
}

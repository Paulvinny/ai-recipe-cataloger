import { useState, useMemo } from 'react';
import { motion, Reorder } from 'framer-motion';
import { updateEntry, deleteEntry } from '../api';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const statusColor = {
  draft:     'bg-yellow-300',
  published: 'bg-green-300',
};

function fmt(value) {
  return value ?? '—';
}

/** Format an ISO timestamp to a readable string. */
function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function NutritionCard({ label, value, color }) {
  return (
    <div className={`neu-card rounded-xl p-4 text-center ${color}`}>
      <p className="text-xs font-bold uppercase tracking-wide mb-1">{label}</p>
      <p className="text-xl font-black">{fmt(value)}</p>
    </div>
  );
}

function Badge({ children, color = 'bg-gray-200' }) {
  return (
    <span className={`neu-badge rounded-md ${color}`}>{children}</span>
  );
}

function ConfidenceBar({ score }) {
  const pct = Math.round((score ?? 0) * 100);
  const barColor =
    pct >= 80 ? 'bg-green-400' :
    pct >= 50 ? 'bg-yellow-400' :
                'bg-red-400';

  return (
    <div>
      <div className="flex justify-between text-sm font-bold mb-1">
        <span>Confidence</span>
        <span>{pct}%</span>
      </div>
      <div className="w-full h-4 bg-gray-200 rounded-full border-2 border-black overflow-hidden">
        <motion.div
          className={`h-full ${barColor}`}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Editable list (ingredients / steps)
// ---------------------------------------------------------------------------

function EditableList({ items, onChange, ordered, placeholder }) {
  const addItem = () => onChange([...items, '']);

  const removeItem = (index) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const updateItem = (index, value) => {
    const updated = [...items];
    updated[index] = value;
    onChange(updated);
  };

  // If ordered and using Reorder (framer-motion)
  if (ordered) {
    return (
      <div className="space-y-2">
        <Reorder.Group axis="y" values={items} onReorder={onChange} className="space-y-2">
          {items.map((item, i) => (
            <Reorder.Item key={`step-${i}-${item.slice(0, 10)}`} value={item}>
              <div className="flex gap-2 items-start">
                <span className="neu-badge rounded-md bg-blue-300 mt-2 shrink-0 cursor-grab">
                  {i + 1}
                </span>
                <textarea
                  value={item}
                  onChange={(e) => updateItem(i, e.target.value)}
                  rows={2}
                  className="neu-input flex-1 rounded-lg px-3 py-2 text-sm bg-white resize-y"
                  placeholder={placeholder}
                />
                <button
                  type="button"
                  onClick={() => removeItem(i)}
                  className="neu-btn rounded-lg px-2 py-2 text-sm bg-red-300 hover:bg-red-400 shrink-0"
                  aria-label={`Remove step ${i + 1}`}
                >
                  ✕
                </button>
              </div>
            </Reorder.Item>
          ))}
        </Reorder.Group>
        <button
          type="button"
          onClick={addItem}
          className="neu-btn rounded-lg px-4 py-2 text-sm bg-green-300 hover:bg-green-400"
        >
          + Add Step
        </button>
      </div>
    );
  }

  // Unordered (ingredients)
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="flex gap-2 items-center">
          <input
            type="text"
            value={item}
            onChange={(e) => updateItem(i, e.target.value)}
            className="neu-input flex-1 rounded-lg px-3 py-2 text-sm bg-white"
            placeholder={placeholder}
          />
          <button
            type="button"
            onClick={() => removeItem(i)}
            className="neu-btn rounded-lg px-2 py-2 text-sm bg-red-300 hover:bg-red-400 shrink-0"
            aria-label={`Remove ingredient ${i + 1}`}
          >
            ✕
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={addItem}
        className="neu-btn rounded-lg px-4 py-2 text-sm bg-green-300 hover:bg-green-400"
      >
        + Add Ingredient
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section wrapper
// ---------------------------------------------------------------------------

function Section({ title, children, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
      className="neu-card rounded-xl p-5 mb-5"
    >
      {title && <h3 className="text-lg font-black mb-3">{title}</h3>}
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

function EntryDetail({ entry, onBack, onUpdate, onDelete, currentUserId }) {
  const [editing, setEditing]       = useState(false);
  const [saving, setSaving]         = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied]         = useState(false);

  // ---- Editable draft state -----------------------------------------------
  const [draft, setDraft] = useState(() => ({
    title:        entry.title        || '',
    shortDescription: entry.shortDescription || '',
    fullDescription:  entry.fullDescription  || '',
    cuisineType:  entry.cuisineType  || '',
    mealType:     entry.mealType     || '',
    difficulty:   entry.difficulty   || 'medium',
    prepTime:     entry.prepTime     || '',
    cookTime:     entry.cookTime     || '',
    servings:     entry.servings     || '',
    ingredients:  [...(entry.ingredients  || [])],
    recipeSteps:  [...(entry.recipeSteps  || [])],
    dietaryLabels:[...(entry.dietaryLabels || [])],
    tags:         [...(entry.tags         || [])],
    nutrition:    { ...(entry.nutrition   || {}) },
    status:       entry.status       || 'draft',
  }));

  const hasChanges = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify({
      title:        entry.title        || '',
      shortDescription: entry.shortDescription || '',
      fullDescription:  entry.fullDescription  || '',
      cuisineType:  entry.cuisineType  || '',
      mealType:     entry.mealType     || '',
      difficulty:   entry.difficulty   || 'medium',
      prepTime:     entry.prepTime     || '',
      cookTime:     entry.cookTime     || '',
      servings:     entry.servings     || '',
      ingredients:  [...(entry.ingredients  || [])],
      recipeSteps:  [...(entry.recipeSteps  || [])],
      dietaryLabels:[...(entry.dietaryLabels || [])],
      tags:         [...(entry.tags         || [])],
      nutrition:    { ...(entry.nutrition   || {}) },
      status:       entry.status       || 'draft',
    }),
    [draft, entry],
  );

  // ---- Handlers -----------------------------------------------------------

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateEntry(entry._id, draft);
      onUpdate(updated);
      setEditing(false);
    } catch (err) {
      console.error('Save failed:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusToggle = async () => {
    const newStatus = draft.status === 'published' ? 'draft' : 'published';
    setSaving(true);
    try {
      const updated = await updateEntry(entry._id, { status: newStatus });
      setDraft((d) => ({ ...d, status: newStatus }));
      onUpdate(updated);
    } catch (err) {
      console.error('Status toggle failed:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    try {
      await deleteEntry(entry._id);
      onDelete(entry._id);
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const handleCopyJSON = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(entry, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      console.error('Copy failed');
    }
  };

  const setField = (field, value) => setDraft((d) => ({ ...d, [field]: value }));

  const cancelEdit = () => {
    setDraft({
      title:        entry.title        || '',
      shortDescription: entry.shortDescription || '',
      fullDescription:  entry.fullDescription  || '',
      cuisineType:  entry.cuisineType  || '',
      mealType:     entry.mealType     || '',
      difficulty:   entry.difficulty   || 'medium',
      prepTime:     entry.prepTime     || '',
      cookTime:     entry.cookTime     || '',
      servings:     entry.servings     || '',
      ingredients:  [...(entry.ingredients  || [])],
      recipeSteps:  [...(entry.recipeSteps  || [])],
      dietaryLabels:[...(entry.dietaryLabels || [])],
      tags:         [...(entry.tags         || [])],
      nutrition:    { ...(entry.nutrition   || {}) },
      status:       entry.status       || 'draft',
    });
    setEditing(false);
  };

  // ---- Render helpers -----------------------------------------------------

  const readonlyField = (label, value) => (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-1">{label}</p>
      <p className="font-semibold">{fmt(value)}</p>
    </div>
  );

  const editableField = (label, field, placeholder = '') => (
    <div>
      <label className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-1 block">
        {label}
      </label>
      {editing ? (
        <input
          type="text"
          value={draft[field]}
          onChange={(e) => setField(field, e.target.value)}
          placeholder={placeholder}
          className="neu-input w-full rounded-lg px-3 py-2 text-sm bg-white"
        />
      ) : (
        <p className="font-semibold">{fmt(draft[field])}</p>
      )}
    </div>
  );

  // ========================================================================
  // JSX
  // ========================================================================

  const isOwner = !entry.userId || entry.userId === currentUserId;

  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -30 }}
      transition={{ duration: 0.3 }}
      className="w-full"
    >
      {/* ── Top bar ────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="neu-btn rounded-lg px-4 py-2 text-sm bg-white hover:bg-gray-100"
        >
          ← Back
        </button>

        <div className="flex-1" />

        {isOwner && (
          <>
            {!editing ? (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="neu-btn rounded-lg px-4 py-2 text-sm bg-blue-300 hover:bg-blue-400"
              >
                ✏️ Edit
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="neu-btn rounded-lg px-4 py-2 text-sm bg-gray-200 hover:bg-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || !hasChanges}
                  className="neu-btn rounded-lg px-4 py-2 text-sm bg-green-300 hover:bg-green-400 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? 'Saving…' : '💾 Save'}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleStatusToggle}
              disabled={saving}
              className={`neu-btn rounded-lg px-4 py-2 text-sm ${
                draft.status === 'published'
                  ? 'bg-yellow-300 hover:bg-yellow-400'
                  : 'bg-green-300 hover:bg-green-400'
              }`}
            >
              {draft.status === 'published' ? 'Unpublish' : 'Publish'}
            </button>

            <button
              type="button"
              onClick={handleDelete}
              onBlur={() => setConfirmDelete(false)}
              className={`neu-btn rounded-lg px-4 py-2 text-sm ${
                confirmDelete ? 'bg-red-500 text-white' : 'bg-red-300 hover:bg-red-400'
              }`}
            >
              {confirmDelete ? 'Confirm Delete?' : '🗑️ Delete'}
            </button>
          </>
        )}

        {!isOwner && (
          <span className="neu-badge bg-green-200 rounded-lg text-sm">📢 Published by community</span>
        )}
      </div>

      {/* ── Title & Description ────────────────────────────────────────── */}
      <Section delay={0.05}>
        {editing ? (
          <input
            type="text"
            value={draft.title}
            onChange={(e) => setField('title', e.target.value)}
            className="neu-input w-full rounded-lg px-4 py-3 text-2xl font-black bg-white mb-3"
            placeholder="Recipe title"
          />
        ) : (
          <h2 className="text-2xl font-black mb-3">{draft.title || 'Untitled Recipe'}</h2>
        )}

        <div className="flex flex-wrap gap-2 mb-3">
          <Badge color={statusColor[draft.status] || 'bg-gray-200'}>
            {draft.status}
          </Badge>
          {draft.cuisineType && <Badge color="bg-blue-300">{draft.cuisineType}</Badge>}
          {draft.mealType    && <Badge color="bg-purple-300">{draft.mealType}</Badge>}
        </div>

        {editing ? (
          <textarea
            value={draft.shortDescription}
            onChange={(e) => setField('shortDescription', e.target.value)}
            rows={2}
            className="neu-input w-full rounded-lg px-3 py-2 text-sm bg-white resize-y mb-2"
            placeholder="Short description"
          />
        ) : (
          <p className="text-gray-600 mb-2">{entry.shortDescription || '—'}</p>
        )}

        {entry.fullDescription && !editing && (
          <p className="text-sm text-gray-500">{entry.fullDescription}</p>
        )}
        {editing && (
          <textarea
            value={draft.fullDescription}
            onChange={(e) => setField('fullDescription', e.target.value)}
            rows={3}
            className="neu-input w-full rounded-lg px-3 py-2 text-sm bg-white resize-y"
            placeholder="Full description"
          />
        )}
      </Section>

      {/* ── Quick info grid ────────────────────────────────────────────── */}
      <Section title="Details" delay={0.1}>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {editableField('Cuisine',    'cuisineType',  'e.g. Italian')}
          {editableField('Meal Type',  'mealType',     'e.g. Dinner')}
          {editableField('Difficulty', 'difficulty',    'easy / medium / hard')}
          {editableField('Prep Time',  'prepTime',     'e.g. 15 min')}
          {editableField('Cook Time',  'cookTime',     'e.g. 30 min')}
          {editableField('Servings',   'servings',     'e.g. 4')}
        </div>
      </Section>

      {/* ── Confidence ─────────────────────────────────────────────────── */}
      {entry.confidence != null && (
        <Section title="AI Confidence" delay={0.15}>
          <ConfidenceBar score={entry.confidence} />
        </Section>
      )}

      {/* ── Ingredients ────────────────────────────────────────────────── */}
      <Section title="Ingredients" delay={0.2}>
        {editing ? (
          <EditableList
            items={draft.ingredients}
            onChange={(items) => setField('ingredients', items)}
            placeholder="Ingredient"
          />
        ) : (
          <ul className="list-disc list-inside space-y-1">
            {(entry.ingredients || []).length === 0 && (
              <li className="text-gray-400">No ingredients listed</li>
            )}
            {(entry.ingredients || []).map((ing, i) => (
              <li key={i} className="font-medium">{ing}</li>
            ))}
          </ul>
        )}
      </Section>

      {/* ── Nutrition ──────────────────────────────────────────────────── */}
      <Section title="Nutrition" delay={0.25}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <NutritionCard label="Calories" value={entry.nutrition?.calories != null ? `${entry.nutrition.calories} kcal` : undefined} color="bg-yellow-200" />
          <NutritionCard label="Protein"  value={entry.nutrition?.protein}  color="bg-red-200" />
          <NutritionCard label="Carbs"    value={entry.nutrition?.carbs}    color="bg-blue-200" />
          <NutritionCard label="Fat"      value={entry.nutrition?.fat}      color="bg-purple-200" />
          <NutritionCard label="Fiber"    value={entry.nutrition?.fiber}    color="bg-green-200" />
        </div>
      </Section>

      {/* ── Recipe Steps ───────────────────────────────────────────────── */}
      <Section title="Recipe Steps" delay={0.3}>
        {editing ? (
          <EditableList
            items={draft.recipeSteps}
            onChange={(items) => setField('recipeSteps', items)}
            ordered
            placeholder="Describe this step…"
          />
        ) : (
          <ol className="space-y-3">
            {(entry.recipeSteps || []).length === 0 && (
              <li className="text-gray-400">No steps listed</li>
            )}
            {(entry.recipeSteps || []).map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="neu-badge rounded-md bg-blue-300 shrink-0 mt-0.5">{i + 1}</span>
                <span className="font-medium">{step}</span>
              </li>
            ))}
          </ol>
        )}
      </Section>

      {/* ── Dietary Labels & Tags ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Section title="Dietary Labels" delay={0.35}>
          <div className="flex flex-wrap gap-2">
            {(entry.dietaryLabels || []).length === 0 && (
              <span className="text-gray-400 text-sm">None</span>
            )}
            {(entry.dietaryLabels || []).map((label) => (
              <Badge key={label} color="bg-green-300">{label}</Badge>
            ))}
          </div>
        </Section>

        <Section title="Tags" delay={0.4}>
          <div className="flex flex-wrap gap-2">
            {(entry.tags || []).length === 0 && (
              <span className="text-gray-400 text-sm">None</span>
            )}
            {(entry.tags || []).map((tag) => (
              <Badge key={tag} color="bg-purple-300">{tag}</Badge>
            ))}
          </div>
        </Section>
      </div>

      {/* ── Meta ───────────────────────────────────────────────────────── */}
      <Section title="Metadata" delay={0.45}>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          {readonlyField('Source Type',  entry.sourceType)}
          {readonlyField('Created',      formatDate(entry.createdAt))}
          {readonlyField('Last Updated', formatDate(entry.updatedAt))}
        </div>
      </Section>
    </motion.div>
  );
}

export default EntryDetail;

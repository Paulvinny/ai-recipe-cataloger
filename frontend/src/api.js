// ---------------------------------------------------------------------------
// API client for the AI Recipe Cataloger backend.
// All paths are relative so Vite's dev-server proxy forwards them to the
// Express backend (see vite.config.js → server.proxy).
// ---------------------------------------------------------------------------

const API_URL = 'http://localhost:3001';
const BASE = `${API_URL}/api/catalog`;
const AUTH = `${API_URL}/api/auth`;

// Token management
export function getToken() {
  return localStorage.getItem('token');
}

export function setToken(token) {
  localStorage.setItem('token', token);
}

export function removeToken() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch { return null; }
}

export function setStoredUser(user) {
  localStorage.setItem('user', JSON.stringify(user));
}

async function request(url, options = {}) {
  // Auto-attach token
  const token = getToken();
  if (token) {
    options.headers = {
      ...options.headers,
      Authorization: `Bearer ${token}`,
    };
  }

  const res = await fetch(url, options);

  if (!res.ok) {
    let errorBody;
    try {
      errorBody = await res.json();
    } catch {
      errorBody = { message: res.statusText };
    }
    const err = new Error(errorBody?.error || errorBody?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.body = errorBody;
    throw err;
  }

  // 204 No Content – nothing to parse
  if (res.status === 204) return null;

  return res.json();
}

// ---- Health ---------------------------------------------------------------

/** GET /health – quick server liveness check. */
export async function checkHealth() {
  return request(`${API_URL}/health`);
}

// ---- Analysis -------------------------------------------------------------

/**
 * POST /api/catalog/analyze/image
 * @param {File} file – image file selected by the user
 */
export async function analyzeImage(file) {
  const form = new FormData();
  form.append('image', file);
  return request(`${BASE}/analyze/image`, { method: 'POST', body: form });
}

/**
 * POST /api/catalog/analyze/text
 * @param {string} description – free-text recipe / food description
 */
export async function analyzeText(description) {
  return request(`${BASE}/analyze/text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description }),
  });
}

/**
 * POST /api/catalog/analyze/combined
 * @param {File}   file        – image file
 * @param {string} description – additional text context
 */
export async function analyzeCombined(file, description) {
  const form = new FormData();
  form.append('image', file);
  form.append('description', description);
  return request(`${BASE}/analyze/combined`, { method: 'POST', body: form });
}

/**
 * POST /api/catalog/analyze/batch
 * @param {string[]} descriptions – array of text descriptions
 */
export async function analyzeBatch(descriptions) {
  return request(`${BASE}/analyze/batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ descriptions }),
  });
}

// ---- Catalog CRUD ---------------------------------------------------------

/**
 * GET /api/catalog
 * @param {Object} [params] – optional query filters
 * @param {string} [params.search]
 * @param {string} [params.cuisine]
 * @param {string} [params.dietary]
 * @param {string} [params.status]
 * @param {string} [params.mealType]
 */
export async function getCatalog(params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      query.append(key, value);
    }
  }
  const qs = query.toString();
  return request(`${BASE}${qs ? `?${qs}` : ''}`);
}

/** GET /api/catalog/stats */
export async function getCatalogStats() {
  return request(`${BASE}/stats`);
}

/**
 * GET /api/catalog/:id
 * @param {string|number} id
 */
export async function getEntry(id) {
  return request(`${BASE}/${encodeURIComponent(id)}`);
}

/**
 * POST /api/catalog – create a new catalog entry.
 * @param {Object} data – entry payload
 */
export async function saveEntry(data) {
  return request(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

/**
 * PATCH /api/catalog/:id – partially update an existing entry.
 * @param {string|number} id
 * @param {Object}        data – fields to update
 */
export async function updateEntry(id, data) {
  return request(`${BASE}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

/**
 * DELETE /api/catalog/:id
 * @param {string|number} id
 */
export async function deleteEntry(id) {
  return request(`${BASE}/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

/** POST /api/catalog/chat - AI cooking assistant */
export async function chatWithAI(messages) {
  return request(`${BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  });
}

/** GET /api/catalog/public/search - Search published recipes or generate from AI */
export async function publicSearch(query) {
  return request(`${BASE}/public/search?q=${encodeURIComponent(query)}`);
}

// ---- Auth -----------------------------------------------------------------

export async function register(name, email, password) {
  const data = await request(`${AUTH}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  if (data.token) {
    setToken(data.token);
    setStoredUser(data.user);
  }
  return data;
}

export async function login(email, password) {
  const data = await request(`${AUTH}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (data.token) {
    setToken(data.token);
    setStoredUser(data.user);
  }
  return data;
}

export async function getMe() {
  return request(`${AUTH}/me`);
}

export default {
  checkHealth,
  analyzeImage,
  analyzeText,
  analyzeCombined,
  analyzeBatch,
  getCatalog,
  getCatalogStats,
  getEntry,
  saveEntry,
  updateEntry,
  deleteEntry,
  chatWithAI,
  publicSearch,
  register,
  login,
  getMe,
  getToken,
  setToken,
  removeToken,
  getStoredUser,
  setStoredUser,
};

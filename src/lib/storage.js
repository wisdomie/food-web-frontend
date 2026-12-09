/**
 * Browser storage for the profile, meal log and Diet Advisor conversations.
 * Everything stays on this device (localStorage); nothing is sent anywhere.
 * Reads and writes never throw, so private-mode browsers still work, just
 * without persistence.
 */

const KEYS = {
  profile: 'foodapp.profile',
  meals: 'foodapp.meals',
  conversations: 'foodapp.conversations',
  lastAnalysis: 'foodapp.lastAnalysis',
};

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// ---- Profile ----

export const getProfile = () => load(KEYS.profile, null);
export const saveProfile = (profile) => save(KEYS.profile, profile);

// ---- Last analysed food (lets the Diet Advisor answer "is this healthy?") ----

export const getLastAnalysis = () => load(KEYS.lastAnalysis, null);
export const saveLastAnalysis = (foodClass, grams) => save(KEYS.lastAnalysis, { food_class: foodClass, grams });

// ---- Meals ----

export const getMeals = () => load(KEYS.meals, []);

export function logMeal(meal) {
  const entry = { ...meal, id: newId(), logged_at: new Date().toISOString() };
  save(KEYS.meals, [...getMeals(), entry]);
  return entry;
}

export function deleteMeal(id) {
  save(KEYS.meals, getMeals().filter((m) => m.id !== id));
}

// ---- Conversations ----

export const getConversations = () => load(KEYS.conversations, []);

export function saveConversation(conversation) {
  const others = getConversations().filter((c) => c.id !== conversation.id);
  save(KEYS.conversations, [conversation, ...others]);
}

export function deleteConversation(id) {
  save(KEYS.conversations, getConversations().filter((c) => c.id !== id));
}

export function createConversation(title) {
  return { id: newId(), title, messages: [], created_at: new Date().toISOString() };
}

export function clearAllData() {
  Object.values(KEYS).forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      // storage unavailable; nothing to clear
    }
  });
}

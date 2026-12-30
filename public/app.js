'use strict';

const PRACTICE_COUNT = 20;
const MOCK_QUESTION_COUNT = 40;
const MOCK_TIMER_MINUTES = 30;
const REQUEUE_GAP = 5;
const MASTERED_BOX = 3;
const BOX_INTERVALS_DAYS = [0, 1, 2, 4];
const DAY_MS = 24 * 60 * 60 * 1000;
const STORAGE_KEY = 'cbt.progress.v1';
const SESSION_KEY = 'cbt.session.v1';
const VIEW_KEY = 'cbt.view.v1';
const IDENTITY_KEY = 'cbt.identity.v1';
const OUTBOX_KEY = 'cbt.outbox.v1';
const SUMMARY_KEY = 'cbt.summary.v1';
const SYNC_BATCH_SIZE = 200;
const OUTBOX_MAX = 2000;
const SYNC_DELAY_MS = 1200;
const URGENT_TIMER_SECONDS = 5 * 60;

const ICON_PATHS = {
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h13l-2.5 4L18 12H5"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2"/><path d="M9 2h6"/>',
  arrowRight: '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
  arrowLeft: '<path d="M20 12H5"/><path d="m11 6-6 6 6 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
  xCircle: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5"/><path d="M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
  radio: '<circle cx="12" cy="12" r="6"/>',
  radioOn: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  tag: '<path d="M20 13 13 20a2 2 0 0 1-2.8 0L3 12.8V3h9.8L20 10.2a2 2 0 0 1 0 2.8Z"/><circle cx="8" cy="8" r="1"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  message: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.2A8.4 8.4 0 0 1 3 12a8.4 8.4 0 0 1 8.4-8.4h.6A8.4 8.4 0 0 1 21 11.5Z"/>',
  code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
  flask: '<path d="M9 3h6"/><path d="M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7.5 15h9"/>',
  atom: '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(45 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(-45 12 12)"/>',
  molecule: '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="m7.7 7.2 2.9 8.8M16.3 7.2l-2.9 8.8M8 6h8"/>',
  beaker: '<path d="M6 3h12"/><path d="M8 3v14a4 4 0 0 0 8 0V3"/><path d="M8 12h8"/>',
  bolt: '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z"/><path d="M19 19H6a2 2 0 0 0-2 2"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  hexagon: '<path d="m12 2 8.5 5v10L12 22l-8.5-5V7L12 2Z"/><circle cx="12" cy="12" r="2.5"/>'
};

const COURSE_COLORS = ['#86EFAC', '#93C5FD', '#FDE68A', '#FCA5A5', '#C4B5FD', '#67E8F9', '#F9A8D4', '#FDBA74'];
const COURSE_ICONS = ['flask', 'atom', 'molecule', 'beaker', 'bolt', 'book', 'globe', 'hexagon'];
const RECENT_COURSES_LIMIT = 6;

const state = {
  catalog: [],
  catalogError: null,
  currentCourseCode: null,
  recentCourses: [],
  progress: Object.create(null),
  identity: null,
  storageError: false,
  session: null,
  lastSummary: null
};

let mockTimerId = null;
let persistReady = false;
let syncTimerId = null;
let syncInFlight = false;
let exitGuardInstalled = false;
let allowExit = false;

function icon(name) {
  const template = document.createElement('template');
  template.innerHTML = `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name] || ''}</svg>`;
  return template.content.firstElementChild;
}

function appendChildren(parent, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    parent.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === null || value === undefined || value === false) continue;
      if (key === 'class') {
        el.className = value;
      } else if (key === 'text') {
        el.textContent = value;
      } else if (key === 'dataset') {
        for (const [dataKey, dataValue] of Object.entries(value)) {
          if (dataValue !== null && dataValue !== undefined) el.dataset[dataKey] = String(dataValue);
        }
      } else if (key === 'style') {
        el.setAttribute('style', value);
      } else if (key.startsWith('on') && typeof value === 'function') {
        el.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (key in el && !key.startsWith('aria') && !key.startsWith('data') && typeof el[key] !== 'function') {
        el[key] = value;
      } else {
        el.setAttribute(key, value === true ? '' : String(value));
      }
    }
  }
  appendChildren(el, children);
  return el;
}

function shuffle(items) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function readProgress() {
  let rawText = null;
  try {
    rawText = window.localStorage.getItem(STORAGE_KEY);
  } catch (err) {
    console.warn('Could not access saved progress.', err);
    state.storageError = true;
    return Object.create(null);
  }
  if (!rawText) return Object.create(null);
  let raw;
  try {
    raw = JSON.parse(rawText);
  } catch (err) {
    console.warn('Saved progress was corrupt and has been reset.', err);
    return Object.create(null);
  }
  const clean = Object.create(null);
  if (!isPlainObject(raw)) return clean;
  for (const [id, record] of Object.entries(raw)) {
    if (!isPlainObject(record)) continue;
    const box = Number(record.box);
    const due = Number(record.due);
    if (!Number.isFinite(box) || !Number.isFinite(due)) continue;
    const updatedAt = Number(record.updatedAt);
    clean[id] = {
      box: Math.min(MASTERED_BOX, Math.max(0, Math.trunc(box))),
      due,
      updatedAt: Number.isFinite(updatedAt) ? updatedAt : due
    };
  }
  return clean;
}

function readStoredJson(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Could not read saved app state.', err);
    return null;
  }
}

function saveProgress() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    state.storageError = false;
    return true;
  } catch (err) {
    console.warn('Could not save progress.', err);
    state.storageError = true;
    return false;
  }
}

function saveSummary() {
  if (!persistReady) return;
  try {
    if (state.lastSummary) {
      window.localStorage.setItem(SUMMARY_KEY, JSON.stringify(state.lastSummary));
    } else {
      window.localStorage.removeItem(SUMMARY_KEY);
    }
  } catch (err) {
    console.warn('Could not save last results.', err);
  }
}

function setLastSummary(summary) {
  state.lastSummary = summary;
  saveSummary();
}

function readSummary() {
  const raw = readStoredJson(SUMMARY_KEY);
  if (!isPlainObject(raw)) return null;
  if (typeof raw.courseCode !== 'string') return null;
  if (raw.mode !== 'practice' && raw.mode !== 'missed' && raw.mode !== 'mock') return null;
  if (!Array.isArray(raw.results) || raw.results.length === 0) return null;
  for (const result of raw.results) {
    if (!isPlainObject(result) || !isPlainObject(result.q) || typeof result.q.id !== 'string') {
      return null;
    }
  }
  return raw;
}

function restoreSummary() {
  const summary = readSummary();
  if (!summary) return false;
  const course = state.catalog.find((item) => item.code === summary.courseCode);
  if (!course) return false;
  state.currentCourseCode = course.code;
  state.lastSummary = summary;
  renderResultScreen();
  return true;
}

function normalizeName(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ');
}

function makeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`;
}

function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  if (!timeoutMs) return fetch(url, options);
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs) });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
}

function readIdentity() {
  const raw = readStoredJson(IDENTITY_KEY);
  if (!isPlainObject(raw)) return null;
  const deviceId = typeof raw.deviceId === 'string' ? raw.deviceId.trim() : '';
  const name = normalizeName(raw.name);
  if (!deviceId || !name) return null;
  return {
    deviceId,
    name,
    studentId: Number.isFinite(Number(raw.studentId)) ? Number(raw.studentId) : null
  };
}

function saveIdentity(identity) {
  try {
    window.localStorage.setItem(IDENTITY_KEY, JSON.stringify(identity));
  } catch (err) {
    console.warn('Could not save student identity.', err);
  }
}

function readOutbox() {
  const raw = readStoredJson(OUTBOX_KEY);
  if (!Array.isArray(raw)) return [];
  return raw.filter(isPlainObject);
}

function writeOutbox(queue) {
  try {
    window.localStorage.setItem(OUTBOX_KEY, JSON.stringify(queue));
  } catch (err) {
    console.warn('Could not queue answer for upload.', err);
  }
}

function enqueueEvents(events) {
  if (!events || events.length === 0) return;
  const queue = readOutbox();
  for (const event of events) queue.push(event);
  if (queue.length > OUTBOX_MAX) queue.splice(0, queue.length - OUTBOX_MAX);
  writeOutbox(queue);
  scheduleSync();
}

function enqueueEvent(event) {
  enqueueEvents([event]);
}

function scheduleSync(delay = SYNC_DELAY_MS) {
  if (syncTimerId) clearTimeout(syncTimerId);
  syncTimerId = setTimeout(() => {
    syncTimerId = null;
    flushOutbox();
  }, delay);
}

function courseCodeForQuestion(questionId) {
  for (const course of state.catalog) {
    if (course.questions.some((question) => question.id === questionId)) return course.code;
  }
  return 'UNKNOWN';
}

function makeSnapshotEvent(identity, questionId, record) {
  return {
    eventId: `snapshot:${identity.deviceId}:${questionId}`,
    questionId,
    course: courseCodeForQuestion(questionId),
    correct: null,
    mode: 'snapshot',
    box: record.box,
    due: record.due,
    updatedAt: record.updatedAt,
    answeredAt: record.updatedAt
  };
}

function applyRemoteState(data, identity) {
  if (!data || !isPlainObject(data.progress)) return false;
  if (Number.isFinite(Number(data.studentId))) {
    identity.studentId = Number(data.studentId);
    saveIdentity(identity);
  }
  if (typeof data.name === 'string' && normalizeName(data.name)) {
    identity.name = normalizeName(data.name);
    saveIdentity(identity);
  }

  const remote = Object.create(null);
  for (const [qid, record] of Object.entries(data.progress)) {
    if (!isPlainObject(record)) continue;
    const box = Number(record.box);
    const due = Number(record.due);
    if (!Number.isFinite(box) || !Number.isFinite(due)) continue;
    const updatedAt = Number(record.updatedAt);
    remote[qid] = {
      box: Math.min(MASTERED_BOX, Math.max(0, Math.trunc(box))),
      due,
      updatedAt: Number.isFinite(updatedAt) ? updatedAt : due
    };
  }

  const snapshots = [];
  for (const [qid, record] of Object.entries(state.progress)) {
    const server = remote[qid];
    if (!server || record.updatedAt > server.updatedAt) {
      snapshots.push(makeSnapshotEvent(identity, qid, record));
    }
  }
  if (snapshots.length > 0) enqueueEvents(snapshots);

  let changed = false;
  for (const [qid, record] of Object.entries(remote)) {
    const local = getRecord(qid);
    if (!local || record.updatedAt > local.updatedAt) {
      state.progress[qid] = { box: record.box, due: record.due, updatedAt: record.updatedAt };
      changed = true;
    }
  }
  if (changed) saveProgress();
  return changed;
}

async function registerIdentity(name) {
  const clean = normalizeName(name);
  if (!clean) return null;
  const identity = { deviceId: makeId(), name: clean, studentId: null };
  state.identity = identity;
  saveIdentity(identity);
  try {
    const res = await fetchWithTimeout('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId: identity.deviceId, name: identity.name })
    });
    if (res.ok) {
      const data = await res.json();
      applyRemoteState(data, identity);
    }
  } catch (err) {
    console.warn('Could not register with the server; will retry when online.', err);
  }
  return identity;
}

async function ensureRegistered() {
  const identity = state.identity;
  if (!identity) return false;
  try {
    const res = await fetchWithTimeout('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId: identity.deviceId, name: identity.name })
    });
    if (!res.ok) return false;
    const data = await res.json();
    applyRemoteState(data, identity);
    return true;
  } catch (err) {
    console.warn('Could not register with the server; will retry when online.', err);
    return false;
  }
}

async function pullProgress() {
  const identity = state.identity;
  if (!identity) return false;
  try {
    const res = await fetchWithTimeout(
      `/api/state?deviceId=${encodeURIComponent(identity.deviceId)}`,
      { headers: { Accept: 'application/json' } }
    );
    if (res.status === 404) {
      await ensureRegistered();
      return false;
    }
    if (!res.ok) return false;
    const data = await res.json();
    return applyRemoteState(data, identity);
  } catch (err) {
    console.warn('Could not load synced progress; using local data.', err);
    return false;
  }
}

async function flushOutbox(useKeepalive = false) {
  if (syncInFlight) return false;
  const identity = state.identity;
  if (!identity) return false;
  if (readOutbox().length === 0) return true;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  syncInFlight = true;
  try {
    let reRegistered = false;
    while (true) {
      const batch = readOutbox().slice(0, SYNC_BATCH_SIZE);
      if (batch.length === 0) return true;
      const res = await fetchWithTimeout('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId: identity.deviceId, events: batch }),
        keepalive: useKeepalive
      }, useKeepalive ? 0 : 8000);
      if (res.status === 404 && !reRegistered) {
        reRegistered = true;
        const ok = await ensureRegistered();
        if (!ok) return false;
        continue;
      }
      if (!res.ok) return false;
      const sent = new Set(batch.map((event) => event.eventId));
      writeOutbox(readOutbox().filter((event) => !sent.has(event.eventId)));
      if (batch.length < SYNC_BATCH_SIZE) return true;
    }
  } catch (err) {
    console.warn('Progress upload failed; will retry.', err);
    return false;
  } finally {
    syncInFlight = false;
  }
}

function getRecord(questionId) {
  const record = state.progress[questionId];
  if (!isPlainObject(record) || !Number.isFinite(record.box) || !Number.isFinite(record.due)) {
    return null;
  }
  return record;
}

function makeAttemptFromStored(question, stored) {
  if (!isPlainObject(stored) || !Array.isArray(stored.order)) return null;
  if (question.type !== 'mcq') {
    return stored.order.length === 0 ? prepareAttempt(question) : null;
  }
  const order = stored.order;
  if (order.length !== question.options.length) return null;
  const valid = order.every((value, index) =>
    Number.isInteger(value)
      && value >= 0
      && value < question.options.length
      && order.indexOf(value) === index
  );
  if (!valid) return null;
  return {
    q: question,
    order,
    options: order.map((index) => {
      const option = question.options[index];
      return { text: option.text, correct: option.correct, why: option.why };
    })
  };
}

function persistSession() {
  if (!persistReady) return;
  const session = state.session;
  if (!session) {
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch (err) {
      console.warn('Could not clear saved session.', err);
    }
    return;
  }
  if (session.mode === 'mock') {
    if (!session.mock || session.mock.finished || session.mock.confirmSubmit) return;
    const payload = {
      mode: 'mock',
      courseCode: session.courseCode,
      questionIds: session.mock.attempts.map((attempt) => attempt.q.id),
      orders: session.mock.attempts.map((attempt) => attempt.order),
      answers: session.mock.answers,
      index: session.mock.index,
      deadline: session.mock.deadline
    };
    try {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    } catch (err) {
      console.warn('Could not save the running mock.', err);
    }
    return;
  }
  const queued = [
    session.current ? { id: session.current.q.id, order: session.current.order } : null,
    ...session.queue.map((attempt) => ({ id: attempt.q.id, order: attempt.order }))
  ];
  const payload = {
    mode: session.mode,
    courseCode: session.courseCode,
    questionIds: queued.filter(Boolean).map((item) => item.id),
    orders: queued.filter(Boolean).map((item) => item.order),
    answered: session.results.map((result) => ({
      id: result.q.id,
      order: result.order || []
    })),
    answers: session.results.map((result) => (result.selected === null ? null : result.selected)),
    corrects: session.results.map((result) => result.correct),
    feedback: session.feedback
      ? { answered: session.results.length, correct: session.feedback.correct }
      : null
  };
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('Could not save the running session.', err);
  }
}

function persistView() {
  if (!persistReady) return;
  try {
    window.localStorage.setItem(VIEW_KEY, JSON.stringify({
      courseCode: state.currentCourseCode,
      recentCourses: state.recentCourses
    }));
  } catch (err) {
    console.warn('Could not save the last page.', err);
  }
}

function touchRecentCourse(code) {
  if (!code) return;
  const next = [code, ...state.recentCourses.filter((item) => item !== code)];
  state.recentCourses = next.slice(0, RECENT_COURSES_LIMIT);
  persistView();
}

function orderCoursesByRecent(catalog, recentCourses) {
  const byCode = new Map(catalog.map((course) => [course.code, course]));
  const ordered = [];
  for (const code of recentCourses) {
    const course = byCode.get(code);
    if (course) {
      ordered.push(course);
      byCode.delete(code);
    }
  }
  for (const course of catalog) {
    if (byCode.has(course.code)) ordered.push(course);
  }
  return ordered;
}

function courseVisual(course) {
  const code = String(course.code || '');
  let hash = 0;
  for (let i = 0; i < code.length; i += 1) {
    hash = (hash * 31 + code.charCodeAt(i)) >>> 0;
  }
  return {
    color: COURSE_COLORS[hash % COURSE_COLORS.length],
    iconName: course.error ? 'alert' : COURSE_ICONS[hash % COURSE_ICONS.length]
  };
}

function findQuestionById(course, id) {
  return course.questions.find((question) => question.id === id) || null;
}

function restoreSession() {
  const payload = readStoredJson(SESSION_KEY);
  if (!isPlainObject(payload)) return false;
  const courseCode = typeof payload.courseCode === 'string' ? payload.courseCode : '';
  const course = state.catalog.find((item) => item.code === courseCode);
  if (!course || course.questions.length === 0) return false;
  if (!Array.isArray(payload.questionIds) || !Array.isArray(payload.orders)) return false;

  if (payload.mode === 'mock') {
    if (typeof payload.deadline !== 'number' || payload.deadline - Date.now() <= 0) return false;
    const attempts = [];
    for (let i = 0; i < payload.questionIds.length; i += 1) {
      const question = findQuestionById(course, payload.questionIds[i]);
      if (!question) return false;
      const attempt = makeAttemptFromStored(question, { order: payload.orders[i] });
      if (!attempt) return false;
      attempts.push(attempt);
    }
    if (attempts.length === 0) return false;
    const answers = Array.isArray(payload.answers)
      ? payload.answers.slice(0, attempts.length)
      : new Array(attempts.length).fill(null);
    while (answers.length < attempts.length) answers.push(null);
    const index = Math.min(attempts.length - 1, Math.max(0, Math.trunc(Number(payload.index) || 0)));
    state.session = {
      mode: 'mock',
      courseCode: course.code,
      queue: [],
      current: null,
      feedback: null,
      results: [],
      mock: {
        attempts,
        answers,
        index,
        deadline: payload.deadline,
        finished: false,
        confirmSubmit: false
      }
    };
    mockTimerId = window.setInterval(tickMock, 250);
    renderMockQuestion({ scrollTop: true, centerCurrentChip: true });
    return true;
  }

  if (payload.mode !== 'practice' && payload.mode !== 'missed') return false;
  if (!Array.isArray(payload.answered)) return false;
  const answeredAttempts = [];
  for (const entry of payload.answered) {
    if (!isPlainObject(entry) || typeof entry.id !== 'string') return false;
    const question = findQuestionById(course, entry.id);
    if (!question) return false;
    const attempt = makeAttemptFromStored(question, entry);
    if (!attempt) return false;
    answeredAttempts.push(attempt);
  }
  const answeredIds = new Set(answeredAttempts.map((attempt) => attempt.q.id));
  const remaining = [];
  for (let i = 0; i < payload.questionIds.length; i += 1) {
    const questionId = payload.questionIds[i];
    if (answeredIds.has(questionId)) continue;
    const question = findQuestionById(course, questionId);
    if (!question) return false;
    const attempt = makeAttemptFromStored(question, { order: payload.orders[i] });
    if (!attempt) return false;
    remaining.push(attempt);
  }
  if (answeredAttempts.length === 0 && remaining.length === 0) return false;
  const answers = Array.isArray(payload.answers) ? payload.answers : [];
  const corrects = Array.isArray(payload.corrects) ? payload.corrects : [];
  const answeredCount = Math.min(answers.length, corrects.length, answeredAttempts.length);
  const results = [];
  for (let i = 0; i < answeredCount; i += 1) {
    results.push(makeResult(answeredAttempts[i], answers[i]));
  }
  const feedback = isPlainObject(payload.feedback) && payload.feedback.answered === answeredCount && answeredCount > 0
    ? results[results.length - 1]
    : null;
  state.session = {
    mode: payload.mode,
    courseCode: course.code,
    queue: remaining,
    current: feedback ? null : remaining.shift() || null,
    feedback,
    results
  };
  if (!state.session.current && !feedback) {
    finishPracticeSession(false);
    return true;
  }
  renderPracticeQuestion({ scrollTop: true });
  return true;
}

function normalizeCatalogEntry(raw) {
  if (!isPlainObject(raw)) return null;
  const code = typeof raw.code === 'string' ? raw.code.trim() : '';
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  const file = typeof raw.file === 'string' ? raw.file.trim() : '';
  if (!code || !title || !file) return null;
  return { code, title, file };
}

function normalizeQuestion(raw) {
  if (!isPlainObject(raw)) return null;
  const id = typeof raw.id === 'string' ? raw.id.trim() : '';
  const question = typeof raw.question === 'string' ? raw.question.trim() : '';
  const type = raw.type === 'mcq' || raw.type === 'fill' ? raw.type : null;
  if (!id || !question || !type) return null;

  const topic = typeof raw.topic === 'string' && raw.topic.trim() ? raw.topic.trim() : 'general';
  const pattern = typeof raw.pattern === 'string' ? raw.pattern.trim() : '';
  const source = typeof raw.source === 'string' ? raw.source.trim() : '';
  const check = raw.check === true;
  let options = [];
  let accept = [];
  const why = typeof raw.why === 'string' ? raw.why.trim() : '';

  if (type === 'mcq') {
    if (!Array.isArray(raw.options) || raw.options.length < 2 || raw.options.length > 4) return null;
    const normalizedOptions = [];
    for (const option of raw.options) {
      if (!isPlainObject(option)) return null;
      const text = typeof option.text === 'string' ? option.text.trim() : '';
      if (!text) return null;
      normalizedOptions.push({
        text,
        correct: option.correct === true,
        why: typeof option.why === 'string' ? option.why.trim() : ''
      });
    }
    if (normalizedOptions.filter((option) => option.correct).length !== 1) return null;
    options = normalizedOptions;
  } else {
    if (!Array.isArray(raw.accept)) return null;
    accept = raw.accept
      .map((value) => (typeof value === 'string' ? value.trim() : String(value ?? '').trim()))
      .filter(Boolean);
    if (accept.length === 0 || !why) return null;
  }

  return { id, topic, type, question, options, accept, why, pattern, source, check };
}

async function loadCourseBank(entry) {
  const res = await fetch(`data/${encodeURIComponent(entry.file)}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status} loading ${entry.file}`);
  let raw;
  try {
    raw = await res.json();
  } catch (err) {
    throw new Error(`${entry.file} is not valid JSON`);
  }
  if (!Array.isArray(raw)) throw new Error(`${entry.file} must contain an array of questions`);
  const questions = [];
  let skipped = 0;
  for (const item of raw) {
    const normalized = normalizeQuestion(item);
    if (normalized) questions.push(normalized);
    else skipped += 1;
  }
  if (skipped > 0) console.warn(`Skipped ${skipped} invalid question(s) in ${entry.file}.`);
  if (raw.length > 0 && questions.length === 0) throw new Error(`No valid questions found in ${entry.file}`);
  return questions;
}

async function loadCatalog() {
  const res = await fetch('data/index.json', { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status} loading data/index.json`);
  let raw;
  try {
    raw = await res.json();
  } catch (err) {
    throw new Error('data/index.json is not valid JSON');
  }
  if (!Array.isArray(raw)) throw new Error('data/index.json must contain an array of courses');

  const entries = [];
  for (const item of raw) {
    const entry = normalizeCatalogEntry(item);
    if (entry) entries.push(entry);
    else console.warn('Skipped invalid course entry in data/index.json.', item);
  }

  const loaded = await Promise.all(entries.map(async (entry) => {
    try {
      const questions = await loadCourseBank(entry);
      return { ...entry, questions, error: null };
    } catch (err) {
      console.warn(err);
      return { ...entry, questions: [], error: err && err.message ? err.message : 'Unable to load question bank.' };
    }
  }));

  state.catalog = loaded;
}

function getCurrentCourse() {
  if (!state.currentCourseCode) return null;
  return state.catalog.find((course) => course.code === state.currentCourseCode) || null;
}

function getCourseStats(course) {
  const stats = {
    total: course.questions.length,
    seen: 0,
    mastered: 0,
    due: 0,
    missed: 0,
    fresh: 0,
    boxes: new Array(MASTERED_BOX + 1).fill(0)
  };
  const now = Date.now();
  for (const question of course.questions) {
    const record = getRecord(question.id);
    if (!record) {
      stats.fresh += 1;
      continue;
    }
    stats.seen += 1;
    stats.boxes[record.box] += 1;
    if (record.box >= MASTERED_BOX) stats.mastered += 1;
    if (record.box === 0) stats.missed += 1;
    if (record.due <= now) stats.due += 1;
  }
  return stats;
}

function getCourseStatus(stats, course) {
  if (course.error) return { label: 'ERROR', tone: 'error' };
  if (stats.total === 0) return { label: 'NO QUESTIONS', tone: 'error' };
  if (stats.seen === 0) return { label: 'NOT STARTED', tone: 'new' };
  if (stats.mastered === stats.total) return { label: 'MASTERED', tone: 'done' };
  if (stats.missed > 0) return { label: 'RETRY MISSED', tone: 'due' };
  if (stats.due > 0) return { label: 'REVIEW DUE', tone: 'due' };
  if (stats.seen < stats.total) return { label: 'IN PROGRESS', tone: 'progress' };
  return { label: 'UP TO DATE', tone: 'done' };
}

function buildStatusChip(status) {
  return h('span', { class: `card-status card-status--${status.tone}` }, status.label);
}

function recordAnswer(question, correct, persist, meta) {
  const now = Date.now();
  const prev = getRecord(question.id);
  const prevBox = prev ? prev.box : 0;
  let box;
  let due;
  if (correct) {
    box = Math.min(MASTERED_BOX, prevBox + 1);
    due = now + (BOX_INTERVALS_DAYS[box] || 0) * DAY_MS;
  } else {
    box = 0;
    due = now;
  }
  state.progress[question.id] = { box, due, updatedAt: now };
  if (persist) saveProgress();
  const session = state.session;
  const mode = meta && meta.mode ? meta.mode : (session && session.mode) || 'practice';
  const course = meta && meta.course
    ? meta.course
    : (session && session.courseCode) || courseCodeForQuestion(question.id);
  if (state.identity) {
    enqueueEvent({
      eventId: makeId(),
      questionId: question.id,
      course,
      correct: Boolean(correct),
      mode,
      box,
      due,
      updatedAt: now,
      answeredAt: now
    });
  }
  return state.progress[question.id];
}

function prepareAttempt(question) {
  if (question.type !== 'mcq') return { q: question, order: [], options: [] };
  const order = shuffle(question.options.map((_, index) => index));
  const options = order.map((index) => {
    const option = question.options[index];
    return { text: option.text, correct: option.correct, why: option.why };
  });
  return { q: question, order, options };
}

function normalizeFill(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function checkFill(question, value) {
  const typed = normalizeFill(value);
  if (!typed) return false;
  return question.accept.some((answer) => normalizeFill(answer) === typed);
}

function correctOption(question) {
  return question.options.find((option) => option.correct) || question.options[0] || null;
}

function makeResult(attempt, answer) {
  const question = attempt.q;
  if (question.type === 'mcq') {
    const selected = Number.isInteger(answer) && answer >= 0 && answer < attempt.options.length ? answer : null;
    const chosen = selected === null ? null : attempt.options[selected];
    const right = correctOption(question);
    return {
      q: question,
      order: attempt.order || [],
      answered: chosen !== null,
      correct: Boolean(chosen && chosen.correct),
      selected,
      selectedText: chosen ? chosen.text : '',
      selectedWhy: chosen ? chosen.why : '',
      correctText: right ? right.text : '',
      correctWhy: right ? right.why : '',
      explanation: right ? right.why : ''
    };
  }
  const trimmed = typeof answer === 'string' ? answer.trim() : '';
  const answered = trimmed.length > 0;
  return {
    q: question,
    order: attempt.order || [],
    answered,
    correct: answered && checkFill(question, trimmed),
    selected: trimmed,
    selectedText: trimmed,
    selectedWhy: '',
    correctText: question.accept[0] || '',
    correctWhy: question.why || '',
    explanation: question.why || ''
  };
}

function hasMockAnswer(answer) {
  if (Number.isInteger(answer)) return true;
  return typeof answer === 'string' && answer.trim().length > 0;
}

function setChrome(meta) {
  if (meta.title) document.title = `${meta.title} | Pattern CBT`;
  const statusEl = document.getElementById('top-status');
  if (statusEl && meta.status) statusEl.textContent = meta.status;
  const footerEl = document.getElementById('footer-affirmation');
  if (footerEl && meta.footer) footerEl.textContent = meta.footer;
}

function installExitGuard() {
  if (exitGuardInstalled) return;
  try {
    window.history.pushState({ cbtGuard: true }, '');
    exitGuardInstalled = true;
  } catch (err) {
    exitGuardInstalled = false;
  }
}

function syncExitGuard() {
  installExitGuard();
}

function handlePopState() {
  if (allowExit) {
    allowExit = false;
    return;
  }
  const leave = window.confirm('Leave Pattern-Driven CBT Practice? Your progress is saved and you can continue later.');
  if (!leave) {
    try {
      window.history.pushState({ cbtGuard: true }, '');
      exitGuardInstalled = true;
    } catch (err) {
      exitGuardInstalled = false;
    }
    return;
  }
  allowExit = true;
  exitGuardInstalled = false;
  try {
    window.history.back();
  } catch (err) {
    allowExit = false;
  }
  window.setTimeout(() => {
    allowExit = false;
    if (!exitGuardInstalled && document.visibilityState !== 'hidden') installExitGuard();
  }, 1000);
}

function renderPanel(panel, meta, options = {}) {
  const screen = document.getElementById('screen');
  screen.replaceChildren(panel);
  for (const name of Array.from(document.body.classList)) {
    if (name.startsWith('page-')) document.body.classList.remove(name);
  }
  if (meta.panelId) {
    screen.classList.add(`panel--${meta.panelId}`);
    document.body.classList.add(`page-${meta.panelId}`);
  }
  setChrome(meta);
  if (options.scrollTop && !options.keepView) window.scrollTo(0, 0);
  if (options.revealSelector) {
    const reveal = screen.querySelector(options.revealSelector);
    if (reveal && typeof reveal.scrollIntoView === 'function') reveal.scrollIntoView({ block: 'nearest' });
  }
  if (options.focusSelector) {
    const target = screen.querySelector(options.focusSelector);
    if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
  }
  syncExitGuard();
}

function buildSegmentedMeter(total, filled, label) {
  const totalValue = Math.max(1, Math.trunc(total));
  const filledValue = Math.max(0, Math.min(totalValue, Math.trunc(filled)));
  const segments = Math.min(40, totalValue);
  const lit = totalValue <= 40 ? filledValue : Math.round((filledValue / totalValue) * segments);
  const meter = h('div', {
    class: 'segmented-meter',
    role: 'progressbar',
    'aria-label': label,
    'aria-valuemin': 0,
    'aria-valuemax': totalValue,
    'aria-valuenow': filledValue
  });
  for (let i = 0; i < segments; i += 1) {
    meter.append(h('span', { class: `segment${i < lit ? ' is-filled' : ''}` }));
  }
  return meter;
}

function buildCourseMeter(lit, label) {
  const meter = h('span', {
    class: 'segmented-meter',
    role: 'meter',
    'aria-label': label,
    'aria-valuemin': 0,
    'aria-valuemax': 12,
    'aria-valuenow': lit
  });
  for (let i = 0; i < 12; i += 1) {
    meter.append(h('span', { class: `segment${i < lit ? ' is-filled' : ''}` }));
  }
  return meter;
}

function buildNotice(label, text, modifier) {
  const kind = modifier || '';
  const iconName = kind === 'callout--warning' ? 'alert' : kind === 'callout--success' ? 'checkCircle' : 'info';
  return h('div', { class: `callout ${kind} cut-xs` },
    h('span', { class: 'callout-icon', 'aria-hidden': 'true' }, icon(iconName)),
    h('div', {},
      h('span', { class: 'callout-label' }, label),
      h('p', { class: 'callout-text' }, text)
    )
  );
}

function buildStorageWarning() {
  if (!state.storageError) return null;
  return buildNotice(
    'LOCAL STORAGE',
    'PROGRESS COULD NOT BE SAVED ON THIS DEVICE. CHECK BROWSER STORAGE SETTINGS, THEN RELOAD.',
    'callout--warning'
  );
}

function buildScreenHead({ index, title, subtitle, glyph, action }) {
  const titleRow = h('div', { class: 'title-row' },
    h('h1', { class: 'display-title' }, title),
    glyph ? h('span', { class: 'head-glyph', 'aria-hidden': 'true' }, icon(glyph)) : null
  );
  return h('section', { class: 'section-head' },
    h('div', { class: 'section-topline' },
      h('p', { class: 'index-heading' }, index),
      action || null
    ),
    titleRow,
    subtitle ? h('p', { class: 'section-sub' }, subtitle) : null
  );
}

function buildTelemetry(cells) {
  return h('div', { class: 'telemetry-panel' },
    cells.map((cell) => h('div', { class: 'telemetry-cell' },
      h('span', { class: 'telemetry-label' }, cell.label),
      h('span', { class: `telemetry-value${cell.accent ? ' is-accent' : ''}` }, cell.value)
    ))
  );
}

function buildStat(label, value, accent) {
  return h('span', { class: 'stat' },
    h('span', { class: 'stat-label' }, label),
    h('span', { class: `stat-value${accent ? ' is-accent' : ''}` }, value)
  );
}

function goToCourses() {
  clearMockTimer();
  state.session = null;
  persistSession();
  setLastSummary(null);
  state.currentCourseCode = null;
  persistView();
  renderCoursesScreen();
}

function renderCoursesLoadingScreen() {
  const panel = h('section', { class: 'screen-panel' },
    buildScreenHead({ index: 'COURSES', title: 'SELECT COURSE', glyph: 'layers' }),
    h('div', { class: 'callout cut-xs' },
      h('span', { class: 'callout-icon', 'aria-hidden': 'true' }, icon('layers')),
      h('div', {},
        h('span', { class: 'callout-label' }, 'LOADING'),
        h('p', { class: 'callout-text' }, 'LOADING COURSES...')
      )
    )
  );
  renderPanel(panel, {
    panelId: 'courses-loading',
    title: 'SELECT COURSE',
    status: 'LOADING',
    footer: 'PRACTICE MAKES PROGRESS.'
  }, { scrollTop: true });
}

function continueBoot() {
  if (restoreSession()) return;
  if (restoreSummary()) return;
  renderCoursesScreen();
}

function renderNameScreen(options = {}) {
  const notice = options.notice || null;
  const input = h('input', {
    id: 'student-name',
    class: 'text-input',
    type: 'text',
    name: 'student-name',
    placeholder: 'E.G Young Graduate',
    autocomplete: 'name',
    maxlength: 60,
    autocapitalize: 'words',
    'aria-describedby': 'student-name-hint'
  });
  const submit = h('button', {
    type: 'submit',
    class: 'btn cut-xs',
    disabled: true
  }, icon('check'), 'START PRACTISING');
  input.addEventListener('input', () => {
    submit.disabled = normalizeName(input.value) === '' || form.dataset.busy === 'true';
  });
  const form = h('form', {
    class: 'fill-form form-card',
    noValidate: true,
    onsubmit: async (event) => {
      event.preventDefault();
      const name = normalizeName(input.value);
      if (!name || form.dataset.busy === 'true') return;
      form.dataset.busy = 'true';
      submit.disabled = true;
      submit.replaceChildren(icon('clock'), 'SAVING');
      const identity = await registerIdentity(name);
      if (!identity) {
        form.dataset.busy = 'false';
        submit.disabled = false;
        submit.replaceChildren(icon('check'), 'START PRACTISING');
        return;
      }
      continueBoot();
    }
  },
    h('label', { class: 'field-label', for: 'student-name' }, 'YOUR NAME'),
    h('div', { class: 'fill-row' }, input, submit),
    h('p', { class: 'field-hint', id: 'student-name-hint' },
      'YOUR PROGRESS IS SAVED ON THIS DEVICE AND SYNCED WHEN YOU USE THE SAME NAME ON YOUR PHONE AND PC.'
    )
  );

  const panel = h('section', { class: 'screen-panel' },
    buildScreenHead({
      index: 'WELCOME',
      title: 'Pattern-Driven CBT Practice',
      subtitle: 'INDEPENDENT STUDENT PROJECT // CHEMISTRY & INDUSTRIAL CHEMISTRY',
      glyph: 'target'
    }),
    notice ? buildNotice('NOTICE', notice, 'callout--warning') : null,
    form
  );

  renderPanel(panel, {
    panelId: 'identity',
    title: 'WELCOME',
    status: 'ONLINE',
    footer: 'PRACTICE MAKES PROGRESS.'
  }, { scrollTop: true });
}

async function switchStudent() {
  const identity = state.identity;
  if (!identity) return;
  const ok = window.confirm(
    `Change student? Local progress for ${identity.name} will be cleared from this device after syncing.`
  );
  if (!ok) return;
  const synced = await flushOutbox();
  if (!synced && readOutbox().length > 0) {
    window.alert('Some answers have not uploaded yet. Connect to the internet and try again.');
    return;
  }
  if (syncTimerId) {
    clearTimeout(syncTimerId);
    syncTimerId = null;
  }
  for (const key of [STORAGE_KEY, SESSION_KEY, VIEW_KEY, OUTBOX_KEY, SUMMARY_KEY, IDENTITY_KEY]) {
    try {
      window.localStorage.removeItem(key);
    } catch (err) {
      console.warn('Could not clear local state.', err);
    }
  }
  clearMockTimer();
  state.identity = null;
  state.progress = Object.create(null);
  state.session = null;
  setLastSummary(null);
  state.currentCourseCode = null;
  state.recentCourses = [];
  renderNameScreen();
}

async function runCatalogLoad() {
  const bootView = readStoredJson(VIEW_KEY);
  renderCoursesLoadingScreen();
  try {
    await loadCatalog();
    state.catalogError = null;
  } catch (err) {
    console.warn(err);
    state.catalogError = err && err.message ? err.message : 'Unable to load course index.';
    state.catalog = [];
  }
  persistReady = true;
  state.progress = readProgress();
  state.identity = readIdentity();
  if (bootView && isPlainObject(bootView)) {
    if (typeof bootView.courseCode === 'string'
      && state.catalog.some((course) => course.code === bootView.courseCode)) {
      state.currentCourseCode = bootView.courseCode;
    }
    if (Array.isArray(bootView.recentCourses)) {
      const validCodes = new Set(state.catalog.map((course) => course.code));
      state.recentCourses = bootView.recentCourses
        .filter((code, index, arr) => typeof code === 'string' && validCodes.has(code) && arr.indexOf(code) === index)
        .slice(0, RECENT_COURSES_LIMIT);
    }
  }
  if (!state.identity) {
    renderNameScreen();
    return;
  }
  await pullProgress();
  continueBoot();
}

function buildCourseCard(course, index, options = {}) {
  const stats = getCourseStats(course);
  const status = getCourseStatus(stats, course);
  const visual = courseVisual(course);
  const hasError = Boolean(course.error);
  const total = course.questions.length;
  const isRecent = Boolean(options.isRecent);
  const ariaLabel = hasError
    ? `${course.code} ${course.title}. Error loading questions: ${course.error}`
    : `${course.code} ${course.title}. ${status.label}. ${stats.seen} of ${total} practised, ${stats.mastered} mastered, ${stats.due} due now.`;

  const bodyChildren = [];
  if (hasError) {
    bodyChildren.push(h('span', { class: 'card-error' }, `COULD NOT LOAD QUESTIONS // ${course.error}`));
  } else {
    bodyChildren.push(h('span', { class: 'card-stats' },
      buildStat('SEEN', `${stats.seen}/${total}`, false),
      buildStat('MASTERED', String(stats.mastered), false),
      buildStat('DUE', String(stats.due), stats.due > 0)
    ));
    const lit = total > 0 ? Math.round((stats.seen / total) * 12) : 0;
    bodyChildren.push(h('span', { class: 'meter-row' },
      buildCourseMeter(lit, `${stats.seen} of ${total} questions practised`),
      h('span', { class: 'meter-ratio' }, `${stats.seen}/${total}`),
      total > 0 && stats.mastered === total
        ? h('span', { class: 'status-control is-complete', 'aria-hidden': 'true' }, icon('check'))
        : null
    ));
  }

  return h('li', { class: 'card-item' },
    h('button', {
      type: 'button',
      class: `course-card cut-sm course-card--${status.tone}`,
      style: `--course-accent: ${visual.color}`,
      dataset: { code: course.code },
      disabled: hasError,
      'aria-label': ariaLabel,
      onclick: hasError ? null : () => {
        state.currentCourseCode = course.code;
        setLastSummary(null);
        touchRecentCourse(course.code);
        renderModesScreen();
      }
    },
      h('span', { class: 'card-index' }, pad2(index + 1)),
      h('span', { class: 'card-body' },
        h('span', { class: 'card-topline' },
          h('span', { class: 'card-code-wrap' },
            h('span', { class: 'card-code' }, course.code),
            buildStatusChip(status),
            isRecent ? h('span', { class: 'card-recent' }, stats.seen > 0 ? 'LAST PRACTISED' : 'RECENT') : null
          ),
          h('span', { class: 'card-icon', 'aria-hidden': 'true' }, icon(visual.iconName))
        ),
        h('span', { class: 'card-title' }, course.title),
        bodyChildren
      ),
      h('span', { class: 'card-arrow', 'aria-hidden': 'true' }, icon(hasError ? 'alert' : 'arrowRight'))
    )
  );
}

function renderCoursesScreen() {
  persistView();
  if (state.catalogError) {
    const panel = h('section', { class: 'screen-panel' },
      buildScreenHead({ index: 'COURSES', title: 'SELECT COURSE', glyph: 'layers' }),
      buildNotice(
        'COURSE LIST ERROR',
        `${state.catalogError} // CHECK public/data/index.json AND TRY AGAIN.`,
        'callout--warning'
      ),
      h('div', { class: 'result-actions' },
        h('button', { type: 'button', class: 'btn cut-xs', onclick: () => { runCatalogLoad(); } },
          icon('repeat'),
          'TRY AGAIN'
        )
      )
    );
    renderPanel(panel, {
      panelId: 'courses',
      title: 'SELECT COURSE',
      status: 'ERROR',
      footer: 'CHECK YOUR CONNECTION AND TRY AGAIN.'
    }, { scrollTop: true });
    return;
  }

  const orderedCatalog = orderCoursesByRecent(state.catalog, state.recentCourses);
  const statsByCode = new Map(state.catalog.map((course) => [course.code, getCourseStats(course)]));
  const totalDue = state.catalog.reduce((sum, course) => sum + statsByCode.get(course.code).due, 0);
  const practisedCourses = state.catalog.reduce((sum, course) => sum + (statsByCode.get(course.code).seen > 0 ? 1 : 0), 0);
  const courseList = state.catalog.length === 0
    ? buildNotice(
      'NO COURSES YET',
      'ADD A QUESTION FILE TO public/data/ AND ITS ENTRY TO public/data/index.json, THEN RELOAD.',
      'callout--warning'
    )
    : h('ul', { class: 'card-list' }, orderedCatalog.map((course, index) =>
      buildCourseCard(course, index, { isRecent: state.recentCourses[0] === course.code })
    ));

  const panel = h('section', { class: 'screen-panel' },
    buildScreenHead({
      index: 'COURSES',
      title: 'SELECT COURSE',
      subtitle: `CHOOSE A COURSE TO START PRACTISING // STUDENT: ${state.identity ? state.identity.name.toUpperCase() : 'NOT SET'}`,
      glyph: 'layers',
      action: state.identity ? h('button', {
        type: 'button',
        class: 'micro-button',
        'aria-label': `Change student (currently ${state.identity.name})`,
        onclick: switchStudent
      }, icon('radio'), 'CHANGE STUDENT') : null
    }),
    buildStorageWarning(),
    buildTelemetry([
      { label: 'COURSES', value: String(state.catalog.length) },
      { label: 'PRACTISED', value: `${practisedCourses}/${state.catalog.length}` },
      { label: 'DUE NOW', value: String(totalDue), accent: totalDue > 0 }
    ]),
    courseList
  );

  renderPanel(panel, {
    panelId: 'courses',
    title: 'SELECT COURSE',
    status: 'READY',
    footer: 'PRACTICE MAKES PROGRESS.'
  }, { scrollTop: true, keepView: true });
}

function renderModesScreen(notice) {
  const course = getCurrentCourse();
  if (!course) {
    renderCoursesScreen();
    return;
  }
  persistView();

  const stats = getCourseStats(course);
  const status = getCourseStatus(stats, course);
  const visual = courseVisual(course);
  const total = course.questions.length;
  const bankBroken = Boolean(course.error);
  const bankEmpty = total === 0;
  const locked = bankBroken || bankEmpty;
  const practiceCount = Math.min(PRACTICE_COUNT, total);
  const mockCount = Math.min(MOCK_QUESTION_COUNT, total);

  const modeDefs = [
    {
      mode: 'practice',
      no: '01',
      icon: 'repeat',
      title: 'PRACTICE',
      desc: `UP TO ${practiceCount} QUESTION${practiceCount === 1 ? '' : 'S'} // DUE FIRST, THEN NEW // FEEDBACK AFTER EACH ANSWER`,
      meta: `${stats.due} DUE NOW // ${stats.fresh} NEW // REVIEW BOXES 1-${MASTERED_BOX} // MISSED QUESTIONS RETURN AFTER ABOUT ${REQUEUE_GAP} QUESTIONS`,
      disabled: locked,
      run: () => startPracticeSession('practice')
    },
    {
      mode: 'missed',
      no: '02',
      icon: 'flag',
      title: 'MISSED ONLY',
      desc: `${stats.missed} QUESTION${stats.missed === 1 ? '' : 'S'} IN BOX 0 // RETRY THE ONES YOU MISSED`,
      meta: stats.missed > 0
        ? `RETRY ONLY QUESTIONS IN BOX 0 // THEY RETURN AFTER ABOUT ${REQUEUE_GAP} QUESTIONS`
        : 'NO MISSED QUESTIONS YET // FINISH A PRACTICE ROUND FIRST',
      disabled: locked || stats.missed === 0,
      run: () => startPracticeSession('missed')
    },
    {
      mode: 'mock',
      no: '03',
      icon: 'clock',
      title: 'MOCK EXAM',
      desc: `${mockCount} QUESTION${mockCount === 1 ? '' : 'S'} // ${MOCK_TIMER_MINUTES}-MINUTE TIMER // FEEDBACK AT THE END`,
      meta: 'NO FEEDBACK DURING THE EXAM // UNANSWERED QUESTIONS COUNT AS MISSED',
      disabled: locked,
      run: startMockSession
    }
  ];

  const modeCards = h('div', { class: 'card-list' },
    modeDefs.map((def) => h('button', {
      type: 'button',
      class: 'mode-card cut-sm',
      dataset: { mode: def.mode },
      disabled: def.disabled,
      'aria-label': `${def.title}. ${def.desc}. ${def.meta}`,
      onclick: def.disabled ? null : def.run
    },
      h('span', { class: 'card-index' }, def.no),
      h('span', { class: 'mode-icon', 'aria-hidden': 'true' }, icon(def.icon)),
      h('span', { class: 'mode-body' },
        h('span', { class: 'mode-title' }, def.title),
        h('span', { class: 'mode-desc' }, def.desc),
        h('span', { class: 'mode-meta' }, def.meta)
      ),
      h('span', { class: 'card-arrow', 'aria-hidden': 'true' }, icon('arrowRight'))
    ))
  );

  const panel = h('section', { class: 'screen-panel' },
    buildScreenHead({
      index: 'MODES',
      title: 'SELECT MODE',
      subtitle: `${course.code} // ${course.title}`,
      glyph: 'sliders',
      action: h('button', {
        type: 'button',
        class: 'micro-button',
        'aria-label': 'Back to courses',
        onclick: goToCourses
      }, icon('arrowLeft'), 'COURSES')
    }),
    buildStorageWarning(),
    notice ? buildNotice('NOTICE', notice) : null,
    bankBroken ? buildNotice('COURSE ERROR', course.error, 'callout--warning') : null,
    bankEmpty && !bankBroken
      ? buildNotice('NO QUESTIONS', `NO QUESTIONS FOUND IN ${course.file}.`, 'callout--warning')
      : null,
    buildTelemetry([
      { label: 'PRACTISED', value: `${stats.seen}/${total}` },
      { label: 'MASTERED', value: `${stats.mastered}/${total}` },
      { label: 'DUE NOW', value: String(stats.due), accent: stats.due > 0 }
    ]),
    h('div', { class: 'progress-card', style: `--course-accent: ${visual.color}` },
      h('div', { class: 'progress-card-head' },
        h('span', { class: 'card-code' }, course.code),
        buildStatusChip(status)
      ),
      h('div', { class: 'meter-row' },
        buildCourseMeter(total > 0 ? Math.round((stats.seen / total) * 12) : 0, `${stats.seen} of ${total} questions practised`),
        h('span', { class: 'meter-ratio' }, `${stats.seen}/${total}`)
      ),
      h('p', { class: 'section-note' },
        `BOX 0 (MISSED): ${stats.boxes[0]} // BOX 1: ${stats.boxes[1]} // BOX 2: ${stats.boxes[2]} // MASTERED (BOX ${MASTERED_BOX}): ${stats.boxes[MASTERED_BOX]} // NOT STARTED: ${stats.fresh}`
      ),
      h('p', { class: 'section-note' },
        `A QUESTION IS MASTERED AFTER ${MASTERED_BOX} CORRECT ANSWERS IN SEPARATE REVIEWS. BOTH PRACTICE AND MOCK EXAMS COUNT.`
      )
    ),
    modeCards
  );

  renderPanel(panel, {
    panelId: 'modes',
    title: 'SELECT MODE',
    status: bankBroken ? 'ERROR' : 'CHOOSE A MODE',
    footer: 'CHOOSE A MODE TO START.'
  }, { scrollTop: true });
}


function buildPracticeQueue(questions) {
  const now = Date.now();
  const due = [];
  const fresh = [];
  const upcoming = [];
  for (const question of questions) {
    const record = getRecord(question.id);
    if (!record) fresh.push(question);
    else if (record.due <= now) due.push(question);
    else upcoming.push(question);
  }
  const ordered = [...shuffle(due), ...shuffle(fresh)];
  if (ordered.length < PRACTICE_COUNT) {
    ordered.push(...shuffle(upcoming));
  }
  return ordered.slice(0, PRACTICE_COUNT);
}

function startPracticeSession(mode) {
  clearMockTimer();
  const course = getCurrentCourse();
  if (!course || course.questions.length === 0) {
    renderModesScreen('NO QUESTIONS AVAILABLE YET.');
    return;
  }
  let source;
  if (mode === 'practice') {
    source = buildPracticeQueue(course.questions);
  } else if (mode === 'missed') {
    source = shuffle(course.questions.filter((question) => {
      const record = getRecord(question.id);
      return Boolean(record && record.box === 0);
    }));
  } else {
    return;
  }
  if (source.length === 0) {
    renderModesScreen(mode === 'missed'
      ? 'NO MISSED QUESTIONS LEFT.'
      : 'NO QUESTIONS AVAILABLE.');
    return;
  }
  setLastSummary(null);
  state.session = {
    mode,
    courseCode: course.code,
    queue: source.map(prepareAttempt),
    current: null,
    feedback: null,
    results: []
  };
  state.session.current = state.session.queue.shift();
  persistSession();
  renderPracticeQuestion({ scrollTop: true });
}

function practiceProgress() {
  const session = state.session;
  const total = session.results.length + session.queue.length + (session.feedback ? 0 : 1);
  const number = session.feedback ? Math.max(1, session.results.length) : session.results.length + 1;
  return { number, total };
}

function finishPracticeSession(early) {
  const session = state.session;
  if (!session || session.mode === 'mock') return;
  const results = session.results.slice();
  if (results.length === 0) {
    state.session = null;
    renderModesScreen('SESSION ENDED // NO ANSWERS RECORDED.');
    return;
  }
  state.session = null;
  persistSession();
  setLastSummary({
    courseCode: session.courseCode,
    mode: session.mode,
    results,
    early: Boolean(early),
    timedOut: false
  });
  renderResultScreen();
}

function buildSourceLine(source) {
  return h('p', { class: 'source-line' },
    h('span', {}, 'SOURCE'),
    source
  );
}

function buildPracticeOption(option, index, feedback) {
  const selected = Boolean(feedback && feedback.selected === index);
  const classes = ['option'];
  let indicatorName = 'radio';

  if (selected) classes.push('is-selected');
  if (feedback) {
    if (option.correct) {
      classes.push('is-correct');
      indicatorName = 'check';
    } else if (selected) {
      classes.push('is-wrong');
      indicatorName = 'x';
    } else {
      classes.push('is-dimmed');
    }
  }

  let ariaLabel = `Option ${String.fromCharCode(97 + index)}: ${option.text}`;
  if (feedback) {
    if (option.correct) ariaLabel += '. Correct answer';
    else if (selected) ariaLabel += '. Your answer, incorrect';
    else ariaLabel += '. Incorrect';
  }

  return h('button', {
    type: 'button',
    class: classes.join(' '),
    disabled: Boolean(feedback),
    'aria-label': ariaLabel,
    onclick: feedback ? null : () => answerPractice(index)
  },
    h('span', { class: 'option-key' }, String.fromCharCode(97 + index)),
    h('span', { class: 'option-text' }, option.text),
    h('span', { class: 'option-indicator', 'aria-hidden': 'true' }, icon(indicatorName))
  );
}

function buildPracticeFill(question, feedback) {
  const value = feedback ? (feedback.answered ? feedback.selectedText : '') : '';
  const input = h('input', {
    id: 'fill-answer',
    class: 'text-input',
    type: 'text',
    inputmode: 'text',
    placeholder: 'ENTER YOUR ANSWER',
    autocomplete: 'off',
    autocapitalize: 'off',
    value,
    disabled: Boolean(feedback),
    'aria-describedby': 'fill-hint'
  });
  const checkButton = h('button', {
    type: 'submit',
    class: 'btn btn--check cut-xs',
    disabled: Boolean(feedback) || value.trim() === ''
  }, feedback ? 'CHECKED' : 'CHECK');

  input.addEventListener('input', () => {
    checkButton.disabled = Boolean(feedback) || input.value.trim() === '';
  });

  const form = h('form', {
    class: 'fill-form',
    noValidate: true,
    onsubmit: (event) => {
      event.preventDefault();
      if (feedback) return;
      if (input.value.trim() === '') {
        input.focus();
        return;
      }
      answerPractice(input.value);
    }
  },
    h('label', { class: 'field-label', for: 'fill-answer' }, 'TYPE YOUR ANSWER'),
    h('div', { class: 'fill-row' }, input, checkButton),
    h('p', { class: 'field-hint', id: 'fill-hint' },
      feedback
        ? (feedback.correct
          ? 'ACCEPTED'
          : 'NOT ACCEPTED // SEE THE CORRECT ANSWER BELOW')
        : 'CAPITALISATION AND EXTRA SPACES ARE IGNORED'
    )
  );

  return form;
}

function buildBoxTrack(box) {
  const cells = [];
  for (let i = 0; i <= MASTERED_BOX; i += 1) {
    const classes = ['box-cell'];
    if (i <= box) classes.push('is-filled');
    if (i === box) classes.push('is-current');
    cells.push(h('span', { class: classes.join(' ') }));
  }
  return h('div', { class: 'box-row' },
    h('span', { class: 'callout-label' }, 'REVIEW BOX'),
    h('div', {
      class: 'box-track',
      role: 'meter',
      'aria-label': `Review box ${box} of ${MASTERED_BOX}`,
      'aria-valuemin': 0,
      'aria-valuemax': MASTERED_BOX,
      'aria-valuenow': box
    }, cells),
    h('span', { class: 'box-count' }, `BOX ${box}/${MASTERED_BOX}`)
  );
}

function buildFeedback(question, result, options = {}) {
  const record = getRecord(question.id);
  const box = result.correct ? (record ? record.box : 0) : 0;
  let statusText;
  if (result.correct) {
    if (record && box >= MASTERED_BOX) {
      statusText = `BOX ${box} OF ${MASTERED_BOX} // MASTERED`;
    } else if (record) {
      const days = BOX_INTERVALS_DAYS[box] || 0;
      statusText = `BOX ${box} OF ${MASTERED_BOX} // NEXT REVIEW IN ${days} DAY${days === 1 ? '' : 'S'}`;
    } else {
      statusText = 'CORRECT';
    }
  } else {
    statusText = `BOX 0 OF ${MASTERED_BOX} // RESET // DUE NOW`;
  }

  const children = [
    h('div', { class: 'feedback-head' },
      h('span', { class: 'feedback-icon', 'aria-hidden': 'true' }, icon(result.correct ? 'checkCircle' : 'xCircle')),
      h('div', { class: 'feedback-heading' },
        h('h2', { class: 'feedback-title' }, result.correct ? 'CORRECT' : 'INCORRECT'),
        h('span', { class: 'feedback-status' }, statusText)
      )
    ),
    buildBoxTrack(box)
  ];

  if (!result.correct && result.answered && question.type === 'fill') {
    children.push(h('div', { class: 'feedback-response' },
      h('span', { class: 'callout-label' }, 'YOUR ANSWER'),
      h('p', {}, result.selectedText || 'NO ANSWER')
    ));
  }

  children.push(h('div', { class: 'feedback-response' },
    h('span', { class: 'callout-label' }, 'CORRECT ANSWER'),
    h('p', {}, result.correctText || '—')
  ));

  children.push(h('div', { class: 'why-block' },
    h('span', { class: 'callout-label' }, 'WHY'),
    h('p', {}, result.explanation || 'No explanation supplied.')
  ));

  if (!result.correct && question.type === 'mcq' && result.selectedWhy && result.selectedWhy !== result.explanation) {
    children.push(h('div', { class: 'why-block' },
      h('span', { class: 'why-secondary-label' }, 'YOUR OPTION // WHY IT WAS WRONG'),
      h('p', { class: 'why-secondary' }, result.selectedWhy)
    ));
  }

  if (question.pattern) {
    children.push(h('div', { class: 'pattern-block' },
      h('span', { class: 'callout-label' }, 'HOW TO SOLVE'),
      h('p', {}, question.pattern)
    ));
  }

  if (!result.correct && options.requeue !== false) {
    children.push(h('div', { class: 'feedback-requeue' },
      `THIS QUESTION WILL APPEAR AGAIN IN ABOUT ${REQUEUE_GAP} QUESTIONS`
    ));
  }

  return h('div', { class: 'feedback-zone', role: 'status', 'aria-live': 'polite' },
    h('div', { class: `feedback-panel ${result.correct ? 'is-correct' : 'is-wrong'}` }, children)
  );
}

function renderPracticeQuestion(options = {}) {
  const session = state.session;
  if (!session || session.mode === 'mock' || !session.current) return;
  const meta = PRACTICE_MODE_META[session.mode];
  if (!meta) return;

  const course = getCurrentCourse();
  const courseCode = session.courseCode || (course ? course.code : 'COURSE');
  const attempt = session.current;
  const question = attempt.q;
  const feedback = session.feedback;
  const progress = practiceProgress();

  const endButton = h('button', {
    type: 'button',
    class: 'micro-button',
    'aria-label': 'End session and view results',
    onclick: endPracticeSession
  }, icon('x'), 'END SESSION');

  const head = buildScreenHead({
    index: meta.index,
    title: meta.title,
    subtitle: `${courseCode} // ${course ? course.title : 'COURSE'}`,
    glyph: meta.glyph,
    action: endButton
  });

  const questionHeader = h('div', { class: 'question-header' },
    h('div', { class: 'progress-meta' },
      h('span', { class: 'progress-label' }, `QUESTION ${pad2(progress.number)} / ${pad2(progress.total)}`),
      h('span', { class: 'progress-mode' }, `${meta.label} // ${courseCode}`)
    ),
    buildSegmentedMeter(progress.total, progress.number, `Question ${progress.number} of ${progress.total}`)
  );

  const tags = h('div', { class: 'question-tags' },
    h('span', { class: 'tag' }, icon('tag'), question.topic),
    question.check
      ? h('span', {
        class: 'tag verify-tag',
        title: 'This answer has not been confirmed by the supplied materials'
      }, icon('alert'), 'VERIFY THIS')
      : null
  );

  const answerArea = question.type === 'mcq'
    ? h('div', { class: 'options' },
      attempt.options.map((option, index) => buildPracticeOption(option, index, feedback))
    )
    : buildPracticeFill(question, feedback);

  const questionPanel = h('div', { class: 'question-panel' },
    tags,
    h('h2', { class: 'question-title' }, question.question),
    answerArea,
    question.source ? buildSourceLine(question.source) : null
  );

  const panelChildren = [
    head,
    buildStorageWarning(),
    questionHeader,
    questionPanel
  ];

  if (feedback) {
    panelChildren.push(buildFeedback(question, feedback, { requeue: true }));
    const willFinish = feedback.correct && session.queue.length === 0;
    panelChildren.push(h('div', { class: 'question-actions' },
      h('button', {
        type: 'button',
        class: 'btn cut-xs',
        dataset: { action: 'next' },
        onclick: nextPractice
      },
        willFinish ? 'VIEW RESULT' : 'NEXT QUESTION',
        icon(willFinish ? 'check' : 'arrowRight')
      )
    ));
  }

  const panel = h('section', { class: 'screen-panel' }, panelChildren);

  renderPanel(panel, {
    panelId: 'question',
    title: meta.title,
    status: meta.status,
    footer: meta.footer
  }, {
    scrollTop: Boolean(options.scrollTop),
    revealSelector: feedback ? '.feedback-panel' : null,
    focusSelector: feedback ? '[data-action="next"]' : null
  });
}

function answerPractice(value) {
  const session = state.session;
  if (!session || session.mode === 'mock' || !session.current || session.feedback) return;
  const result = makeResult(session.current, value);
  if (!result.answered) return;
  session.results.push(result);
  recordAnswer(result.q, result.correct, true, { mode: session.mode, course: session.courseCode });
  session.feedback = result;
  persistSession();
  renderPracticeQuestion();
}

function nextPractice() {
  const session = state.session;
  if (!session || session.mode === 'mock' || !session.feedback) return;

  if (!session.feedback.correct) {
    const requeueAt = Math.min(REQUEUE_GAP, session.queue.length);
    session.queue.splice(requeueAt, 0, prepareAttempt(session.feedback.q));
  }

  session.feedback = null;
  session.current = null;
  if (session.queue.length === 0) {
    finishPracticeSession(false);
    return;
  }
  session.current = session.queue.shift();
  persistSession();
  renderPracticeQuestion({ scrollTop: true });
}

function endPracticeSession() {
  const session = state.session;
  if (!session || session.mode === 'mock') return;
  const ok = window.confirm(
    session.results.length === 0
      ? 'End this session? No answers have been recorded yet.'
      : 'End this session and view your results?'
  );
  if (!ok) return;
  if (session.results.length === 0) {
    state.session = null;
    persistSession();
    renderModesScreen('SESSION ENDED // NO ANSWERS RECORDED.');
    return;
  }
  finishPracticeSession(true);
}

function buildMissedCard(entry, index) {
  const { q, miss, recovered } = entry;
  const tags = [];
  if (recovered) {
    tags.push(h('span', { class: 'tag tag--recovered' }, icon('check'), 'ANSWERED CORRECTLY LATER'));
  }
  if (q.check) {
    tags.push(h('span', {
      class: 'tag verify-tag',
      title: 'This answer has not been confirmed by the supplied materials'
    }, icon('alert'), 'VERIFY THIS'));
  }

  const children = [
    h('div', { class: 'missed-head' },
      h('span', { class: 'card-index' }, `MISSED ${pad2(index + 1)}`),
      h('span', { class: 'status-control', 'aria-hidden': 'true' }, icon('x')),
      tags.length > 0 ? h('span', { class: 'missed-tags' }, tags) : null
    ),
    h('h3', { class: 'missed-question' }, q.question),
    h('dl', { class: 'answer-review' },
      h('div', { class: 'answer-row answer-row--miss' },
        h('dt', {}, miss.answered ? 'YOUR ANSWER' : 'YOUR ANSWER // NOT ANSWERED'),
        h('dd', {},
          h('span', { class: 'answer-mark answer-mark--miss', 'aria-hidden': 'true' }, icon('x')),
          miss.answered ? (miss.selectedText || 'NO ANSWER') : 'NO ANSWER'
        )
      ),
      h('div', { class: 'answer-row answer-row--ok' },
        h('dt', {}, 'CORRECT ANSWER'),
        h('dd', {},
          h('span', { class: 'answer-mark answer-mark--ok', 'aria-hidden': 'true' }, icon('check')),
          miss.correctText || '—'
        )
      )
    ),
    h('div', { class: 'why-block' },
      h('span', { class: 'callout-label' }, 'WHY'),
      h('p', {}, miss.explanation || 'No explanation supplied.')
    )
  ];

  if (miss.answered && q.type === 'mcq' && miss.selectedWhy && miss.selectedWhy !== miss.explanation) {
    children.push(h('div', { class: 'why-block' },
      h('span', { class: 'why-secondary-label' }, 'YOUR OPTION // WHY IT WAS WRONG'),
      h('p', { class: 'why-secondary' }, miss.selectedWhy)
    ));
  }

  if (q.pattern) {
    children.push(h('div', { class: 'pattern-block' },
      h('span', { class: 'callout-label' }, 'HOW TO SOLVE'),
      h('p', {}, q.pattern)
    ));
  }

  if (q.source) {
    children.push(buildSourceLine(q.source));
  }

  return h('article', { class: 'missed-card cut-sm' }, children);
}

function renderResultScreen() {
  const summary = state.lastSummary;
  if (!summary) {
    renderCoursesScreen();
    return;
  }

  const course = state.catalog.find((item) => item.code === summary.courseCode) || null;
  const courseTitle = course ? course.title : summary.courseCode;
  const results = summary.results;
  const total = results.length;
  const correct = results.filter((result) => result.correct).length;
  const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
  const unansweredCount = summary.unansweredCount || 0;
  const modeLabels = { practice: 'PRACTICE', missed: 'MISSED ONLY', mock: 'MOCK EXAM' };
  const modeLabel = modeLabels[summary.mode] || 'PRACTICE';

  const missedByQuestion = new Map();
  for (const result of results) {
    if (!result.correct && !missedByQuestion.has(result.q.id)) {
      missedByQuestion.set(result.q.id, { q: result.q, miss: result, recovered: false });
    }
  }
  for (const result of results) {
    if (result.correct && missedByQuestion.has(result.q.id)) {
      missedByQuestion.get(result.q.id).recovered = true;
    }
  }
  const missed = Array.from(missedByQuestion.values());

  const topicMap = new Map();
  for (const result of results) {
    const key = result.q.topic;
    let topic = topicMap.get(key);
    if (!topic) {
      topic = { topic: key, attempts: 0, correct: 0, errors: 0 };
      topicMap.set(key, topic);
    }
    topic.attempts += 1;
    if (result.correct) topic.correct += 1;
    else topic.errors += 1;
  }
  const topics = Array.from(topicMap.values()).sort((a, b) =>
    (a.correct / a.attempts) - (b.correct / b.attempts)
    || b.errors - a.errors
    || b.attempts - a.attempts
    || a.topic.localeCompare(b.topic)
  );
  const shownTopics = topics.slice(0, 5);

  const head = buildScreenHead({
    index: 'RESULTS',
    title: 'RESULTS',
    subtitle: `${summary.courseCode} // ${modeLabel} // ${courseTitle}`,
    glyph: percent === 100 && total > 0 ? 'checkCircle' : 'target'
  });

  let summaryText;
  if (summary.mode === 'mock') {
    const answeredCount = total - unansweredCount;
    if (summary.timedOut) {
      summaryText = `TIME EXPIRED // ${answeredCount} ANSWERED // ${unansweredCount} NOT ANSWERED (COUNTED AS MISSED)`;
    } else {
      summaryText = `SUBMITTED // ${answeredCount} ANSWERED // ${unansweredCount} NOT ANSWERED${unansweredCount > 0 ? ' (COUNTED AS MISSED)' : ''}`;
    }
  } else {
    summaryText = `${correct} OF ${total} CORRECT // ${topics.length} TOPIC${topics.length === 1 ? '' : 'S'} PRACTISED // ${missed.length} MISSED${summary.early ? ' // ENDED EARLY' : ''}`;
  }

  const perfect = percent === 100 && total > 0;
  const resultHero = h('div', { class: 'result-hero cut-sm' },
    h('div', { class: 'result-hero-head' },
      h('p', { class: 'score-ratio', 'aria-label': `${correct} correct out of ${total}` },
        h('span', { class: 'score-current' }, String(correct)),
        h('span', { class: 'score-divider' }, '/'),
        h('span', { class: 'score-total' }, String(total))
      ),
      h('div', { class: 'score-side' },
        h('span', {
          class: `status-control${perfect ? ' is-complete' : ''}`,
          'aria-hidden': 'true'
        }, icon(perfect ? 'checkCircle' : 'target')),
        h('span', { class: 'score-percent' }, `${percent}%`)
      )
    ),
    buildSegmentedMeter(Math.max(1, total), correct, `Score ${correct} of ${total}`),
    h('p', { class: 'result-summary' }, summaryText)
  );

  const topicRows = shownTopics.map((topic) => {
    const topicPerfect = topic.correct === topic.attempts;
    return h('li', { class: 'topic-row' },
      h('span', {
        class: `status-control${topicPerfect ? ' is-complete' : ''}`,
        'aria-hidden': 'true'
      }, icon(topicPerfect ? 'check' : 'target')),
      h('span', { class: 'topic-name' }, topic.topic),
      buildSegmentedMeter(topic.attempts, topic.correct, `${topic.topic}: ${topic.correct} of ${topic.attempts} correct`),
      h('span', { class: 'topic-ratio' }, `${topic.correct}/${topic.attempts}`)
    );
  });

  const topicSection = h('div', { class: 'result-section' },
    h('div', { class: 'result-section-head' },
      h('h2', { class: 'index-heading' }, 'WEAKEST TOPICS'),
      h('span', { class: 'section-note' },
        topics.length > shownTopics.length
          ? `TOP ${shownTopics.length} OF ${topics.length}`
          : `${topics.length} TRACKED`
      )
    ),
    shownTopics.length > 0
      ? h('ul', { class: 'topic-list' }, topicRows)
      : buildNotice('NO TOPICS', 'NO TOPICS TO SHOW YET.')
  );

  const missedSection = h('div', { class: 'result-section' },
    h('div', { class: 'result-section-head' },
      h('h2', { class: 'index-heading' }, 'MISSED QUESTIONS'),
      h('span', { class: 'section-note' }, missed.length > 0 ? `${missed.length} TO REVIEW` : 'NONE')
    ),
    missed.length > 0
      ? h('div', { class: 'missed-list' }, missed.map((entry, index) => buildMissedCard(entry, index)))
      : h('div', { class: 'callout callout--success cut-xs' },
        h('span', { class: 'callout-icon', 'aria-hidden': 'true' }, icon('checkCircle')),
        h('div', {},
          h('span', { class: 'callout-label' }, 'ALL CORRECT'),
          h('p', { class: 'callout-text' }, 'NO MISSED QUESTIONS IN THIS SET.')
        )
      )
  );

  const liveCourse = getCurrentCourse();
  const liveStats = liveCourse ? getCourseStats(liveCourse) : null;
  const canRepeat = Boolean(liveCourse && liveCourse.questions.length > 0) && (
    summary.mode !== 'missed' || Boolean(liveStats && liveStats.missed > 0)
  );
  const repeatLabel = summary.mode === 'mock'
    ? 'START ANOTHER MOCK'
    : summary.mode === 'missed'
      ? 'RETRY MISSED'
      : 'PRACTISE AGAIN';

  const repeatButton = h('button', {
    type: 'button',
    class: 'btn cut-xs',
    dataset: { action: 'result-repeat' },
    disabled: !canRepeat,
    onclick: canRepeat
      ? () => {
        if (summary.mode === 'mock') startMockSession();
        else startPracticeSession(summary.mode);
      }
      : null
  }, icon(summary.mode === 'mock' ? 'clock' : 'repeat'), repeatLabel);

  const actions = h('div', { class: 'result-actions' },
    repeatButton,
    h('button', {
      type: 'button',
      class: 'btn btn--secondary cut-xs',
      onclick: () => {
        setLastSummary(null);
        renderModesScreen();
      }
    }, icon('sliders'), 'MODES'),
    h('button', {
      type: 'button',
      class: 'btn btn--ghost cut-xs',
      onclick: goToCourses
    }, icon('layers'), 'COURSES')
  );

  let footer = 'REVIEW YOUR MISSED QUESTIONS AND TRY AGAIN.';
  if (summary.timedOut) footer = 'TIME IS UP. REVIEW YOUR MISSED QUESTIONS.';
  else if (perfect) footer = 'ALL CORRECT. GREAT WORK.';
  else if (summary.early) footer = 'SESSION SAVED. COME BACK WHEN READY.';

  const timedOutNotice = summary.timedOut
    ? buildNotice(
      'TIME EXPIRED',
      'TIME RAN OUT // UNANSWERED QUESTIONS COUNTED AS MISSED.',
      'callout--warning'
    )
    : null;

  const panel = h('section', { class: 'screen-panel' },
    head,
    buildStorageWarning(),
    timedOutNotice,
    resultHero,
    topicSection,
    missedSection,
    actions
  );

  renderPanel(panel, {
    panelId: 'debrief',
    title: 'RESULTS',
    status: summary.timedOut ? 'TIME EXPIRED' : 'RESULTS READY',
    footer
  }, { scrollTop: true });
}

function clearMockTimer() {
  if (mockTimerId !== null) {
    window.clearInterval(mockTimerId);
    mockTimerId = null;
  }
}

function formatClock(totalSeconds) {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  return `${pad2(Math.floor(seconds / 60))}:${pad2(seconds % 60)}`;
}

function mockSecondsLeft(deadline) {
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

function buildMockTimerChip(deadline) {
  const seconds = mockSecondsLeft(deadline);
  return h('span', {
    class: `timer-chip${seconds <= URGENT_TIMER_SECONDS ? ' is-urgent' : ''}`,
    id: 'mock-timer',
    role: 'timer',
    'aria-label': `Time remaining ${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds`
  },
    icon('clock'),
    h('span', { id: 'mock-timer-text' }, formatClock(seconds))
  );
}

function updateMockTimerUI(remainingMs) {
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const text = formatClock(seconds);
  const timer = document.getElementById('mock-timer');
  const timerText = document.getElementById('mock-timer-text');
  if (timerText) timerText.textContent = text;
  if (timer) {
    timer.classList.toggle('is-urgent', seconds <= URGENT_TIMER_SECONDS);
    timer.setAttribute('aria-label', `Time remaining ${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds`);
  }
  const statusEl = document.getElementById('top-status');
  if (statusEl) statusEl.textContent = `MOCK ${text}`;
}

function tickMock() {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock || session.mock.finished) return;
  const remainingMs = session.mock.deadline - Date.now();
  if (remainingMs <= 0) {
    finishMock({ timedOut: true });
    return;
  }
  updateMockTimerUI(remainingMs);
}

function startMockSession() {
  const course = getCurrentCourse();
  if (!course || course.questions.length === 0) {
    renderModesScreen('NO QUESTIONS AVAILABLE YET.');
    return;
  }
  clearMockTimer();
  const count = Math.min(MOCK_QUESTION_COUNT, course.questions.length);
  const attempts = shuffle(course.questions).slice(0, count).map(prepareAttempt);
  setLastSummary(null);
  state.session = {
    mode: 'mock',
    courseCode: course.code,
    queue: [],
    current: null,
    feedback: null,
    results: [],
    mock: {
      attempts,
      answers: new Array(attempts.length).fill(null),
      index: 0,
      deadline: Date.now() + MOCK_TIMER_MINUTES * 60 * 1000,
      finished: false,
      confirmSubmit: false
    }
  };
  mockTimerId = window.setInterval(tickMock, 250);
  renderMockQuestion({ scrollTop: true, centerCurrentChip: true });
}

function buildMockFill(index, selected, disabled) {
  const input = h('input', {
    id: 'fill-answer',
    class: 'text-input',
    type: 'text',
    inputmode: 'text',
    placeholder: 'ENTER YOUR ANSWER',
    autocomplete: 'off',
    autocapitalize: 'off',
    value: typeof selected === 'string' ? selected : '',
    disabled: Boolean(disabled),
    'aria-describedby': 'mock-fill-hint'
  });

  input.addEventListener('input', () => {
    const session = state.session;
    if (!session || session.mode !== 'mock' || !session.mock || session.mock.confirmSubmit) return;
    const value = input.value;
    session.mock.answers[index] = value.trim() === '' ? null : value;
    persistSession();
    refreshMockStatusUI();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    const session = state.session;
    if (!session || session.mode !== 'mock' || !session.mock || session.mock.confirmSubmit) return;
    if (session.mock.index < session.mock.attempts.length - 1) navigateMock(1);
    else requestMockSubmit();
  });

  return h('div', { class: 'fill-form' },
    h('label', { class: 'field-label', for: 'fill-answer' }, 'TYPE YOUR ANSWER'),
    h('div', { class: 'fill-row' }, input),
    h('p', { class: 'field-hint', id: 'mock-fill-hint' },
      'CAPITALISATION AND EXTRA SPACES ARE IGNORED // GRADED AT THE END'
    )
  );
}

function renderMockQuestion(options = {}) {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock) return;
  const mock = session.mock;
  const attempt = mock.attempts[mock.index];
  if (!attempt) return;
  const course = getCurrentCourse();
  const courseCode = session.courseCode || (course ? course.code : 'COURSE');
  const question = attempt.q;
  const total = mock.attempts.length;
  const index = mock.index;
  const selected = mock.answers[index];
  const answeredCount = mock.answers.filter(hasMockAnswer).length;
  const confirmOpen = mock.confirmSubmit;
  const seconds = mockSecondsLeft(mock.deadline);

  const head = buildScreenHead({
    index: 'MOCK',
    title: 'MOCK EXAM',
    subtitle: `${courseCode} // ${course ? course.title : 'COURSE'} // NO FEEDBACK UNTIL THE END`,
    glyph: 'clock',
    action: h('button', {
      type: 'button',
      class: 'micro-button',
      'aria-label': 'Leave this mock exam and discard answers',
      onclick: abandonMock
    }, icon('x'), 'EXIT')
  });

  const questionHeader = h('div', { class: 'question-header' },
    h('div', { class: 'progress-meta' },
      h('span', { class: 'progress-label' }, `QUESTION ${pad2(index + 1)} / ${pad2(total)}`),
      h('span', { class: 'progress-mode', id: 'mock-answered-label' },
        `ANSWERED ${pad2(answeredCount)} / ${pad2(total)}`
      ),
      buildMockTimerChip(mock.deadline)
    ),
    buildSegmentedMeter(total, index + 1, `Question ${index + 1} of ${total}`)
  );

  const palette = h('div', { class: 'mock-palette-wrap' },
    h('span', { class: 'field-label', id: 'mock-palette-label' }, 'JUMP TO QUESTION'),
    h('div', {
      class: 'mock-palette',
      role: 'group',
      'aria-labelledby': 'mock-palette-label'
    }, mock.attempts.map((item, i) => {
      const isAnswered = hasMockAnswer(mock.answers[i]);
      const isCurrent = i === index;
      const classes = ['mock-chip'];
      if (isAnswered) classes.push('is-answered');
      if (isCurrent) classes.push('is-current');
      return h('button', {
        type: 'button',
        class: classes.join(' '),
        dataset: { index: i },
        'aria-label': `Question ${i + 1}, ${isAnswered ? 'answered' : 'unanswered'}`,
        'aria-current': isCurrent ? 'step' : null,
        onclick: () => jumpMock(i)
      }, pad2(i + 1));
    }))
  );

  const tags = h('div', { class: 'question-tags' },
    h('span', { class: 'tag' }, icon('tag'), question.topic),
    question.check
      ? h('span', {
        class: 'tag verify-tag',
        title: 'This answer has not been confirmed by the supplied materials'
      }, icon('alert'), 'VERIFY THIS')
      : null
  );

  let answerArea;
  if (question.type === 'mcq') {
    answerArea = h('div', { class: 'options' },
      attempt.options.map((option, i) => {
        const isSelected = selected === i;
        return h('button', {
          type: 'button',
          class: `option${isSelected ? ' is-selected' : ''}`,
          disabled: confirmOpen,
          'aria-pressed': isSelected ? 'true' : 'false',
          dataset: { optionIndex: i },
          'aria-label': `Option ${String.fromCharCode(97 + i)}: ${option.text}`,
          onclick: confirmOpen ? null : () => selectMockOption(i)
        },
          h('span', { class: 'option-key' }, String.fromCharCode(97 + i)),
          h('span', { class: 'option-text' }, option.text),
          h('span', { class: 'option-indicator', 'aria-hidden': 'true' }, icon(isSelected ? 'radioOn' : 'radio'))
        );
      })
    );
  } else {
    answerArea = buildMockFill(index, selected, confirmOpen);
  }

  const questionPanel = h('div', { class: 'question-panel' },
    tags,
    h('h2', { class: 'question-title' }, question.question),
    answerArea
  );

  const children = [
    head,
    buildStorageWarning(),
    questionHeader,
    palette,
    questionPanel
  ];

  if (confirmOpen) {
    const unanswered = total - answeredCount;
    children.push(h('div', { class: 'callout callout--warning cut-xs' },
      h('span', { class: 'callout-icon', 'aria-hidden': 'true' }, icon('alert')),
      h('div', {},
        h('span', { class: 'callout-label' }, 'SUBMIT MOCK EXAM?'),
        h('p', { class: 'callout-text' },
          unanswered > 0
            ? `${unanswered} UNANSWERED QUESTION${unanswered === 1 ? '' : 'S'} WILL COUNT AS MISSED // YOU CAN STILL GO BACK.`
            : 'ALL QUESTIONS ANSWERED // SUBMITTING LOCKS YOUR ANSWERS AND SHOWS YOUR RESULTS.'
        )
      )
    ));
    children.push(h('div', { class: 'mock-actions' },
      h('button', {
        type: 'button',
        class: 'btn btn--secondary cut-xs',
        dataset: { action: 'mock-cancel' },
        onclick: cancelMockSubmit
      }, icon('arrowLeft'), 'KEEP REVIEWING'),
      h('button', {
        type: 'button',
        class: 'btn cut-xs',
        dataset: { action: 'mock-submit' },
        onclick: () => finishMock({ timedOut: false })
      }, icon('check'), 'SUBMIT MOCK')
    ));
  } else {
    const isLast = index === total - 1;
    children.push(h('div', { class: 'mock-actions' },
      h('button', {
        type: 'button',
        class: 'btn btn--ghost cut-xs',
        disabled: index === 0,
        onclick: () => navigateMock(-1)
      }, icon('arrowLeft'), 'PREVIOUS'),
      h('button', {
        type: 'button',
        class: 'btn cut-xs',
        dataset: { action: 'mock-next' },
        onclick: () => {
          if (isLast) requestMockSubmit();
          else navigateMock(1);
        }
      }, isLast ? 'FINISH MOCK' : 'NEXT', icon(isLast ? 'check' : 'arrowRight'))
    ));
  }

  const panel = h('section', { class: 'screen-panel' }, children);
  renderPanel(panel, {
    panelId: 'mock',
    title: 'MOCK EXAM',
    status: `MOCK ${formatClock(seconds)}`,
    footer: 'TIME IS RUNNING. GOOD LUCK.'
  }, {
    scrollTop: Boolean(options.scrollTop),
    revealSelector: confirmOpen ? '.mock-actions' : null,
    focusSelector: confirmOpen ? '[data-action="mock-cancel"]' : null
  });

  if (options.centerCurrentChip && !confirmOpen) {
    const chip = document.querySelector('.mock-chip.is-current');
    if (chip && typeof chip.scrollIntoView === 'function') {
      chip.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
  }
}

function refreshMockStatusUI() {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock) return;
  const mock = session.mock;
  const chips = document.querySelectorAll('.mock-chip');
  for (const chip of chips) {
    const i = Number(chip.dataset.index);
    const answered = hasMockAnswer(mock.answers[i]);
    const current = i === mock.index;
    chip.classList.toggle('is-answered', answered);
    chip.classList.toggle('is-current', current);
    if (current) chip.setAttribute('aria-current', 'step');
    else chip.removeAttribute('aria-current');
    chip.setAttribute('aria-label', `Question ${i + 1}, ${answered ? 'answered' : 'unanswered'}`);
  }
  const label = document.getElementById('mock-answered-label');
  if (label) {
    const answeredCount = mock.answers.filter(hasMockAnswer).length;
    label.textContent = `ANSWERED ${pad2(answeredCount)} / ${pad2(mock.attempts.length)}`;
  }
}

function selectMockOption(optionIndex) {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock || session.mock.confirmSubmit) return;
  const mock = session.mock;
  const attempt = mock.attempts[mock.index];
  if (!attempt || attempt.q.type !== 'mcq') return;
  if (optionIndex < 0 || optionIndex >= attempt.options.length) return;
  mock.answers[mock.index] = optionIndex;
  persistSession();

  const screen = document.getElementById('screen');
  if (!screen) return;
  screen.querySelectorAll('.options .option').forEach((button, i) => {
    const selected = i === optionIndex;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', selected ? 'true' : 'false');
    const indicator = button.querySelector('.option-indicator');
    if (indicator) indicator.replaceChildren(icon(selected ? 'radioOn' : 'radio'));
  });
  refreshMockStatusUI();
  const nextButton = screen.querySelector('[data-action="mock-next"]');
  if (nextButton && typeof nextButton.focus === 'function') nextButton.focus({ preventScroll: true });
}

function navigateMock(delta) {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock || session.mock.confirmSubmit) return;
  const next = session.mock.index + delta;
  if (next < 0 || next >= session.mock.attempts.length) return;
  session.mock.index = next;
  persistSession();
  renderMockQuestion({ scrollTop: true, centerCurrentChip: true });
}

function jumpMock(index) {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock) return;
  if (index < 0 || index >= session.mock.attempts.length) return;
  session.mock.confirmSubmit = false;
  session.mock.index = index;
  persistSession();
  renderMockQuestion({ scrollTop: true, centerCurrentChip: true });
}

function requestMockSubmit() {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock || session.mock.finished) return;
  session.mock.confirmSubmit = true;
  renderMockQuestion({ scrollTop: false });
}

function cancelMockSubmit() {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock || !session.mock.confirmSubmit) return;
  session.mock.confirmSubmit = false;
  renderMockQuestion({ scrollTop: false });
  const nextButton = document.querySelector('[data-action="mock-next"]');
  if (nextButton && typeof nextButton.focus === 'function') nextButton.focus({ preventScroll: true });
}

function finishMock(options = {}) {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock || session.mock.finished) return;
  const mock = session.mock;
  mock.finished = true;
  clearMockTimer();

  const results = mock.attempts.map((attempt, index) => makeResult(attempt, mock.answers[index]));
  for (const result of results) {
    if (result.answered) recordAnswer(result.q, result.correct, false, { mode: 'mock', course: session.courseCode });
  }
  saveProgress();

  const unansweredCount = results.filter((result) => !result.answered).length;
  state.session = null;
  persistSession();
  setLastSummary({
    courseCode: session.courseCode,
    mode: 'mock',
    results,
    early: false,
    timedOut: Boolean(options.timedOut),
    unansweredCount
  });
  renderResultScreen();
}

function abandonMock() {
  const session = state.session;
  if (!session || session.mode !== 'mock' || !session.mock) return;
  if (!window.confirm('Leave this mock exam? Your answers will not be saved.')) return;
  session.mock.finished = true;
  clearMockTimer();
  state.session = null;
  persistSession();
  renderModesScreen('MOCK EXAM LEFT // NO ANSWERS OR PROGRESS SAVED.');
}

function isTypingTarget(target) {
  if (!target || !target.tagName) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable === true;
}

function isButtonLike(target) {
  return Boolean(target && typeof target.closest === 'function' && target.closest('button, a, [role="button"]'));
}

function handleKeydown(event) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  const session = state.session;
  if (!session) return;

  const target = event.target;
  const typing = isTypingTarget(target);
  const buttonLike = isButtonLike(target);

  if (session.mode === 'mock') {
    const mock = session.mock;
    if (!mock) return;

    if (event.key === 'Escape' && mock.confirmSubmit && !typing) {
      event.preventDefault();
      cancelMockSubmit();
      return;
    }
    if (mock.confirmSubmit || typing) return;

    if (/^[1-4]$/.test(event.key)) {
      const attempt = mock.attempts[mock.index];
      if (attempt && attempt.q.type === 'mcq' && Number(event.key) <= attempt.options.length) {
        event.preventDefault();
        selectMockOption(Number(event.key) - 1);
      }
      return;
    }

    if (event.key === 'Enter') {
      if (buttonLike) return;
      event.preventDefault();
      if (mock.index < mock.attempts.length - 1) navigateMock(1);
      else requestMockSubmit();
    }
    return;
  }

  if (session.mode !== 'practice' && session.mode !== 'missed') return;
  if (typing) return;

  if (session.feedback) {
    if (event.key === 'Enter') {
      if (buttonLike) return;
      event.preventDefault();
      nextPractice();
    }
    return;
  }

  if (session.current && session.current.q.type === 'mcq' && /^[1-4]$/.test(event.key)) {
    const index = Number(event.key) - 1;
    if (index < session.current.options.length) {
      event.preventDefault();
      answerPractice(index);
    }
    return;
  }

  if (event.key === 'Enter') {
    if (buttonLike) return;
    if (session.current && session.current.q.type === 'fill') {
      const input = document.getElementById('fill-answer');
      if (input && !input.disabled) {
        event.preventDefault();
        input.focus();
      }
    }
  }
}

function init() {
  installExitGuard();
  document.addEventListener('keydown', handleKeydown);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      tickMock();
      flushOutbox();
    } else {
      flushOutbox(true);
    }
  });
  window.addEventListener('online', () => { flushOutbox(); });
  window.addEventListener('pagehide', () => { flushOutbox(true); });
  window.addEventListener('popstate', handlePopState);
  window.addEventListener('beforeunload', (event) => {
    if (allowExit) return undefined;
    event.preventDefault();
    event.returnValue = '';
    return '';
  });
  runCatalogLoad();
}

init();

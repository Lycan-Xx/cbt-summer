CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  name_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS devices (
  device_id TEXT PRIMARY KEY,
  student_id INTEGER NOT NULL,
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL,
  device_id TEXT NOT NULL,
  event_id TEXT NOT NULL UNIQUE,
  question_id TEXT NOT NULL,
  course TEXT NOT NULL,
  correct INTEGER,
  mode TEXT,
  answered_at INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_answers_student ON answers (student_id);
CREATE INDEX IF NOT EXISTS idx_answers_course ON answers (course, question_id);
CREATE INDEX IF NOT EXISTS idx_answers_answered_at ON answers (answered_at);

CREATE TABLE IF NOT EXISTS progress (
  student_id INTEGER NOT NULL,
  question_id TEXT NOT NULL,
  course TEXT NOT NULL,
  box INTEGER NOT NULL DEFAULT 0,
  due_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (student_id, question_id)
);

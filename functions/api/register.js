const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function cleanName(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ').slice(0, 60);
}

function nameKeyOf(name) {
  return name.toLowerCase();
}

async function loadProgress(db, studentId) {
  const { results } = await db
    .prepare('SELECT question_id, box, due_at, updated_at FROM progress WHERE student_id = ?')
    .bind(studentId)
    .all();
  const progress = {};
  for (const row of results || []) {
    progress[row.question_id] = {
      box: row.box,
      due: row.due_at,
      updatedAt: row.updated_at
    };
  }
  return progress;
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ ok: false, error: 'database-not-bound' }, 500);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid-json' }, 400);
  }

  const name = cleanName(body.name);
  const deviceId = typeof body.deviceId === 'string' ? body.deviceId.trim() : '';
  if (!name) return json({ ok: false, error: 'name-required' }, 400);
  if (!deviceId || deviceId.length > 100) return json({ ok: false, error: 'device-required' }, 400);

  const nameKey = nameKeyOf(name);
  await env.DB
    .prepare('INSERT OR IGNORE INTO students (name, name_key) VALUES (?, ?)')
    .bind(name, nameKey)
    .run();
  const student = await env.DB
    .prepare('SELECT id, name FROM students WHERE name_key = ?')
    .bind(nameKey)
    .first();
  if (!student) return json({ ok: false, error: 'student-error' }, 500);

  const userAgent = (request.headers.get('User-Agent') || '').slice(0, 300);
  await env.DB
    .prepare(
      `INSERT INTO devices (device_id, student_id, user_agent) VALUES (?, ?, ?)
       ON CONFLICT(device_id) DO UPDATE SET
         student_id = excluded.student_id,
         user_agent = excluded.user_agent,
         last_seen_at = CURRENT_TIMESTAMP`
    )
    .bind(deviceId, student.id, userAgent)
    .run();

  const progress = await loadProgress(env.DB, student.id);
  return json({ ok: true, studentId: student.id, name: student.name, progress });
}

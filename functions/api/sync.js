const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const MAX_EVENTS = 200;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function cleanString(value, max = 120) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

function parseEvent(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const eventId = cleanString(raw.eventId, 100);
  const questionId = cleanString(raw.questionId, 120);
  const course = cleanString(raw.course, 40) || 'UNKNOWN';
  const mode = raw.mode === null || raw.mode === undefined ? null : cleanString(String(raw.mode), 20);
  const box = Number(raw.box);
  const due = Number(raw.due);
  const updatedAt = Number(raw.updatedAt);
  const answeredAt = Number.isFinite(Number(raw.answeredAt)) ? Number(raw.answeredAt) : updatedAt;
  if (!eventId || !questionId) return null;
  if (!Number.isFinite(box) || !Number.isFinite(due) || !Number.isFinite(updatedAt)) return null;
  const correct = raw.correct === null || raw.correct === undefined ? null : (raw.correct ? 1 : 0);
  return {
    eventId,
    questionId,
    course,
    correct,
    mode,
    box: Math.min(3, Math.max(0, Math.trunc(box))),
    due,
    updatedAt,
    answeredAt
  };
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ ok: false, error: 'database-not-bound' }, 500);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'invalid-json' }, 400);
  }

  const deviceId = typeof body.deviceId === 'string' ? body.deviceId.trim() : '';
  if (!deviceId) return json({ ok: false, error: 'device-required' }, 400);

  const events = Array.isArray(body.events) ? body.events : [];
  if (events.length === 0) return json({ ok: true, accepted: 0 });
  if (events.length > MAX_EVENTS) return json({ ok: false, error: 'too-many-events' }, 400);

  const device = await env.DB
    .prepare('SELECT student_id FROM devices WHERE device_id = ?')
    .bind(deviceId)
    .first();
  if (!device) return json({ ok: false, error: 'unknown-device' }, 404);

  const studentId = device.student_id;
  const statements = [
    env.DB.prepare('UPDATE devices SET last_seen_at = CURRENT_TIMESTAMP WHERE device_id = ?').bind(deviceId)
  ];
  let accepted = 0;

  for (const raw of events) {
    const event = parseEvent(raw);
    if (!event) continue;
    accepted += 1;
    statements.push(
      env.DB.prepare(
        `INSERT OR IGNORE INTO answers
          (student_id, device_id, event_id, question_id, course, correct, mode, answered_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        studentId,
        deviceId,
        event.eventId,
        event.questionId,
        event.course,
        event.correct,
        event.mode,
        event.answeredAt
      ),
      env.DB.prepare(
        `INSERT INTO progress (student_id, question_id, course, box, due_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(student_id, question_id) DO UPDATE SET
           course = excluded.course,
           box = excluded.box,
           due_at = excluded.due_at,
           updated_at = excluded.updated_at
         WHERE excluded.updated_at > progress.updated_at`
      ).bind(studentId, event.questionId, event.course, event.box, event.due, event.updatedAt)
    );
  }

  if (statements.length > 1) {
    await env.DB.batch(statements);
  } else {
    await statements[0].run();
  }

  return json({ ok: true, accepted });
}

const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ ok: false, error: 'database-not-bound' }, 500);

  const url = new URL(request.url);
  const deviceId = (url.searchParams.get('deviceId') || '').trim();
  if (!deviceId) return json({ ok: false, error: 'device-required' }, 400);

  const device = await env.DB
    .prepare(
      `SELECT s.id AS student_id, s.name AS name
       FROM devices d JOIN students s ON s.id = d.student_id
       WHERE d.device_id = ?`
    )
    .bind(deviceId)
    .first();
  if (!device) return json({ ok: false, error: 'unknown-device' }, 404);

  const { results } = await env.DB
    .prepare('SELECT question_id, box, due_at, updated_at FROM progress WHERE student_id = ?')
    .bind(device.student_id)
    .all();

  const progress = {};
  for (const row of results || []) {
    progress[row.question_id] = {
      box: row.box,
      due: row.due_at,
      updatedAt: row.updated_at
    };
  }

  await env.DB
    .prepare('UPDATE devices SET last_seen_at = CURRENT_TIMESTAMP WHERE device_id = ?')
    .bind(deviceId)
    .run();

  return json({ ok: true, studentId: device.student_id, name: device.name, progress });
}

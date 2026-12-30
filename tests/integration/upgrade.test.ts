import { readFileSync, readdirSync } from 'node:fs';
import { createClient } from '@libsql/client';
import { expect, it } from 'vitest';

it('从原有四次迁移升级时保留计划、完成时间和重复通知，合并同设备订阅', async () => {
  const db = createClient({ url: 'file::memory:' });
  const migrations = readdirSync('prisma/migrations').filter(name => /^\d/.test(name)).sort();
  const migrate = (name: string) => db.executeMultiple(readFileSync(`prisma/migrations/${name}/migration.sql`, 'utf8'));
  try {
    for (const name of migrations.slice(0, 4)) await migrate(name);
    await db.executeMultiple(`
      INSERT INTO User (id, name) VALUES ('u','me');
      INSERT INTO Plan (id, userId, title, updatedAt) VALUES ('p','u','计划',CURRENT_TIMESTAMP);
      INSERT INTO Task (id, userId, planId, title, status, updatedAt)
        VALUES ('t','u','p','已完成','done','2026-11-01T10:00:00.000Z'),('t2','u','p','待办','todo',CURRENT_TIMESTAMP);
      INSERT INTO Notification (id, userId, type, payload)
        VALUES ('1','u','task_due','{"key":"a"}'),('2','u','task_due','{"key":"a"}'),('3','u','task_due','legacy');
      INSERT INTO PushSubscription (id, userId, endpoint, keys)
        VALUES ('1','u','device','old'),('2','u','device','new');
    `);
    await migrate('20261230000100_track_completions_and_reminder_keys');
    const { rows } = await db.execute('SELECT * FROM TaskCompletion');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ taskId: 't', completedAt: '2026-11-01T10:00:00.000Z' });
    expect((await db.execute('SELECT title FROM Plan')).rows[0].title).toBe('计划');
    expect((await db.execute('SELECT dedupKey FROM Notification ORDER BY id')).rows.map(r => r.dedupKey))
      .toEqual([null, 'a', null]);
    expect((await db.execute('SELECT keys FROM PushSubscription')).rows.map(r => r.keys)).toEqual(['new']);
    expect((await db.execute('PRAGMA foreign_key_check')).rows).toHaveLength(0);
  } finally {
    db.close();
  }
});

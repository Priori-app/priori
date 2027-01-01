import { readFile, readdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

// PGlite is a separate, optional test tool. Its path must be supplied explicitly.
const modulePath = process.argv[2]
if (!modulePath)
  throw Error(
    'Informe o caminho absoluto para dist/index.js de uma instalação local do PGlite.',
  )
const { PGlite } = await import(pathToFileURL(modulePath).href)
const db = await PGlite.create()
try {
  // Emulate only the role/UUID interface supplied by Supabase to PostgreSQL.
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid
    $$;
    grant usage on schema auth to anon, authenticated;
  `)
  const migrations = new URL('../supabase/migrations/', import.meta.url)
  for (const file of (await readdir(migrations))
    .filter((name) => name.endsWith('.sql'))
    .sort()) {
    await db.exec(await readFile(new URL(file, migrations), 'utf8'))
  }
  const outputs = await db.exec(
    await readFile(
      new URL('../supabase/tests/database/ownership.sql', import.meta.url),
      'utf8',
    ),
  )
  const lines = outputs
    .flatMap((result) => result.rows.map((row) => row.tap))
    .filter(Boolean)
  assert.deepEqual(lines, ['1..1', 'ok 1 - cloud ownership and permissions'])
  console.log(lines.join('\n'))
  console.log(
    (await db.query('select version()')).rows[0].version.split(' on ')[0],
  )
} finally {
  await db.close()
}

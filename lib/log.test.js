import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { entries, log, saves } from './db.js'

test('what is done on the settings pages and the administration are two logs', t => {
	const dir = mkdtempSync(join(tmpdir(), 'tuneboard-'))
	t.after(() => rmSync(dir, { recursive: true, force: true }))
	process.env.TUNEBOARD_DB = join(dir, 't.db')
	globalThis.tuneboardDb = undefined
	for (const action of ['sign in', 'change', 'add source', 'reset', 'delete user']) log({ who: 'ann', source: 'shop', action })
	assert.deepEqual(entries().map(e => e.action), ['reset', 'change'])
	assert.deepEqual(entries({ admin: true }).map(e => e.action), ['delete user', 'add source', 'sign in'])
	assert.equal(entries({ source: 'blog' }).length, 0)
})

test('the changes of one Save of one person are together', () => {
	const line = (id, who, save) => ({ id, who, source: 'shop', save })
	const got = saves([line(5, 'ann', 'b'), line(4, 'bob', 'a'), line(3, 'ann', 'a'), line(2, 'ann', ''), line(1, 'ann', 'a')])
	assert.deepEqual(got.map(lines => lines.map(e => e.id)), [[5], [4], [1, 3], [2]])
})

test('an older database gets the column of the save', async t => {
	const dir = mkdtempSync(join(tmpdir(), 'tuneboard-'))
	t.after(() => rmSync(dir, { recursive: true, force: true }))
	process.env.TUNEBOARD_DB = join(dir, 'old.db')
	const { DatabaseSync } = await import('node:sqlite')
	const old = new DatabaseSync(process.env.TUNEBOARD_DB)
	old.exec("CREATE TABLE audit (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, who TEXT NOT NULL, source TEXT NOT NULL DEFAULT '', action TEXT NOT NULL, key TEXT NOT NULL DEFAULT '', old_value TEXT NOT NULL DEFAULT '', new_value TEXT NOT NULL DEFAULT '', status INTEGER NOT NULL DEFAULT 0, error TEXT NOT NULL DEFAULT '')")
	old.close()
	globalThis.tuneboardDb = undefined
	log({ who: 'ann', action: 'change', save: 's1' })
	assert.equal(entries()[0].save, 's1')
})

test('a database that is already open when the code changes gets the column too', async t => {
	const dir = mkdtempSync(join(tmpdir(), 'tuneboard-'))
	t.after(() => rmSync(dir, { recursive: true, force: true }))
	const { DatabaseSync } = await import('node:sqlite')
	const open = new DatabaseSync(join(dir, 'open.db'))
	open.exec("CREATE TABLE audit (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, who TEXT NOT NULL, source TEXT NOT NULL DEFAULT '', action TEXT NOT NULL, key TEXT NOT NULL DEFAULT '', old_value TEXT NOT NULL DEFAULT '', new_value TEXT NOT NULL DEFAULT '', status INTEGER NOT NULL DEFAULT 0, error TEXT NOT NULL DEFAULT '')")
	globalThis.tuneboardDb = open
	log({ who: 'ann', action: 'change', save: 's2' })
	assert.equal(entries()[0].save, 's2')
})

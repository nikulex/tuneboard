// What tuneboard keeps: the users, the connected sources and who changed what.
import { mkdirSync, chmodSync, closeSync, openSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileSources } from './sources-file.js'

const schema = `
CREATE TABLE IF NOT EXISTS users (
	id         INTEGER PRIMARY KEY AUTOINCREMENT,
	name       TEXT    NOT NULL UNIQUE,
	password   TEXT    NOT NULL,
	created_at INTEGER NOT NULL,
	created_by TEXT    NOT NULL
);
CREATE TABLE IF NOT EXISTS sources (
	id         INTEGER PRIMARY KEY AUTOINCREMENT,
	name       TEXT    NOT NULL UNIQUE,
	kind       TEXT    NOT NULL,
	address    TEXT    NOT NULL,
	created_at INTEGER NOT NULL,
	created_by TEXT    NOT NULL
);
CREATE TABLE IF NOT EXISTS audit (
	id        INTEGER PRIMARY KEY AUTOINCREMENT,
	at        INTEGER NOT NULL,
	who       TEXT    NOT NULL,
	source    TEXT    NOT NULL DEFAULT '',
	action    TEXT    NOT NULL,
	key       TEXT    NOT NULL DEFAULT '',
	old_value TEXT    NOT NULL DEFAULT '',
	new_value TEXT    NOT NULL DEFAULT '',
	status    INTEGER NOT NULL DEFAULT 0,
	error     TEXT    NOT NULL DEFAULT '',
	save      TEXT    NOT NULL DEFAULT ''
);`

// what a database made by an earlier tuneboard lacks
function migrate(d) {
	if (!d.prepare("SELECT 1 FROM pragma_table_info('audit') WHERE name = 'save'").get()) d.exec("ALTER TABLE audit ADD COLUMN save TEXT NOT NULL DEFAULT ''")
}

let migrated // the connection this code has brought up to date

// kept on globalThis: the dev server loads modules again, the database stays open
export function db() {
	if (!globalThis.tuneboardDb) {
		const path = process.env.TUNEBOARD_DB || 'data/tuneboard.db'
		mkdirSync(dirname(path), { recursive: true })
		closeSync(openSync(/*turbopackIgnore: true*/ path, 'a', 0o600))
		chmodSync(path, 0o600)
		const d = new DatabaseSync(path)
		d.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;')
		d.exec(schema)
		globalThis.tuneboardDb = d
	}
	// not only when it is opened: code loaded again by the dev server may want more of a database that is open
	if (migrated !== globalThis.tuneboardDb) migrate(migrated = globalThis.tuneboardDb)
	return globalThis.tuneboardDb
}

const now = () => Math.floor(Date.now() / 1000)

export const userByName = name => db().prepare('SELECT * FROM users WHERE name = ?').get(name)
export const userById = id => db().prepare('SELECT * FROM users WHERE id = ?').get(id)
export const users = () => db().prepare('SELECT id, name, created_at, created_by FROM users ORDER BY name').all()
export const addUser = (name, passwordHash, by) =>
	db().prepare('INSERT INTO users (name, password, created_at, created_by) VALUES (?, ?, ?, ?) ON CONFLICT (name) DO NOTHING')
		.run(name, passwordHash, now(), by).changes > 0
// no passwordHash: the password stays. false: the name is taken
export function updateUser(id, name, passwordHash) {
	return db().prepare('UPDATE OR IGNORE users SET name = ?, password = coalesce(?, password) WHERE id = ?')
		.run(name, passwordHash ?? null, id).changes > 0
}
export const deleteUser = id => db().prepare('DELETE FROM users WHERE id = ? RETURNING name').get(id)?.name

export const sources = () => fileSources() ?? db().prepare('SELECT * FROM sources ORDER BY name').all()
export const sourceByName = name => {
	const given = fileSources()
	return given ? given.find(s => s.name === name) : db().prepare('SELECT * FROM sources WHERE name = ?').get(name)
}
export const addSource = ({ name, kind, address, by }) =>
	db().prepare('INSERT INTO sources (name, kind, address, created_at, created_by) VALUES (?, ?, ?, ?, ?) ON CONFLICT (name) DO NOTHING')
		.run(name, kind, address, now(), by).changes > 0
export const deleteSource = name => db().prepare('DELETE FROM sources WHERE name = ?').run(name).changes > 0

export const log = ({ who, source = '', action, key = '', oldValue = '', newValue = '', status = 200, error = '', save = '' }) =>
	db().prepare('INSERT INTO audit (at, who, source, action, key, old_value, new_value, status, error, save) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
		.run(now(), who, source, action, key, oldValue, newValue, status, error, save).lastInsertRowid
export const logOutcome = (id, status, newValue, error) =>
	db().prepare('UPDATE audit SET status = ?, new_value = ?, error = ? WHERE id = ?').run(status, newValue, error, id)
// two logs in one table: of what is done on the settings pages, and of everything else (sign-ins, users, sources)
const ON_PAGES = "action IN ('change', 'reset')"

// the newest first; admin: the second log instead of the first; source, who: only theirs; key: of this setting, or of the ones under it (a feature); before: older than this line
export function entries({ admin = false, source, key, who, before, limit = 100 } = {}) {
	const where = [admin ? `NOT ${ON_PAGES}` : ON_PAGES], args = []
	if (source) { where.push('source = ?'); args.push(source) }
	if (who) { where.push('who = ?'); args.push(who) }
	if (key) { where.push('(key = ? OR substr(key, 1, ?) = ?)'); args.push(key, key.length + 1, `${key}.`) }
	if (before) { where.push('id < ?'); args.push(before) }
	return db().prepare(`SELECT * FROM audit WHERE ${where.join(' AND ')} ORDER BY id DESC LIMIT ?`).all(...args, limit)
}

// the lines of a log with those of one Save of one person together, the first one made first; a line without a save
// stands alone
export function saves(list) {
	const groups = new Map()
	for (const e of list) {
		const id = e.save ? `${e.who}\0${e.source}\0${e.save}` : e.id
		if (!groups.has(id)) groups.set(id, [])
		groups.get(id).unshift(e)
	}
	return [...groups.values()]
}

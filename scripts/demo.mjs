// Everything to try tuneboard by hand: apps run from ../gotunables (two without a page of their own, one with its
// page in it), a database with them connected, and the site.
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, rmSync } from 'node:fs'

// the token, the administrator and the secret of .env are taken, with these where it has none
if (existsSync('.env')) process.loadEnvFile('.env')
process.env.TUNEBOARD_TOKEN ||= 'demo-token'
process.env.TUNEBOARD_ADMIN_USER ||= 'admin'
process.env.TUNEBOARD_ADMIN_PASSWORD ||= 'admin'
process.env.NEXTAUTH_SECRET ||= randomBytes(32).toString('base64')
// these are the demo's own whatever .env says: its database is deleted on every run
Object.assign(process.env, {
	TUNEBOARD_DB: '.demo/tuneboard.db',
	NEXTAUTH_URL: 'http://127.0.0.1:6767',
	NEXT_DIST_DIR: '.next-demo',
	TUNEBOARD_UI: '../gotunables/ui/index.html', // the page as it is being worked on
})

rmSync('.demo', { recursive: true, force: true }) // from nothing every time
const db = await import('../lib/db.js')
for (const [name, kind, address] of [
	['shop', 'http', 'http://127.0.0.1:6850/instances'], // three instances, found by service discovery
	['blog', 'urls', 'http://127.0.0.1:6859/tunables'], // one instance, by its address
	['demo', 'urls', 'http://127.0.0.1:6768'], // one app with its page in it: the same settings on both
]) db.addSource({ name, kind, address, by: 'demo' })

const children = [
	spawn('go', ['run', './demo/sources'], { cwd: '../gotunables', stdio: 'inherit', detached: true }),
	spawn('go', ['run', './demo/embedded'], { cwd: '../gotunables', stdio: ['ignore', 'inherit', 'inherit'], detached: true }),
	spawn('node_modules/.bin/next', ['dev', '--hostname', '127.0.0.1', '--port', '6767'], { stdio: ['ignore', 'inherit', 'inherit'], detached: true }),
]

let ending = false
function end(code) {
	if (ending) return
	ending = true
	for (const child of children) {
		try {
			process.kill(-child.pid, 'SIGTERM') // with what it started
		} catch (e) {
			if (e.code !== 'ESRCH') console.error(e)
		}
	}
	process.exitCode = code
}
for (const child of children) child.on('exit', code => end(code ?? 0))
process.on('SIGINT', () => end(0))
process.on('SIGTERM', () => end(0))

console.log('\ntuneboard: http://127.0.0.1:6767/  (the administrator of .env, else admin / admin)\n')

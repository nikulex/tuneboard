// The API of a source, as its settings page asks it. Nothing else of an instance is reached from here.
import { currentUser } from '@/lib/auth.js'
import { log, logOutcome, sourceByName } from '@/lib/db.js'
import { failure, forward } from '@/lib/proxy.js'

const MAX_BODY = 1 << 16

async function open(params) {
	const user = await currentUser()
	if (!user) return { refused: failure(403, 'Signed out: reload the page') }
	const { name, path } = await params
	const source = sourceByName(name)
	if (!source) return { refused: failure(404, 'No such source') }
	if (path.some(p => p === '.' || p === '..')) return { refused: failure(404, 'Not found') }
	return { user, source, path }
}

export async function GET(request, { params }) {
	const { refused, source, path } = await open(params)
	if (refused) return refused
	const [first, second, third] = path
	const allowed = (path.length === 1 && (first === 'meta' || first === 'schema')) ||
		(path.length === 3 && first === 'sources' && second && (third === 'search' || third === 'items'))
	if (!allowed) return failure(404, 'Not found')
	const seen = request.headers.get('if-none-match')
	return forward(source, `/${path.map(encodeURIComponent).join('/')}${new URL(request.url).search}`,
		{ headers: seen ? { 'If-None-Match': seen } : {} })
}

// the value a setting has now, as JSON text
async function current(source, key) {
	const res = await forward(source, '/schema')
	if (!res.ok) throw new Error((await res.json()).error || `the source answers ${res.status}`)
	const { fields = [], groupSets = [] } = await res.json()
	return text([...fields, ...groupSets].find(f => f.key === key))
}

const text = setting => {
	const value = setting && 'value' in setting ? setting.value : setting?.groups
	return value === undefined ? '' : JSON.stringify(value)
}

// a change is written down before it is made: there is none without a line in the log
async function change(request, { params }) {
	const { refused, user, source, path } = await open(params)
	if (refused) return refused
	if (path.length !== 2 || path[0] !== 'values') return failure(404, 'Not found')
	const key = path[1]
	const reset = request.method === 'DELETE'
	const save = request.headers.get('tunables-save') || '' // the same for every write of one Save of the page
	const entry = { who: user.name, source: source.name, action: reset ? 'reset' : 'change', key, save: /^[A-Za-z0-9-]{1,64}$/.test(save) ? save : '' }
	const refuse = (status, reason) => {
		log({ ...entry, status, error: reason })
		return failure(status, reason)
	}
	const origin = request.headers.get('origin')
	if (origin && URL.parse(origin)?.host !== request.headers.get('host')) return refuse(403, 'Cross-origin write')

	const body = reset ? undefined : await request.text()
	let sent = ''
	if (!reset) {
		if (body.length > MAX_BODY) return refuse(413, 'Too large')
		try {
			sent = text(JSON.parse(body))
		} catch {
			return refuse(400, 'body must be {"value": ...}')
		}
	}
	let before
	try {
		before = await current(source, key)
	} catch (e) {
		console.error(`source ${source.name}: cannot read ${key}:`, e)
		return refuse(502, 'Cannot read the current value, nothing is changed')
	}
	const id = log({ ...entry, oldValue: before, newValue: sent, status: 0 })

	const res = await forward(source, `/values/${encodeURIComponent(key)}`,
		{ method: request.method, body, headers: { 'Content-Type': 'application/json' } })
	const answer = await res.clone().json().catch(e => ({ error: `unreadable answer: ${e.message}` }))
	logOutcome(id, res.status, res.ok ? text(answer) : sent, res.ok ? '' : String(answer.error || ''))
	return res
}

export { change as PUT, change as DELETE }

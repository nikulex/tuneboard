// Passes what the settings page asks on to an instance of a source.
import { instances, meta } from './discovery.js'

// the one token of all the sources: the apps are given the same
export const sourceToken = () => process.env.TUNEBOARD_TOKEN || ''

const TIMEOUT = 10000
const PROBE = 2000
const NOT_SENT = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EHOSTUNREACH', 'ENETUNREACH', 'UND_ERR_CONNECT_TIMEOUT'])

// the instance that answered last is asked again, so the page sees what it has just changed
const last = globalThis.tuneboardLast ??= new Map()

export const json = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
export const failure = (status, error) => json(status, { error })

function request(base, path, { method = 'GET', headers = {}, body, token, timeout = TIMEOUT }) {
	return fetch(base + path, {
		method,
		body,
		headers: token ? { ...headers, Authorization: `Bearer ${token}` } : headers,
		redirect: 'manual', // the token goes nowhere else
		cache: 'no-store',
		signal: AbortSignal.timeout(timeout),
	})
}

// asks the instances in turn until one answers; a change that may have reached an instance is not sent to another
export async function forward(source, path, options = {}) {
	const token = sourceToken()
	let urls
	try {
		urls = await instances(source)
	} catch (e) {
		console.error(`source ${source.name}:`, e)
		return failure(502, 'Cannot find the instances of the source')
	}
	const known = urls.indexOf(last.get(source.id))
	if (known > 0) [urls[0], urls[known]] = [urls[known], urls[0]]
	for (const base of urls) {
		let res, body
		try {
			res = await request(base, path, { ...options, token })
			body = res.status === 304 ? null : await res.arrayBuffer()
		} catch (e) {
			console.warn(`source ${source.name}: ${base} does not answer:`, e.cause?.code || e.message)
			if ((options.method || 'GET') === 'GET' || NOT_SENT.has(e.cause?.code)) continue
			return failure(502, 'The instance did not answer: check whether the change was made')
		}
		last.set(source.id, base)
		if (res.status === 401) return failure(502, 'The source refused the token')
		const headers = new Headers({ 'Cache-Control': 'no-store' })
		for (const name of ['content-type', 'etag']) {
			if (res.headers.has(name)) headers.set(name, res.headers.get(name))
		}
		return new Response(body, { status: res.status, headers })
	}
	return failure(502, 'No instance of the source answers')
}

// the instances and how many answer, what is wrong with one that does not, and what the app says of itself
export async function probe(source) {
	try {
		const token = sourceToken()
		const urls = await instances(source)
		let about
		const problems = await Promise.all(urls.map(async base => {
			try {
				about = await meta(base, token, PROBE)
				return ''
			} catch (e) {
				return e.cause?.code || e.message
			}
		}))
		return { instances: urls.map((url, i) => ({ url, problem: problems[i] })), total: urls.length, answer: problems.filter(p => !p).length, problem: problems.map((p, i) => p && `${urls[i]}: ${p}`).find(Boolean) || '', title: about?.name || '', description: (about?.description || '').trim() }
	} catch (e) {
		return { instances: [], total: 0, answer: 0, problem: e.message, title: '', description: '' }
	}
}

// Where the instances of a source are.
// A source is given by addresses only, what they are is found out: the settings API of an instance (urls), a name that
// resolves to every instance (dns), or a service discovery: an address that lists the instances (http), a service in
// Consul (consul) or in Kubernetes (k8s).
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { consul } from './consul.js'
import { kubernetes } from './kubernetes.js'

// the discoveries that have addresses of their own, by the scheme
const DISCOVERIES = { 'consul:': ['consul', consul], 'consuls:': ['consul', consul], 'k8s:': ['k8s', kubernetes] }

const TIMEOUT = 3000

// an http(s) address with no credentials, query or fragment; null when it is not one
export function address(text) {
	try {
		const u = new URL(text)
		if ((u.protocol !== 'http:' && u.protocol !== 'https:') || u.username || u.password || u.search || u.hash) return null
		return u.href.replace(/\/+$/, '')
	} catch {
		return null
	}
}

// the address of a service in a discovery of DISCOVERIES; null when it is not one
function service(text) {
	const u = URL.parse(text)
	if (!u || !Object.hasOwn(DISCOVERIES, u.protocol) || !u.host || u.username || u.password || u.search || u.hash) return null
	return /^\/[A-Za-z0-9_.-]+(:[A-Za-z0-9-]+)?(\/[A-Za-z0-9_.~-]+)*\/?$/.test(u.pathname) ? u.href.replace(/\/+$/, '') : null
}

// what was typed, checked; throws what is wrong with it
export function parseAddresses(typed) {
	const list = typed.split(/[\s,]+/).filter(Boolean)
	if (!list.length) throw new Error('Give the address')
	const checked = [...new Set(list.map(a => {
		const ok = address(a) || service(a)
		if (!ok) throw new Error(`${a} is not an http(s), consul or k8s address`)
		return ok
	}))].sort()
	if (checked.length > 1 && checked.some(a => !address(a))) throw new Error('A service of a discovery is given alone')
	return checked
}

// what an instance says of itself; throws when there is no settings API
export async function meta(base, token, timeout = TIMEOUT) {
	const res = await fetch(`${base}/meta`, {
		headers: token ? { Authorization: `Bearer ${token}` } : {},
		signal: AbortSignal.timeout(timeout), redirect: 'manual', cache: 'no-store',
	})
	if (res.status === 401) throw new Error('it refuses TUNEBOARD_TOKEN')
	if (!res.ok) throw new Error(`/meta answers ${res.status}`)
	const body = await res.json()
	if (!body?.protocol) throw new Error('/meta is not that of a settings API')
	return body
}

// the name a source can have, from what the app calls itself, else from its host
export function sourceName(title, base) {
	const clean = text => String(text || '').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64)
	const u = new URL(base)
	if (Object.hasOwn(DISCOVERIES, u.protocol)) return clean(title) || clean(u.pathname.split('/')[1].split(':')[0]) || 'source'
	const host = u.hostname
	return clean(title) || clean(isIP(host) ? host : host.split('.')[0]) || 'source'
}

// {kind, address (one a line), name (made of the title), title, description: what the app says of itself}; throws
// when nothing is found there
export async function detect(typed, token) {
	const list = parseAddresses(typed)
	const found = (kind, about) => ({ kind, address: list.join('\n'), name: sourceName(about.name, list[0]), title: about.name || '', description: (about.description || '').trim() })
	const own = DISCOVERIES[new URL(list[0]).protocol]
	if (own) {
		const kind = own[0]
		const listed = await instances({ kind, address: list[0] })
		if (!listed.length) throw new Error('The discovery lists no instances that are ready, or the token may not read them')
		let problem
		for (const base of listed) {
			try {
				return found(kind, await meta(base, token))
			} catch (e) {
				problem ??= `${base}: ${e.cause?.code || e.message}`
			}
		}
		throw new Error(`No settings API found. ${problem}`)
	}
	let problem
	for (const base of list) {
		try {
			const about = await meta(base, token)
			return found(list.length === 1 && await manyBehind(base) ? 'dns' : 'urls', about)
		} catch (e) {
			problem ??= `${base}: ${e.cause?.code || e.message}`
		}
	}
	if (list.length === 1) {
		let listed
		try {
			listed = await instances({ kind: 'http', address: list[0] })
		} catch (e) {
			console.warn(`${list[0]} is not a service discovery:`, e.cause?.code || e.message)
		}
		if (listed?.length) {
			try {
				return found('http', await meta(listed[0], token))
			} catch (e) {
				problem = `${listed[0]}: ${e.cause?.code || e.message}`
			}
		}
	}
	throw new Error(`No settings API found. ${problem}`)
}

// a name of several instances; not for https: an instance asked by its IP would not match the certificate
async function manyBehind(base) {
	const { protocol, hostname } = new URL(base)
	if (protocol !== 'http:' || hostname === 'localhost' || hostname.startsWith('[') || isIP(hostname)) return false
	return (await lookup(hostname, { all: true, family: 4 })).length > 1
}

// every address a name resolves to
async function behind(base) {
	const u = new URL(base)
	const found = await lookup(u.hostname.replace(/^\[|\]$/g, ''), { all: true })
	return found.map(({ address: ip, family }) => {
		const one = new URL(u)
		one.hostname = family === 6 ? `[${ip}]` : ip
		return one.href.replace(/\/+$/, '')
	}).sort()
}

export async function instances(source) {
	if (source.kind === 'urls') {
		const list = source.address.split('\n')
		// a name that had one instance behind it when it was added may have more now
		try {
			if (list.length === 1 && await manyBehind(list[0])) return behind(list[0])
		} catch (e) {
			console.warn(`look up ${list[0]}:`, e.code || e.message)
		}
		return list
	}
	if (source.kind === 'dns') return behind(source.address)
	if (source.kind === 'consul' || source.kind === 'k8s') {
		const u = new URL(source.address)
		return (await DISCOVERIES[u.protocol][1](u)).sort()
	}
	const res = await fetch(source.address, { signal: AbortSignal.timeout(TIMEOUT), redirect: 'error', cache: 'no-store' })
	if (!res.ok) throw new Error(`service discovery answers ${res.status}`)
	const list = await res.json()
	if (!Array.isArray(list) || list.length > 1000) throw new Error('service discovery must answer with a JSON list of addresses')
	return list.map(a => {
		const ok = typeof a === 'string' && address(a)
		if (!ok) throw new Error('service discovery lists something that is not an address')
		return ok
	}).sort()
}

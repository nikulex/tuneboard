// The sources given as a file (TUNEBOARD_SOURCES), for a tuneboard that is set up by its deployment.
import { readFileSync } from 'node:fs'
import { parseAddresses } from './discovery.js'

const NAME = /^[A-Za-z0-9_-]{1,64}$/
const KINDS = ['urls', 'dns', 'http', 'consul', 'k8s']

// whether the file is what says which sources there are: then none is added or deleted on the pages
export const sourcesFromFile = () => Boolean(process.env.TUNEBOARD_SOURCES)

// null: there is no file. Read every time, so a changed file needs no restart. Throws what is wrong with it
export function fileSources(path = process.env.TUNEBOARD_SOURCES) {
	if (!path) return null
	const list = JSON.parse(readFileSync(/*turbopackIgnore: true*/ path, 'utf8'))
	if (!Array.isArray(list)) throw new Error(`${path}: not a list of sources`)
	const names = new Set()
	return list.map(entry => {
		const name = String(entry?.name ?? '')
		if (!NAME.test(name) || names.has(name)) throw new Error(`${path}: "${name}" is not a name, or is there twice`)
		names.add(name)
		const addresses = parseAddresses([entry.address].flat().join(' '))
		const scheme = new URL(addresses[0]).protocol
		const kind = entry.kind || (scheme.startsWith('consul') ? 'consul' : scheme === 'k8s:' ? 'k8s' : 'urls')
		if (!KINDS.includes(kind)) throw new Error(`${path}: ${name}: no such kind as ${kind}`)
		return { id: name, name, kind, address: addresses.join('\n') }
	}).sort((a, b) => a.name.localeCompare(b.name))
}

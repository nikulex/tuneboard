// The instances of a Kubernetes Service, by its EndpointSlices, only the ready ones:
// k8s://namespace/service[:name of the port][/path of the settings API].
// In a cluster it needs the right to list endpointslices (discovery.k8s.io); outside one, TUNEBOARD_KUBE_API,
// TUNEBOARD_KUBE_TOKEN and TUNEBOARD_KUBE_CA (the file of the certificate).
import { readFileSync } from 'node:fs'
import http from 'node:http'
import https from 'node:https'

const TIMEOUT = 3000
const ACCOUNT = '/var/run/secrets/kubernetes.io/serviceaccount'

const file = path => readFileSync(/*turbopackIgnore: true*/ path, 'utf8')

function access() {
	const { TUNEBOARD_KUBE_API: api, TUNEBOARD_KUBE_TOKEN: token, TUNEBOARD_KUBE_CA: ca, KUBERNETES_SERVICE_HOST: host, KUBERNETES_SERVICE_PORT: port } = process.env
	if (api) return { api: api.replace(/\/+$/, ''), token, ca: ca && file(ca) }
	if (!host || !port) throw new Error('not in a Kubernetes cluster: set TUNEBOARD_KUBE_API')
	// the token is read every time: it is replaced now and then
	return { api: `https://${host.includes(':') ? `[${host}]` : host}:${port}`, token: file(`${ACCOUNT}/token`).trim(), ca: file(`${ACCOUNT}/ca.crt`) }
}

// fetch cannot be told which certificate to trust
function get(url, { token, ca }) {
	return new Promise((resolve, reject) => {
		const client = url.startsWith('https:') ? https : http
		client.get(url, { ca: ca || undefined, headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(TIMEOUT) }, res => {
			let body = ''
			res.setEncoding('utf8')
			res.on('data', chunk => { body += chunk })
			res.on('error', reject)
			res.on('end', () => {
				if (res.statusCode !== 200) return reject(new Error(`Kubernetes answers ${res.statusCode}`))
				try {
					resolve(JSON.parse(body))
				} catch (e) {
					reject(e)
				}
			})
		}).on('error', reject)
	})
}

export async function kubernetes(url) {
	const [target, ...path] = url.pathname.split('/').filter(Boolean)
	const [service, portName] = target.split(':')
	const how = access()
	const { items } = await get(`${how.api}/apis/discovery.k8s.io/v1/namespaces/${url.host}/endpointslices?labelSelector=${encodeURIComponent(`kubernetes.io/service-name=${service}`)}`, how)
	return items.flatMap(slice => {
		if (slice.addressType === 'FQDN' || !slice.endpoints?.length) return []
		const ports = slice.ports || []
		const port = (portName ? ports.find(p => p.name === portName) : ports.length === 1 ? ports[0] : null)?.port
		if (!port) throw new Error(`the port of ${service}: it has ${ports.length}, name one of them (k8s://namespace/${service}:name)`)
		return slice.endpoints
			.filter(e => e.conditions?.ready !== false && e.addresses?.length)
			.map(({ addresses: [ip] }) => `http://${ip.includes(':') ? `[${ip}]` : ip}:${port}${path.map(p => `/${p}`).join('')}`)
	})
}

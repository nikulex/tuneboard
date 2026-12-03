// The instances of a service in the catalog of Consul, only those whose checks pass:
// consul://host:8500/service[/path of the settings API], consuls:// for a Consul over https.
const TIMEOUT = 3000

export async function consul(url) {
	const [service, ...path] = url.pathname.split('/').filter(Boolean)
	const token = process.env.TUNEBOARD_CONSUL_TOKEN
	const res = await fetch(`${url.protocol === 'consuls:' ? 'https' : 'http'}://${url.host}/v1/health/service/${service}?passing=true`, {
		headers: token ? { 'X-Consul-Token': token } : {},
		signal: AbortSignal.timeout(TIMEOUT), redirect: 'error', cache: 'no-store',
	})
	if (!res.ok) throw new Error(`Consul answers ${res.status}`)
	return (await res.json()).map(({ Node, Service }) => {
		const host = Service.Address || Node.Address
		if (!host || !Service.Port) throw new Error(`an instance of ${service} in Consul has no address or port`)
		return `http://${host.includes(':') ? `[${host}]` : host}:${Service.Port}${path.map(p => `/${p}`).join('')}`
	})
}

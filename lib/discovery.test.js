import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import test from 'node:test'
import { instances, parseAddresses, sourceName } from './discovery.js'

async function fake(t, handler) {
	const server = createServer(handler)
	await new Promise(done => server.listen(0, '127.0.0.1', done))
	t.after(() => server.close())
	return `127.0.0.1:${server.address().port}`
}

test('the addresses of services are checked', () => {
	assert.deepEqual(parseAddresses('consul://c:8500/shop/tunables/'), ['consul://c:8500/shop/tunables'])
	assert.deepEqual(parseAddresses('k8s://prod/shop:http/tunables'), ['k8s://prod/shop:http/tunables'])
	for (const typed of ['consul://c:8500', 'k8s://prod', 'k8s://prod/shop?x=1', 'consul://c/shop http://a:1']) {
		assert.throws(() => parseAddresses(typed), typed)
	}
	assert.equal(sourceName('', 'k8s://prod/shop:http/tunables'), 'shop')
})

test('instances from Consul', async t => {
	process.env.TUNEBOARD_CONSUL_TOKEN = 'acl'
	t.after(() => delete process.env.TUNEBOARD_CONSUL_TOKEN)
	const host = await fake(t, (req, res) => {
		assert.equal(req.url, '/v1/health/service/shop?passing=true')
		if (req.headers['x-consul-token'] !== 'acl') return res.writeHead(403).end()
		res.end(JSON.stringify([{ Node: { Address: '10.0.0.9' }, Service: { Address: '', Port: 9001 } }, { Node: { Address: 'x' }, Service: { Address: 'fd00::1', Port: 9000 } }]))
	})
	assert.deepEqual(await instances({ kind: 'consul', address: `consul://${host}/shop/tunables` }), ['http://10.0.0.9:9001/tunables', 'http://[fd00::1]:9000/tunables'])
})

test('instances from Kubernetes', async t => {
	const host = await fake(t, (req, res) => {
		assert.equal(req.url, '/apis/discovery.k8s.io/v1/namespaces/prod/endpointslices?labelSelector=kubernetes.io%2Fservice-name%3Dshop')
		if (req.headers.authorization !== 'Bearer secret') return res.writeHead(401).end()
		res.end(JSON.stringify({ items: [{ addressType: 'IPv4', ports: [{ name: 'http', port: 9000 }, { name: 'metrics', port: 9100 }], endpoints: [{ addresses: ['10.1.0.2'], conditions: { ready: true } }, { addresses: ['10.1.0.3'], conditions: { ready: false } }] }] }))
	})
	Object.assign(process.env, { TUNEBOARD_KUBE_API: `http://${host}`, TUNEBOARD_KUBE_TOKEN: 'secret' })
	t.after(() => { delete process.env.TUNEBOARD_KUBE_API; delete process.env.TUNEBOARD_KUBE_TOKEN })
	assert.deepEqual(await instances({ kind: 'k8s', address: 'k8s://prod/shop:http/tunables' }), ['http://10.1.0.2:9000/tunables'])
	await assert.rejects(instances({ kind: 'k8s', address: 'k8s://prod/shop' }), /name one/)
	process.env.TUNEBOARD_KUBE_TOKEN = 'wrong'
	await assert.rejects(instances({ kind: 'k8s', address: 'k8s://prod/shop:http' }), /401/)
})

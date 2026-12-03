import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, readFileSync } from 'node:fs'
import { parseAddresses, sourceName } from './discovery.js'
import { hostedPage } from './page.js'
import { checkPassword, hashPassword } from './secrets.js'

test('a password is kept as a hash', async () => {
	const hash = await hashPassword('correct horse')
	assert.ok(!hash.includes('correct'))
	assert.equal(await checkPassword('correct horse', hash), true)
	assert.equal(await checkPassword('wrong horse', hash), false)
})

test('addresses are checked', () => {
	assert.deepEqual(parseAddresses('http://b:1/t/, http://a:1'), ['http://a:1', 'http://b:1/t'])
	for (const typed of ['', 'ftp://a', 'http://u:p@a', 'x']) assert.throws(() => parseAddresses(typed), typed)
})

test('a source is named after the app, else after its host', () => {
	assert.equal(sourceName('My shop!', 'http://a:1'), 'My-shop')
	assert.equal(sourceName('', 'http://blog.internal:1/t'), 'blog')
	assert.equal(sourceName('', 'http://10.0.0.5:1'), '10-0-0-5')
})

test('the page gets what is around it, and cannot be broken out of', () => {
	const page = hostedPage({ home: { title: '</script><script>alert(1)$&', href: '/' } })
	assert.ok(page.includes('\\u003c/script>\\u003cscript>alert(1)$&'))
	assert.ok(!page.includes('</script><script>alert(1)'))
})

const source = '../gotunables/ui/index.html'
test('the copy of the page is the one of gotunables', { skip: !existsSync(source) }, () => {
	assert.ok(readFileSync('ui/index.html', 'utf8') === readFileSync(source, 'utf8'), 'run bun run sync-ui')
})

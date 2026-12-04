import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileSources } from './sources-file.js'

const dir = mkdtempSync(join(tmpdir(), 'tuneboard-'))
test.after(() => rmSync(dir, { recursive: true }))
const path = join(dir, 'sources.json')
const given = list => {
	writeFileSync(path, JSON.stringify(list))
	return fileSources(path)
}

test('the sources of a file', () => {
	assert.equal(fileSources(''), null)
	assert.deepEqual(given([
		{ name: 'shop', address: ['http://b:1/t/', 'http://a:1'] },
		{ name: 'blog', address: 'consul://consul:8500/blog' },
		{ name: 'api', address: 'http://api:1', kind: 'dns' },
	]).map(s => [s.name, s.kind, s.address]), [
		['api', 'dns', 'http://api:1'],
		['blog', 'consul', 'consul://consul:8500/blog'],
		['shop', 'urls', 'http://a:1\nhttp://b:1/t'],
	])
})

test('what is wrong with a file is said', () => {
	for (const list of [{}, [{ name: 'a b', address: 'http://a' }], [{ name: 'a', address: 'ftp://a' }], [{ name: 'a' }],
		[{ name: 'a', address: 'http://a', kind: 'x' }], [{ name: 'a', address: 'http://a' }, { name: 'a', address: 'http://b' }]]) {
		assert.throws(() => given(list), JSON.stringify(list))
	}
})

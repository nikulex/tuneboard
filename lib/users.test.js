import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { addUser, updateUser, userByName } from './db.js'

test('a user is renamed, the password stays unless a new one is given', t => {
	const dir = mkdtempSync(join(tmpdir(), 'tuneboard-'))
	t.after(() => rmSync(dir, { recursive: true, force: true }))
	process.env.TUNEBOARD_DB = join(dir, 't.db')
	addUser('ann', 'old', 'admin')
	addUser('bob', 'hash', 'admin')
	const { id } = userByName('ann')
	assert.equal(updateUser(id, 'anna'), true)
	assert.equal(userByName('anna').password, 'old')
	assert.equal(updateUser(id, 'anna', 'new'), true)
	assert.equal(userByName('anna').password, 'new')
	assert.equal(updateUser(id, 'bob'), false)
})

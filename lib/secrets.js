// Passwords are kept as hashes.
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'

const derive = promisify(scrypt)

export async function hashPassword(password) {
	const salt = randomBytes(16)
	return `${salt.toString('base64')}:${(await derive(password, salt, 32)).toString('base64')}`
}

export async function checkPassword(password, hash) {
	const [salt, key] = hash.split(':').map(part => Buffer.from(part, 'base64'))
	return timingSafeEqual(await derive(password, salt, key.length), key)
}

export const sameText = (a, b) =>
	timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest())

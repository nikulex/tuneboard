'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { adminName, requireAdmin } from '@/lib/auth.js'
import * as db from '@/lib/db.js'
import { detect } from '@/lib/discovery.js'
import { sourceToken } from '@/lib/proxy.js'
import { hashPassword } from '@/lib/secrets.js'
import { sourcesFromFile } from '@/lib/sources-file.js'

const NAME = /^[A-Za-z0-9_.@-]{1,64}$/
const PASSWORD_MIN = 3

const field = (form, name) => String(form.get(name) || '').trim()
const fromFile = 'The sources are given by the file of TUNEBOARD_SOURCES'

// what answers at the addresses, shown in the dialog before the source is added
export async function findSource(typed) {
	await requireAdmin()
	try {
		const { name, title, description } = await detect(String(typed), sourceToken())
		return { title: title || name, description }
	} catch (e) {
		console.warn('find source:', e.message)
		return { error: e.message }
	}
}

// the forms of the dialogs: {error} when refused
export async function addSource(form) {
	const user = await requireAdmin()
	if (sourcesFromFile()) return { error: fromFile }
	let found
	try {
		found = await detect(field(form, 'address'), sourceToken())
	} catch (e) {
		console.warn('add source:', e.message)
		return { error: e.message }
	}
	const { kind, address } = found
	const list = db.sources()
	const same = list.find(s => s.address === address)
	if (same) return { error: `This is the source ${same.name}` }
	// two apps that call themselves the same: the later one gets a number
	let name = found.name
	for (let n = 2; list.some(s => s.name === name); n++) name = `${found.name.slice(0, 60)}-${n}`
	if (!db.addSource({ name, kind, address, by: user.name })) return { error: 'A source with this name is there already' }
	db.log({ who: user.name, source: name, action: 'add source', newValue: address })
	revalidatePath('/')
	return {}
}

export async function deleteSource(form) {
	const user = await requireAdmin()
	if (sourcesFromFile()) redirect('/')
	const name = field(form, 'name')
	if (db.deleteSource(name)) db.log({ who: user.name, source: name, action: 'delete source' })
	revalidatePath('/')
	redirect('/')
}

const badName = "The name is up to 64 letters, digits and '_', '.', '@', '-'"
const badPassword = `The password is ${PASSWORD_MIN} to 256 characters`
const taken = 'A user with this name is there already'
const fits = password => password.length >= PASSWORD_MIN && password.length <= 256

export async function addUser(form) {
	const user = await requireAdmin()
	const name = field(form, 'name')
	const password = String(form.get('password') || '')
	if (!NAME.test(name)) return { error: badName }
	if (!fits(password)) return { error: badPassword }
	if (name === adminName() || !db.addUser(name, await hashPassword(password), user.name)) return { error: taken }
	db.log({ who: user.name, action: 'add user', newValue: name })
	revalidatePath('/users')
	return {}
}

// an empty password stays as it is
export async function editUser(form) {
	const user = await requireAdmin()
	const id = Number(field(form, 'id'))
	const name = field(form, 'name')
	const password = String(form.get('password') || '')
	const old = db.userById(id)
	if (!old) return { error: 'No such user' }
	if (!NAME.test(name)) return { error: badName }
	if (password && !fits(password)) return { error: badPassword }
	if (name === old.name && !password) return {}
	if (name === adminName() || !db.updateUser(id, name, password ? await hashPassword(password) : null)) return { error: taken }
	db.log({ who: user.name, action: password ? 'change user and password' : 'change user', oldValue: old.name, newValue: name })
	revalidatePath('/users')
	return {}
}

export async function deleteUser(form) {
	const user = await requireAdmin()
	const name = db.deleteUser(Number(field(form, 'id')))
	if (name) db.log({ who: user.name, action: 'delete user', oldValue: name })
	revalidatePath('/users')
	redirect('/users')
}

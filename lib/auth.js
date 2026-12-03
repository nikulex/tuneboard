// Sign-in by name and password: the administrator from the environment, the others from the database.
import { createHmac } from 'node:crypto'
import { getServerSession } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { redirect } from 'next/navigation'
import { log, userById, userByName } from './db.js'
import { checkPassword, sameText } from './secrets.js'

const ADMIN = 'admin'
const ATTEMPTS = 10
const WINDOW = 5 * 60 * 1000

const admin = () => ({ name: process.env.TUNEBOARD_ADMIN_USER || '', password: process.env.TUNEBOARD_ADMIN_PASSWORD || '' })

// changes with the password: a session signed in with the old one ends
const mark = text => createHmac('sha256', process.env.NEXTAUTH_SECRET || '').update(text).digest('base64')
const adminMark = () => mark(`${admin().name}\0${admin().password}`)

const failures = globalThis.tuneboardFailures ??= new Map()

function tooMany(name) {
	const f = failures.get(name)
	return f && f.count >= ATTEMPTS && Date.now() - f.since < WINDOW
}

function failed(name) {
	const f = failures.get(name)
	if (!f || Date.now() - f.since >= WINDOW) {
		if (failures.size > 10000) failures.clear()
		failures.set(name, { count: 1, since: Date.now() })
	} else f.count++
}

async function signIn(name, password) {
	const root = admin()
	if (root.name && root.password && name === root.name) {
		return sameText(password, root.password) ? { id: ADMIN, name, mark: adminMark() } : null
	}
	const user = userByName(name)
	return user && await checkPassword(password, user.password) ? { id: String(user.id), name, mark: mark(user.password) } : null
}

export const authOptions = {
	providers: [CredentialsProvider({
		credentials: { username: {}, password: { type: 'password' } },
		async authorize(credentials) {
			const name = String(credentials?.username || '').trim().slice(0, 64)
			const password = String(credentials?.password || '').slice(0, 256)
			if (!name || !password || tooMany(name)) return null
			const user = await signIn(name, password)
			if (!user) {
				failed(name)
				log({ who: name, action: 'sign in', status: 401, error: 'wrong name or password' })
				return null
			}
			failures.delete(name)
			log({ who: name, action: 'sign in' })
			return user
		},
	})],
	session: { strategy: 'jwt', maxAge: 12 * 60 * 60 },
	events: {
		signOut({ token }) {
			if (token?.name) log({ who: token.name, action: 'sign out' })
		},
	},
	pages: { signIn: '/login' },
	callbacks: {
		jwt({ token, user }) {
			if (user) Object.assign(token, { uid: user.id, mark: user.mark })
			return token
		},
		session({ session, token }) {
			session.uid = token.uid
			session.mark = token.mark
			return session
		},
	},
}

// the one who is signed in and still may be: a deleted user, or one with a new password, is out at once
export async function currentUser() {
	const session = await getServerSession(authOptions)
	if (!session?.uid) return null
	if (session.uid === ADMIN) {
		return session.mark === adminMark() ? { name: admin().name, admin: true } : null
	}
	const user = userById(Number(session.uid))
	return user && session.mark === mark(user.password) ? { name: user.name, admin: false } : null
}

export async function requireUser() {
	return await currentUser() || redirect('/login')
}

export async function requireAdmin() {
	const user = await requireUser()
	if (!user.admin) redirect('/')
	return user
}

export const adminName = () => admin().name

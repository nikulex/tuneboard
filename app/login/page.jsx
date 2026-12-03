'use client'

import { signIn } from 'next-auth/react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import Field from '../field.jsx'

export default function Login() {
	const [error, setError] = useState('')
	const [busy, setBusy] = useState(false)

	async function submit(event) {
		event.preventDefault()
		const form = new FormData(event.target)
		setBusy(true)
		const res = await signIn('credentials', { redirect: false, username: form.get('username'), password: form.get('password') })
		if (res?.ok) return window.location.assign('/')
		setError('Wrong name or password, or too many attempts')
		setBusy(false)
	}

	return (
		<main className="grid min-h-dvh place-items-center p-4">
			<Card className="w-full max-w-xs">
				<CardContent>
					<form className="grid gap-4" method="post" onSubmit={submit}>
						<h1 className="text-center text-4xl font-extrabold tracking-tighter">tuneboard</h1>
						{error && <p className="text-center text-sm text-destructive" role="alert">{error}</p>}
						<Field label="Name" name="username" required autoComplete="username" autoFocus />
						<Field label="Password" name="password" type="password" required autoComplete="current-password" />
						<Button disabled={busy}>Sign in</Button>
					</form>
				</CardContent>
			</Card>
		</main>
	)
}

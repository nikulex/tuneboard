'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

// A button that opens a form in a dialog. The action answers {error} when it refuses: the dialog then stays, with
// what was typed.
export default function DialogForm({ trigger, variant = 'default', title, submit: label, action, children }) {
	const [open, setOpen] = useState(false)
	const [error, setError] = useState('')
	const [busy, setBusy] = useState(false)

	function toggle(next) {
		setError('')
		setOpen(next)
	}

	async function submit(event) {
		event.preventDefault()
		setBusy(true)
		try {
			const res = await action(new FormData(event.target))
			if (res?.error) setError(res.error)
			else setOpen(false)
		} catch (e) {
			console.error(e)
			setError('Something went wrong')
		} finally {
			setBusy(false)
		}
	}

	return (
		<Dialog open={open} onOpenChange={toggle}>
			<DialogTrigger asChild><Button variant={variant} size="sm">{trigger}</Button></DialogTrigger>
			<DialogContent aria-describedby={undefined}>
				<DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
				<form className="grid gap-4" onSubmit={submit}>
					{error && <p className="text-sm text-destructive" role="alert">{error}</p>}
					{children}
					<Button disabled={busy}>{label}</Button>
				</form>
			</DialogContent>
		</Dialog>
	)
}

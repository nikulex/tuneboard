'use client'

import { useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { findSource } from './actions.js'

// The address, and under it what answers there. It is asked when an address is pasted or the field is left, not while
// it is typed: the token goes with the question.
export default function SourceFields() {
	const [address, setAddress] = useState('')
	const [found, setFound] = useState(null)
	const asked = useRef('')

	async function look(value) {
		if (value === asked.current) return
		asked.current = value
		setFound(null)
		if (!/^(https?|consuls?|k8s):\/\/[^/]/.test(value)) return
		let answer
		try {
			answer = await findSource(value)
		} catch (e) {
			console.error(e)
			answer = { error: 'Something went wrong' }
		}
		if (asked.current === value) setFound(answer)
	}

	function paste(event) {
		event.preventDefault()
		const { value, selectionStart, selectionEnd } = event.target
		const next = (value.slice(0, selectionStart) + event.clipboardData.getData('text') + value.slice(selectionEnd)).trim()
		setAddress(next)
		look(next)
	}

	return (
		<>
			<Input aria-label="Address" name="address" required autoComplete="off" placeholder="http://10.0.0.5:9090/tunables"
				value={address} onChange={e => setAddress(e.target.value)} onPaste={paste}
				onBlur={() => { setAddress(address.trim()); look(address.trim()) }} />
			{found?.error && <p className="text-sm wrap-anywhere text-muted-foreground">{found.error}</p>}
			{found?.title && (
				<div className="grid gap-2 py-2" aria-live="polite">
					<h3 className="text-3xl leading-tight font-extrabold tracking-tighter wrap-anywhere">{found.title}</h3>
					{found.description && <p className="text-base whitespace-pre-line text-foreground/85">{found.description}</p>}
				</div>
			)}
		</>
	)
}

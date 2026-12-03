import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import SignOut from './sign-out.jsx'

// back: where the arrow beside a title leads
export default function Shell({ user, title, back = '/', children }) {
	return (
		<>
			{/* the navbar and the width of the settings page */}
			<header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
				<nav className="mx-auto flex min-h-14 max-w-3xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:min-h-16 sm:px-6">
					<div className="flex items-center gap-2">
						{title && <Button asChild variant="secondary" size="icon-sm" className="rounded-full"><Link href={back} aria-label="Back"><ArrowLeft /></Link></Button>}
						<h1 className="text-lg font-bold tracking-tight sm:text-xl">{title || <Link href="/">tuneboard</Link>}</h1>
					</div>
					<div className="flex items-center gap-1">
						{user.admin && title !== 'Log' && <Button asChild variant="ghost" size="sm"><Link href="/log">Log</Link></Button>}
						{user.admin && title !== 'Users' && <Button asChild variant="ghost" size="sm"><Link href="/users">Users</Link></Button>}
						<SignOut />
					</div>
				</nav>
			</header>
			<main className="mx-auto grid max-w-3xl grid-cols-1 gap-6 pt-6 pb-16 sm:px-6 sm:pt-8">
				{children}
			</main>
		</>
	)
}

import { LoaderCircle } from 'lucide-react'

export default function Loading() {
	return (
		<div className="grid min-h-dvh place-items-center" role="status" aria-label="Loading">
			<LoaderCircle className="size-14 animate-spin text-muted-foreground" />
		</div>
	)
}

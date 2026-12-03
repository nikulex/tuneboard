import { Button } from '@/components/ui/button'
import { requireUser } from '@/lib/auth.js'
import { sourceByName } from '@/lib/db.js'
import Entries, { chosen } from '../../entries.jsx'
import Shell from '../../shell.jsx'

// the log of a source: what was changed on its settings page; there also after the source is deleted
export default async function SourceLog({ params, searchParams }) {
	const user = await requireUser()
	const { source } = await params
	const query = await searchParams
	const filters = chosen(query, ['key', 'who'])
	const path = `/log/${encodeURIComponent(source)}`
	const group = filters.key.split('.').slice(0, -1).join('.')
	return (
		<Shell user={user} title={source} back={sourceByName(source) ? `/sources/${encodeURIComponent(source)}` : '/'}>
			<div className="flex flex-wrap items-center justify-between gap-4 px-4 sm:px-0">
				<h2 className="text-2xl font-bold tracking-tight wrap-anywhere">{filters.key ? `History of ${filters.key}` : 'History'}</h2>
				{/* not a Link: the settings page is a document of its own */}
				<Button asChild variant="outline" size="sm"><a href={`/s/${encodeURIComponent(source)}/${group && `#/${encodeURIComponent(group)}`}`}>Open</a></Button>
			</div>
			<Entries path={path} filters={filters} of={{ source }} before={query.before} />
		</Shell>
	)
}

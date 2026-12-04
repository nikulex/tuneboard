import { requireAdmin } from '@/lib/auth.js'
import Entries, { chosen } from '../entries.jsx'
import Shell from '../shell.jsx'

export default async function Log({ searchParams }) {
	const user = await requireAdmin()
	const query = await searchParams
	return (
		<Shell user={user} title="Log">
			<Entries path="/log" filters={chosen(query, ['who'])} of={{ admin: true }} before={query.before}
				sourceHref={source => `/log/${encodeURIComponent(source)}`} />
		</Shell>
	)
}

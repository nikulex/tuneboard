import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { requireUser } from '@/lib/auth.js'
import { sources } from '@/lib/db.js'
import { probe } from '@/lib/proxy.js'
import { sourcesFromFile } from '@/lib/sources-file.js'
import { addSource } from './actions.js'
import DialogForm from './dialog-form.jsx'
import { Muted, Row, Rows } from './rows.jsx'
import Shell from './shell.jsx'
import SourceFields from './source-fields.jsx'

export default async function Sources() {
	const user = await requireUser()
	const list = await Promise.all(sources().map(async s => ({ ...s, ...await probe(s) })))
	return (
		<Shell user={user}>
			<div className="flex items-center justify-between gap-4 px-4 sm:px-0">
				<h2 className="text-[34px] leading-tight font-extrabold tracking-tighter sm:text-[44px]">Sources</h2>
				{user.admin && !sourcesFromFile() && (
					<DialogForm trigger="Add source" title="Add source" submit="Add" action={addSource}>
						<SourceFields />
					</DialogForm>
				)}
			</div>
			<Rows>
				{!list.length && <Row><Muted>No sources yet</Muted></Row>}
				{list.map(s => (
					<Link className="flex items-center justify-between gap-3 p-4 hover:bg-accent sm:px-5" key={s.id} href={`/sources/${s.name}`}>
						<div>
							<p className="font-semibold">{s.title || s.name}</p>
							{s.description && <Muted>{s.description}</Muted>}
						</div>
						<ChevronRight className="size-4 flex-none text-muted-foreground" />
					</Link>
				))}
			</Rows>
		</Shell>
	)
}

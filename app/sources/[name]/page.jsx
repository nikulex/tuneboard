import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { requireUser } from '@/lib/auth.js'
import { sourceByName } from '@/lib/db.js'
import { probe } from '@/lib/proxy.js'
import { sourcesFromFile } from '@/lib/sources-file.js'
import { deleteSource } from '../../actions.js'
import DeleteButton from '../../delete-button.jsx'
import Instances from '../../instances.jsx'
import { Muted, Row, Rows } from '../../rows.jsx'
import Shell from '../../shell.jsx'

const KINDS = { dns: 'DNS', http: 'Service discovery', consul: 'Consul', k8s: 'Kubernetes' }

export default async function Source({ params }) {
	const user = await requireUser()
	const source = sourceByName((await params).name)
	if (!source) redirect('/')
	const s = { ...source, ...await probe(source) }
	return (
		<Shell user={user} title={s.title || s.name}>
			{s.description && <p className="px-4 whitespace-pre-line text-foreground/85 sm:px-0">{s.description}</p>}
			<div className="flex gap-2 px-4 sm:px-0">
				{/* not a Link: the settings page is a document of its own */}
				<Button asChild size="sm"><a href={`/s/${s.name}/`}>Open</a></Button>
				<Button asChild variant="outline" size="sm"><Link href={`/log/${s.name}`}>History</Link></Button>
				{user.admin && !sourcesFromFile() && <div className="ml-auto"><DeleteButton what={s.name} action={deleteSource} field="name" value={s.name} /></div>}
			</div>
			<Rows>
				<Row><div><p className="font-semibold">{KINDS[s.kind] || 'Address'}</p><Muted>{s.address}</Muted></div></Row>
				<Instances list={s.instances} answer={s.answer} problem={s.total ? '' : s.problem} />
			</Rows>
		</Shell>
	)
}

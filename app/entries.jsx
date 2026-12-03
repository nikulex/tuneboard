import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { entries, saves } from '@/lib/db.js'
import { Muted, Rows } from './rows.jsx'

const PAGE = 100

const time = at => new Date(at * 1000).toISOString().replace('T', ' ').slice(0, 19) + ' UTC'

export const withQuery = (path, params) => {
	const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString()
	return query ? `${path}?${query}` : path
}

// the filters a log takes from its address
export const chosen = (query, names) => Object.fromEntries(names.map(f => [f, typeof query[f] === 'string' ? query[f] : '']))

// A log: its filters, the lines, the older ones. of: what the entries are picked by; sourceHref: where the source of a
// line leads (without it the line does not name one).
export default function Entries({ path, filters, of, before, sourceHref }) {
	const list = entries({ ...of, ...filters, before: Number(before) || 0, limit: PAGE })
	const to = more => withQuery(path, { ...filters, ...more })
	const set = Object.entries(filters).filter(([, v]) => v)
	return (
		<>
			{set.length > 0 && (
				<div className="flex flex-wrap gap-2 px-4 sm:px-0">
					{set.map(([f, v]) => <Button asChild variant="secondary" size="sm" key={f}><Link href={to({ [f]: '' })} title="Remove the filter">{f}: {v} ×</Link></Button>)}
				</div>
			)}
			{!list.length && <Rows><div className="p-4 sm:px-5"><Muted>Nothing yet</Muted></div></Rows>}
			{/* a card for every Save: who and when, and a row for each thing it changed */}
			<div className="grid grid-cols-1 gap-4">
				{saves(list).map(lines => {
					const [first] = lines
					return (
						<Rows key={first.id}>
							<div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-muted/50 px-4 py-3 sm:px-5">
								<div className="wrap-anywhere">
									<Link className="font-semibold hover:underline" href={to({ who: first.who })}>{first.who}</Link>
									{lines.length > 1 && <> | {lines.length} changes</>}
								</div>
								<Muted>{time(first.at)}</Muted>
							</div>
							{lines.map(e => (
								<div className="grid gap-1 px-4 py-3 wrap-anywhere sm:px-5" key={e.id}>
									<div>
										{e.action}
										{sourceHref && e.source && <> | <Link className="hover:underline" href={sourceHref(e.source)}>{e.source}</Link></>}
										{e.key && <> | <Link className="hover:underline" href={to({ key: e.key })}>{e.key}</Link></>}
									</div>
									{(e.old_value || e.new_value) && <div className="font-mono text-xs">{e.old_value} → {e.new_value}</div>}
									{e.status !== 200 && <Muted bad>{e.status ? `failed (${e.status}) ${e.error}` : 'no outcome recorded'}</Muted>}
								</div>
							))}
						</Rows>
					)
				})}
			</div>
			{list.length === PAGE && <Button asChild variant="outline" className="mx-4 sm:mx-0"><Link href={to({ before: list.at(-1).id })}>Older</Link></Button>}
		</>
	)
}

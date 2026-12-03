'use client'

import { ChevronDown } from 'lucide-react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Muted } from './rows.jsx'

// the row of the instances of a source: how many answer, and, unfolded, every address
export default function Instances({ list, answer, problem }) {
	return (
		<Collapsible className="group">
			<CollapsibleTrigger className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-accent sm:px-5" disabled={!list.length}>
				<div>
					<p className="font-semibold">Instances</p>
					<Muted bad={!list.length || answer !== list.length}>{answer} of {list.length} answer{problem && ` | ${problem}`}</Muted>
				</div>
				{list.length > 0 && <ChevronDown className="size-4 flex-none text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />}
			</CollapsibleTrigger>
			<CollapsibleContent className="divide-y border-t">
				{list.map(i => (
					<div className="px-4 py-3 sm:px-5" key={i.url}>
						<p className="font-mono text-sm wrap-anywhere">{i.url}</p>
						<Muted bad={!!i.problem}>{i.problem || 'answers'}</Muted>
					</div>
				))}
			</CollapsibleContent>
		</Collapsible>
	)
}

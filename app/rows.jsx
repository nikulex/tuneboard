import { Card } from '@/components/ui/card'

// a card that is a list: one row under another, a line between them; edge to edge on a phone, as on the settings page
export const Rows = ({ children }) => <Card className="gap-0 divide-y overflow-hidden py-0 max-sm:rounded-none max-sm:border-x-0 max-sm:shadow-none">{children}</Card>
export const Row = ({ children }) => <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">{children}</div>
export const Muted = ({ bad, children }) => <p className={`text-sm wrap-anywhere whitespace-pre-line ${bad ? 'text-destructive' : 'text-muted-foreground'}`}>{children}</p>

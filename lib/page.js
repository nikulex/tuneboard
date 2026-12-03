// The settings page of gotunables, the same file the apps serve on their own (one HTML file, no build): served for
// a source. ui/index.html is the copy of the release;
// TUNEBOARD_UI points elsewhere, to work on the page in ../gotunables.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export const settingsPage = () => readFileSync(/*turbopackIgnore: true*/ process.env.TUNEBOARD_UI || join(process.cwd(), 'ui', 'index.html'), 'utf8')

const HOST = '<script type="application/json" id="host-data">null</script>'

// the page with what tuneboard puts around it (see the README of gotunables)
export function hostedPage(host) {
	const page = settingsPage()
	if (!page.includes(HOST)) throw new Error('the page of gotunables has no place for the host data')
	const data = JSON.stringify(host).replaceAll('<', '\\u003c')
	return page.replace(HOST, () => HOST.replace('null', () => data))
}

export const PAGE_HEADERS = {
	'Content-Type': 'text/html; charset=utf-8',
	'Cache-Control': 'no-store',
	'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src https: data:",
	'X-Content-Type-Options': 'nosniff',
}

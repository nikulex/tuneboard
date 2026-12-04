// The settings page (ui/index.html: one HTML file, no build), served for a source. The libraries embed the same file
// in the apps that serve it on their own; TUNEBOARD_UI points elsewhere.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export const settingsPage = () => readFileSync(/*turbopackIgnore: true*/ process.env.TUNEBOARD_UI || join(process.cwd(), 'ui', 'index.html'), 'utf8')

const HOST = '<script type="application/json" id="host-data">null</script>'

// the page with what tuneboard puts around it (see the README of gotunables)
export function hostedPage(host) {
	const page = settingsPage()
	if (!page.includes(HOST)) throw new Error('the settings page has no place for the host data')
	const data = JSON.stringify(host).replaceAll('<', '\\u003c')
	return page.replace(HOST, () => HOST.replace('null', () => data))
}

export const PAGE_HEADERS = {
	'Content-Type': 'text/html; charset=utf-8',
	'Cache-Control': 'no-store',
	'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src https: data:",
	'X-Content-Type-Options': 'nosniff',
}

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export const settingsPage = () => readFileSync( process.env.TUNEBOARD_UI || join(process.cwd(), 'embed', 'index.html'), 'utf8')

const HOST = '<script type="application/json" id="host-data">null</script>'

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

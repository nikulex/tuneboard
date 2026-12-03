import { currentUser } from '@/lib/auth.js'
import { sourceByName } from '@/lib/db.js'
import { hostedPage, PAGE_HEADERS } from '@/lib/page.js'

export async function GET(request, { params }) {
	const { name } = await params
	const url = new URL(request.url)
	const redirect = to => new Response(null, { status: 307, headers: { Location: to } })
	if (!await currentUser()) return redirect('/login')
	if (!sourceByName(name)) return redirect('/')
	if (!url.pathname.endsWith('/')) return redirect(`/s/${encodeURIComponent(name)}/`)
	const page = hostedPage({
		home: { title: 'Back', href: `/sources/${encodeURIComponent(name)}` },
		history: `/log/${encodeURIComponent(name)}?key={key}`,
	})
	return new Response(page, { headers: PAGE_HEADERS })
}

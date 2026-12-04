/** @type {import('next').NextConfig} */
export default {
	distDir: process.env.NEXT_DIST_DIR || '.next',
	output: process.env.NEXT_OUTPUT || undefined,
	skipTrailingSlashRedirect: true,
	poweredByHeader: false,
	agentRules: false,
	async headers() {
		return [{ source: '/:path*', headers: [{ key: 'X-Frame-Options', value: 'DENY' }, { key: 'Referrer-Policy', value: 'same-origin' }] }]
	},
}

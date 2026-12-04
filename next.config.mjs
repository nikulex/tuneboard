/** @type {import('next').NextConfig} */
export default {
	distDir: process.env.NEXT_DIST_DIR || '.next',
	// the Docker image takes only what the server needs; `next start` wants the usual build
	output: process.env.NEXT_OUTPUT || undefined,
	// the settings page of a source asks with relative addresses: its own has to keep the slash at the end
	skipTrailingSlashRedirect: true,
	poweredByHeader: false,
	agentRules: false,
	async headers() {
		return [{ source: '/:path*', headers: [{ key: 'X-Frame-Options', value: 'DENY' }, { key: 'Referrer-Policy', value: 'same-origin' }] }]
	},
}

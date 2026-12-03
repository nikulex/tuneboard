import './globals.css'

export const metadata = { title: 'tuneboard' }
export const viewport = { width: 'device-width', initialScale: 1, maximumScale: 1 }
export const dynamic = 'force-dynamic'

export default function RootLayout({ children }) {
	return (
		<html lang="en">
			<body>{children}</body>
		</html>
	)
}

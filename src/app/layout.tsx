import type { Metadata } from 'next'
import './globals.css'
import AppLayout from '@/components/layout/AppLayout'
import AuthProvider from '@/components/providers/AuthProvider'
import { ThemeProvider } from '@/components/providers/ThemeProvider'

export const metadata: Metadata = {
  title: 'TNT Construction & Trading ERP',
  description: 'Enterprise Resource Planning System for TNT Construction & Trading',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <AppLayout>
              {children}
            </AppLayout>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}

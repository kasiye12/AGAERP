import type { Metadata, Viewport } from 'next'
import './globals.css'
import AppLayout from '@/components/layout/AppLayout'
import AuthProvider from '@/components/providers/AuthProvider'
import { ThemeProvider } from '@/components/providers/ThemeProvider'
import { PwaRegister } from '@/components/common/PwaRegister'

export const metadata: Metadata = {
  title: 'TNT Construction & Trading ERP',
  description: 'Enterprise Resource Planning System for TNT Construction & Trading PLC',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'TNT ERP',
  },
}

export const viewport: Viewport = {
  themeColor: '#2563eb',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <PwaRegister />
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

import type { Metadata } from 'next'
import './globals.css'
import AppLayout from '@/components/layout/AppLayout'
import AuthProvider from '@/components/providers/AuthProvider'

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
    <html lang="en">
      <body>
        <AuthProvider>
          <AppLayout>
            {children}
          </AppLayout>
        </AuthProvider>
      </body>
    </html>
  )
}

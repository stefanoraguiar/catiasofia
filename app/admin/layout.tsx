export const dynamic = "force-dynamic"

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-full flex-1 bg-paper">{children}</div>
}

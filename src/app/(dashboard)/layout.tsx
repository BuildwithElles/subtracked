export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="flex h-16 items-center px-4">
          <div className="font-semibold text-primary">Subtracker</div>
          <nav className="ml-8 flex items-center space-x-4">
            <a href="/dashboard" className="text-sm font-medium hover:text-primary">
              Dashboard
            </a>
            <a href="/subscriptions" className="text-sm font-medium hover:text-primary">
              Subscriptions
            </a>
            <a href="/budget" className="text-sm font-medium hover:text-primary">
              Budget
            </a>
            <a href="/settings" className="text-sm font-medium hover:text-primary">
              Settings
            </a>
          </nav>
          <div className="ml-auto">
            <button className="text-sm font-medium hover:text-primary">
              Sign Out
            </button>
          </div>
        </div>
      </header>
      
      {/* Main Content */}
      <main className="container mx-auto p-6">
        {children}
      </main>
    </div>
  )
}

export default function Dashboard() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-primary mb-4">
          Welcome to Subtracker
        </h1>
        <p className="text-muted-foreground mb-8">
          Your subscription management dashboard
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl">
          <div className="p-6 border rounded-lg">
            <h3 className="font-semibold mb-2">Subscriptions</h3>
            <p className="text-sm text-muted-foreground">
              Track all your active subscriptions
            </p>
          </div>
          <div className="p-6 border rounded-lg">
            <h3 className="font-semibold mb-2">Budget</h3>
            <p className="text-sm text-muted-foreground">
              Monitor your monthly spending
            </p>
          </div>
          <div className="p-6 border rounded-lg">
            <h3 className="font-semibold mb-2">Analytics</h3>
            <p className="text-sm text-muted-foreground">
              View spending trends and insights
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-primary">Subtracker</h1>
          <p className="text-sm text-muted-foreground">
            Subscription Management Made Simple
          </p>
        </div>
        {children}
      </div>
    </div>
  )
}

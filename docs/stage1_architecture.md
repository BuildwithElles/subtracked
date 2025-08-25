# Subtracker Stage 1 Architecture - Foundation & Core Infrastructure

## 1. File & Folder Structure

### Complete Directory Tree
```
subtracker/
├── .env.local                          # Environment variables
├── .env.example                        # Environment template
├── .gitignore                          # Git ignore rules
├── .eslintrc.json                      # ESLint configuration
├── .prettierrc                         # Prettier configuration
├── next.config.js                      # Next.js configuration
├── package.json                        # Dependencies and scripts
├── tailwind.config.js                  # Tailwind CSS configuration
├── tsconfig.json                       # TypeScript configuration
├── playwright.config.ts                # Playwright test configuration
├── middleware.ts                       # Next.js middleware for auth
├── README.md                           # Project documentation
│
├── app/                                # Next.js 14 App Router
│   ├── globals.css                     # Global styles with Tailwind
│   ├── layout.tsx                      # Root layout component
│   ├── loading.tsx                     # Global loading component
│   ├── error.tsx                       # Global error boundary
│   ├── not-found.tsx                   # 404 page
│   │
│   ├── (auth)/                         # Auth route group
│   │   ├── login/
│   │   │   └── page.tsx                # Login page
│   │   ├── register/
│   │   │   └── page.tsx                # Registration page
│   │   ├── forgot-password/
│   │   │   └── page.tsx                # Password reset
│   │   └── layout.tsx                  # Auth layout (centered forms)
│   │
│   ├── (dashboard)/                    # Protected dashboard routes
│   │   ├── dashboard/
│   │   │   ├── page.tsx                # Main dashboard
│   │   │   └── loading.tsx             # Dashboard loading
│   │   ├── subscriptions/
│   │   │   ├── page.tsx                # Subscriptions list
│   │   │   ├── new/
│   │   │   │   └── page.tsx            # Add subscription
│   │   │   └── [id]/
│   │   │       ├── page.tsx            # View subscription
│   │   │       └── edit/
│   │   │           └── page.tsx        # Edit subscription
│   │   ├── budget/
│   │   │   └── page.tsx                # Budget management
│   │   ├── settings/
│   │   │   └── page.tsx                # User settings
│   │   └── layout.tsx                  # Dashboard layout with nav
│   │
│   ├── onboarding/                     # User onboarding flow
│   │   ├── page.tsx                    # Onboarding start
│   │   ├── profile/
│   │   │   └── page.tsx                # Profile setup
│   │   ├── budget/
│   │   │   └── page.tsx                # Initial budget setup
│   │   ├── first-subscription/
│   │   │   └── page.tsx                # First subscription entry
│   │   └── complete/
│   │       └── page.tsx                # Onboarding completion
│   │
│   └── api/                            # API routes
│       ├── auth/
│       │   └── callback/
│       │       └── route.ts            # Supabase auth callback
│       ├── subscriptions/
│       │   ├── route.ts                # GET, POST subscriptions
│       │   └── [id]/
│       │       └── route.ts            # GET, PUT, DELETE subscription
│       ├── budget/
│       │   └── route.ts                # Budget CRUD operations
│       └── user/
│           └── route.ts                # User profile operations
│
├── components/                         # Reusable components
│   ├── ui/                            # shadcn/ui components
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── card.tsx
│   │   ├── badge.tsx
│   │   ├── dialog.tsx
│   │   ├── form.tsx
│   │   ├── select.tsx
│   │   ├── toast.tsx
│   │   ├── progress.tsx
│   │   └── ...                        # Other shadcn components
│   │
│   ├── auth/                          # Authentication components
│   │   ├── login-form.tsx
│   │   ├── register-form.tsx
│   │   ├── forgot-password-form.tsx
│   │   └── auth-guard.tsx
│   │
│   ├── dashboard/                     # Dashboard-specific components
│   │   ├── metric-card.tsx            # Key metric display cards
│   │   ├── budget-progress.tsx        # Budget visualization
│   │   ├── recent-subscriptions.tsx   # Recent activity
│   │   └── quick-actions.tsx          # Quick action buttons
│   │
│   ├── subscriptions/                 # Subscription components
│   │   ├── subscription-form.tsx      # Add/edit subscription form
│   │   ├── subscription-card.tsx      # Individual subscription display
│   │   ├── subscription-list.tsx      # List of subscriptions
│   │   └── category-badge.tsx         # Category display
│   │
│   ├── layout/                        # Layout components
│   │   ├── header.tsx                 # App header
│   │   ├── sidebar.tsx                # Navigation sidebar
│   │   ├── footer.tsx                 # App footer
│   │   └── navigation.tsx             # Navigation components
│   │
│   ├── onboarding/                    # Onboarding components
│   │   ├── welcome-step.tsx
│   │   ├── profile-step.tsx
│   │   ├── budget-step.tsx
│   │   ├── subscription-step.tsx
│   │   └── progress-indicator.tsx
│   │
│   └── common/                        # Common components
│       ├── loading-spinner.tsx
│       ├── error-boundary.tsx
│       ├── confirm-dialog.tsx
│       └── empty-state.tsx
│
├── hooks/                             # Custom React hooks
│   ├── use-auth.ts                    # Authentication hook
│   ├── use-subscriptions.ts           # Subscription management
│   ├── use-budget.ts                  # Budget operations
│   ├── use-local-storage.ts           # Local storage utility
│   ├── use-debounce.ts                # Debounce hook
│   └── use-toast.ts                   # Toast notifications
│
├── lib/                               # Utility libraries and configurations
│   ├── supabase/                      # Supabase configuration
│   │   ├── client.ts                  # Client-side Supabase client
│   │   ├── server.ts                  # Server-side Supabase client
│   │   ├── middleware.ts              # Auth middleware helpers
│   │   └── types.ts                   # Generated Supabase types
│   ├── validations/                   # Zod validation schemas
│   │   ├── auth.ts                    # Authentication schemas
│   │   ├── subscription.ts            # Subscription schemas
│   │   ├── budget.ts                  # Budget schemas
│   │   └── user.ts                    # User profile schemas
│   ├── utils.ts                       # General utility functions
│   ├── constants.ts                   # App constants
│   ├── formatters.ts                  # Data formatting functions
│   └── cn.ts                          # Tailwind class name utility
│
├── store/                             # State management
│   ├── auth-store.ts                  # Authentication state (Zustand)
│   ├── subscription-store.ts          # Subscription state
│   ├── budget-store.ts                # Budget state
│   └── ui-store.ts                    # UI state (modals, etc.)
│
├── types/                             # TypeScript type definitions
│   ├── database.ts                    # Database types
│   ├── subscription.ts                # Subscription types
│   ├── budget.ts                      # Budget types
│   ├── user.ts                        # User types
│   └── api.ts                         # API response types
│
├── tests/                             # Test files
│   ├── e2e/                          # End-to-end tests
│   │   ├── auth.spec.ts              # Authentication tests
│   │   ├── dashboard.spec.ts          # Dashboard tests
│   │   ├── subscriptions.spec.ts     # Subscription management tests
│   │   └── onboarding.spec.ts        # Onboarding flow tests
│   ├── fixtures/                      # Test data fixtures
│   │   ├── users.ts
│   │   ├── subscriptions.ts
│   │   └── budgets.ts
│   └── utils/                         # Test utilities
│       ├── setup.ts
│       ├── db-helpers.ts
│       └── auth-helpers.ts
│
├── public/                            # Static assets
│   ├── images/
│   │   ├── logo.svg
│   │   ├── hero.png
│   │   └── onboarding/
│   ├── icons/
│   │   └── subscription-categories/   # Category icons
│   └── favicon.ico
│
└── supabase/                          # Supabase configuration
    ├── config.toml                    # Supabase project config
    ├── migrations/                    # Database migrations
    │   ├── 20240101000000_initial_schema.sql
    │   ├── 20240101000001_create_subscriptions.sql
    │   ├── 20240101000002_create_budgets.sql
    │   └── 20240101000003_setup_rls.sql
    ├── seed.sql                       # Development seed data
    └── functions/                     # Edge functions (for Stage 2)
        └── README.md
```

### Naming Conventions
- **Files**: kebab-case (e.g., `subscription-form.tsx`)
- **Components**: PascalCase (e.g., `SubscriptionForm`)
- **Hooks**: camelCase starting with "use" (e.g., `useSubscriptions`)
- **Types**: PascalCase (e.g., `SubscriptionData`)
- **Constants**: SCREAMING_SNAKE_CASE (e.g., `SUBSCRIPTION_CATEGORIES`)

## 2. System Architecture

### Data Flow Diagram
```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   React Client  │    │   Next.js API    │    │    Supabase     │
│                 │    │     Routes       │    │   PostgreSQL    │
├─────────────────┤    ├──────────────────┤    ├─────────────────┤
│ • Components    │◄──►│ • /api/auth      │◄──►│ • users         │
│ • Hooks         │    │ • /api/subs      │    │ • subscriptions │
│ • Zustand Store │    │ • /api/budget    │    │ • budgets       │
│ • React Query   │    │ • Middleware     │    │ • categories    │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         ▲                       ▲                       ▲
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│  Supabase Auth  │    │   Row Level      │    │   Supabase      │
│                 │    │    Security      │    │   Client        │
│ • Authentication│    │                  │    │                 │
│ • Session Mgmt  │    │ • Data Isolation │    │ • Real-time     │
│ • Email Verify  │    │ • User Context   │    │ • Type Safety   │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### Component Interaction Patterns
```typescript
// Subscription Management Flow
User Input → SubscriptionForm → useSubscriptions Hook → API Route → Supabase → Database
                    ↓                    ↓                   ↓           ↓
              Form Validation → Zustand Store → Response → UI Update → Real-time Sync
```

## 3. Database Schema

### Core Tables with RLS Policies

```sql
-- Users table (extends Supabase auth.users)
CREATE TABLE public.users (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    monthly_budget DECIMAL(10,2) DEFAULT 0,
    currency TEXT DEFAULT 'USD' CHECK (currency IN ('USD', 'EUR', 'GBP', 'CAD', 'AUD')),
    timezone TEXT DEFAULT 'UTC',
    onboarding_completed BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Categories for subscription organization
CREATE TABLE public.categories (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    color TEXT DEFAULT '#6366f1', -- Tailwind indigo-500
    icon TEXT DEFAULT 'package', -- Lucide icon name
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, name)
);

-- Main subscriptions table
CREATE TABLE public.subscriptions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    description TEXT,
    cost DECIMAL(10,2) NOT NULL CHECK (cost > 0),
    currency TEXT DEFAULT 'USD' CHECK (currency IN ('USD', 'EUR', 'GBP', 'CAD', 'AUD')),
    billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('weekly', 'monthly', 'quarterly', 'yearly')),
    next_billing_date DATE NOT NULL,
    is_trial BOOLEAN DEFAULT false,
    trial_end_date DATE,
    website_url TEXT,
    logo_url TEXT,
    is_active BOOLEAN DEFAULT true,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Budget tracking table
CREATE TABLE public.budgets (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    year INTEGER NOT NULL CHECK (year >= 2024),
    monthly_limit DECIMAL(10,2) NOT NULL CHECK (monthly_limit > 0),
    current_spend DECIMAL(10,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, month, year)
);

-- Notifications table (for in-app notifications)
CREATE TABLE public.notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('trial_ending', 'budget_warning', 'upcoming_charge')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    related_subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX idx_subscriptions_next_billing ON public.subscriptions(next_billing_date) WHERE is_active = true;
CREATE INDEX idx_subscriptions_trial_end ON public.subscriptions(trial_end_date) WHERE is_trial = true;
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at);
CREATE INDEX idx_budgets_user_period ON public.budgets(user_id, year, month);

-- Row Level Security Policies
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Users can only access their own data
CREATE POLICY "Users can view own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.users
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Categories policies
CREATE POLICY "Users can manage own categories" ON public.categories
    FOR ALL USING (auth.uid() = user_id);

-- Subscriptions policies
CREATE POLICY "Users can manage own subscriptions" ON public.subscriptions
    FOR ALL USING (auth.uid() = user_id);

-- Budgets policies
CREATE POLICY "Users can manage own budgets" ON public.budgets
    FOR ALL USING (auth.uid() = user_id);

-- Notifications policies
CREATE POLICY "Users can manage own notifications" ON public.notifications
    FOR ALL USING (auth.uid() = user_id);

-- Database functions for common calculations
CREATE OR REPLACE FUNCTION calculate_monthly_cost(
    cost DECIMAL,
    billing_cycle TEXT
) RETURNS DECIMAL AS $$
BEGIN
    RETURN CASE billing_cycle
        WHEN 'weekly' THEN cost * 4.33
        WHEN 'monthly' THEN cost
        WHEN 'quarterly' THEN cost / 3
        WHEN 'yearly' THEN cost / 12
        ELSE cost
    END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Trigger to update updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at
    BEFORE UPDATE ON public.subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_budgets_updated_at
    BEFORE UPDATE ON public.budgets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### Default Categories Seeding
```sql
-- Insert default categories for new users
CREATE OR REPLACE FUNCTION create_default_categories(user_uuid UUID)
RETURNS VOID AS $$
BEGIN
    INSERT INTO public.categories (user_id, name, color, icon, is_default) VALUES
        (user_uuid, 'Entertainment', '#ef4444', 'play', true),
        (user_uuid, 'Productivity', '#3b82f6', 'zap', true),
        (user_uuid, 'Cloud Storage', '#10b981', 'cloud', true),
        (user_uuid, 'Music & Media', '#8b5cf6', 'music', true),
        (user_uuid, 'Development', '#f59e0b', 'code', true),
        (user_uuid, 'Communication', '#06b6d4', 'message-circle', true),
        (user_uuid, 'Health & Fitness', '#84cc16', 'heart', true),
        (user_uuid, 'Other', '#6b7280', 'package', true);
END;
$$ LANGUAGE plpgsql;
```

## 4. Environment Setup

### Environment Variables (.env.local)
```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Database URL for migrations (optional)
DATABASE_URL=your_database_connection_string

# Next.js Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_nextauth_secret

# Email Service (Resend) - for Stage 2
# RESEND_API_KEY=your_resend_api_key

# Error Tracking (Sentry) - for Stage 2
# NEXT_PUBLIC_SENTRY_DSN=your_sentry_dsn

# Development Settings
NODE_ENV=development
```

### Package.json
```json
{
  "name": "subtracker",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "type-check": "tsc --noEmit",
    "test": "playwright test",
    "test:ui": "playwright test --ui",
    "test:debug": "playwright test --debug",
    "db:migrate": "supabase db reset",
    "db:seed": "supabase db reset --seed",
    "db:types": "supabase gen types typescript --local > lib/supabase/types.ts",
    "prepare": "husky install"
  },
  "dependencies": {
    "@supabase/ssr": "^0.0.10",
    "@supabase/supabase-js": "^2.38.4",
    "@hookform/resolvers": "^3.3.2",
    "@radix-ui/react-dialog": "^1.0.5",
    "@radix-ui/react-dropdown-menu": "^2.0.6",
    "@radix-ui/react-label": "^2.0.2",
    "@radix-ui/react-progress": "^1.0.3",
    "@radix-ui/react-select": "^2.0.0",
    "@radix-ui/react-slot": "^1.0.2",
    "@radix-ui/react-toast": "^1.1.5",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.0.0",
    "date-fns": "^2.30.0",
    "lucide-react": "^0.294.0",
    "next": "14.0.4",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-hook-form": "^7.48.2",
    "tailwind-merge": "^2.1.0",
    "tailwindcss-animate": "^1.0.7",
    "zod": "^3.22.4",
    "zustand": "^4.4.7"
  },
  "devDependencies": {
    "@playwright/test": "^1.40.1",
    "@types/node": "^20.10.4",
    "@types/react": "^18.2.45",
    "@types/react-dom": "^18.2.18",
    "autoprefixer": "^10.4.16",
    "eslint": "^8.56.0",
    "eslint-config-next": "14.0.4",
    "husky": "^8.0.3",
    "postcss": "^8.4.32",
    "prettier": "^3.1.1",
    "supabase": "^1.123.4",
    "tailwindcss": "^3.3.6",
    "typescript": "^5.3.3"
  }
}
```

### Next.js Configuration (next.config.js)
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  async redirects() {
    return [
      {
        source: '/',
        destination: '/dashboard',
        permanent: false,
      },
    ];
  },
};

module.exports = nextConfig;
```

### Tailwind Configuration (tailwind.config.js)
```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: 0 },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: 0 },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
```

## 5. Authentication Flow

### Supabase Client Configuration

#### lib/supabase/client.ts
```typescript
import { createBrowserClient } from '@supabase/ssr';
import type { Database } from './types';

export const createClient = () =>
  createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
```

#### lib/supabase/server.ts
```typescript
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from './types';

export const createClient = () => {
  const cookieStore = cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value, ...options });
          } catch (error) {
            // Handle cookie errors in server components
          }
        },
        remove(name: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value: '', ...options });
          } catch (error) {
            // Handle cookie errors in server components
          }
        },
      },
    }
  );
};
```

### Authentication Middleware (middleware.ts)
```typescript
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({ name, value: '', ...options });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  // Define protected routes
  const protectedRoutes = ['/dashboard', '/subscriptions', '/budget', '/settings'];
  const authRoutes = ['/login', '/register', '/forgot-password'];
  const isProtectedRoute = protectedRoutes.some(route => 
    request.nextUrl.pathname.startsWith(route)
  );
  const isAuthRoute = authRoutes.some(route => 
    request.nextUrl.pathname.startsWith(route)
  );

  // Redirect unauthenticated users to login
  if (isProtectedRoute && !user) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Redirect authenticated users away from auth pages
  if (isAuthRoute && user) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  
# 🧩 Component Guide

## Layout Components

### Sidebar
**Location**: `/src/app/components/layout/Sidebar.tsx`

Desktop navigation with:
- Logo and branding
- 7 menu items (8 for admin)
- Active state highlighting
- Icons from lucide-react
- Sticky positioning

**Usage**:
```tsx
<Sidebar userRole="admin" />
```

### MobileSidebar
**Location**: `/src/app/components/layout/MobileSidebar.tsx`

Mobile drawer navigation:
- Slide-in animation
- Backdrop overlay
- Close on outside click
- RTL/LTR support

**Usage**:
```tsx
<MobileSidebar 
  isOpen={isOpen} 
  onClose={() => setIsOpen(false)} 
  userRole="admin" 
/>
```

### Topbar
**Location**: `/src/app/components/layout/Topbar.tsx`

Top navigation bar with:
- Meter selector dropdown
- Date range filter
- Language toggle
- Notifications dropdown
- User menu

**Usage**:
```tsx
<Topbar />
```

---

## UI Components

### StatCard
**Location**: `/src/app/components/ui/StatCard.tsx`

KPI metric card with icon, value, and optional trend.

**Props**:
- `title`: Card title
- `value`: Main metric value
- `unit`: Optional unit (e.g., "kWh")
- `icon`: Lucide icon component
- `trend`: Optional trend object with value, label, isPositive
- `iconColor`: Optional icon background color

**Usage**:
```tsx
<StatCard
  title="Today's Consumption"
  value="18.5"
  unit="kWh"
  icon={Zap}
  iconColor="#1E88E5"
  trend={{ value: 5, label: "vs yesterday", isPositive: false }}
/>
```

### Badge
**Location**: `/src/app/components/ui/Badge.tsx`

Colored status indicator.

**Props**:
- `variant`: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'secondary'
- `children`: Badge content

**Usage**:
```tsx
<Badge variant="success">Active</Badge>
<Badge variant="danger">High Usage</Badge>
```

### EmptyState
**Location**: `/src/app/components/ui/EmptyState.tsx`

No-data placeholder with CTA.

**Props**:
- `icon`: Lucide icon component
- `title`: Main message
- `description`: Optional secondary message
- `action`: Optional button object with label and onClick

**Usage**:
```tsx
<EmptyState
  icon={FileText}
  title="No data available"
  description="Start by importing your consumption data"
  action={{
    label: "Import CSV",
    onClick: () => handleImport()
  }}
/>
```

### LoadingSkeleton
**Location**: `/src/app/components/ui/LoadingSkeleton.tsx`

Shimmer loading placeholder.

**Props**:
- `variant`: 'card' | 'text' | 'circle' | 'chart'
- `className`: Optional Tailwind classes

**Usage**:
```tsx
<LoadingSkeleton variant="card" />
<StatCardSkeleton />
```

### Toast
**Location**: `/src/app/components/ui/Toast.tsx`

Notification popup.

**Props**:
- `message`: Notification text
- `type`: 'success' | 'error' | 'warning' | 'info'
- `duration`: Auto-close duration (ms)
- `onClose`: Close callback

**Usage**:
```tsx
<Toast
  message="Settings saved successfully"
  type="success"
  duration={3000}
  onClose={() => setShowToast(false)}
/>
```

---

## Context & Hooks

### LanguageContext
**Location**: `/src/app/contexts/LanguageContext.tsx`

Global language state management.

**Hook**: `useLanguage()`

**Returns**:
- `language`: Current language ('ar' | 'fr')
- `setLanguage`: Function to change language
- `t`: Translation function
- `isRTL`: Boolean for RTL direction

**Usage**:
```tsx
const { t, language, setLanguage, isRTL } = useLanguage();

<h1>{t('dashboard')}</h1>
<button onClick={() => setLanguage('fr')}>Switch to French</button>
```

---

## Utilities

### cn (classnames)
**Location**: `/src/app/lib/utils.ts`

Merge Tailwind classes with clsx and tailwind-merge.

**Usage**:
```tsx
<div className={cn(
  'base-class',
  isActive && 'active-class',
  className
)}>
```

### formatNumber
Format number with thousands separator.

**Usage**:
```tsx
formatNumber(1234.56, 2) // "1,234.56"
```

### formatCurrency
Format amount in DA currency.

**Usage**:
```tsx
formatCurrency(8245.5) // "8,245.50 DA"
```

### formatDate
Format date in Arabic locale.

**Usage**:
```tsx
formatDate(new Date()) // "23/02/2026"
```

---

## Layouts

### MainLayout
**Location**: `/src/app/layouts/MainLayout.tsx`

Authenticated app layout with sidebar and topbar.

**Features**:
- Desktop: Full sidebar + topbar
- Mobile: Hamburger + mobile sidebar
- Outlet for nested routes

### AuthLayout
**Location**: `/src/app/layouts/AuthLayout.tsx`

Simple centered layout for auth pages.

---

## Page Components

### Dashboard
**Route**: `/`

Main dashboard with KPIs, charts, tips, and alerts.

### Consumption
**Route**: `/consumption`

Daily/Monthly consumption tracking with tabs and charts.

### Bill
**Route**: `/bill`

Bill estimation with tier breakdown and summary.

### Comparison
**Route**: `/comparison`

Month-to-month comparison with delta metrics.

### Tips
**Route**: `/tips`

Energy-saving tips with categories and progress tracking.

### Admin
**Route**: `/admin`

Admin panel with Users, Tariffs, and Import tabs.

### Settings
**Route**: `/settings`

User settings for Profile, Password, Language, and Theme.

### Login
**Route**: `/login`

Login form with email/password.

### Register
**Route**: `/register`

Registration form with validation.

### ForgotPassword
**Route**: `/forgot-password`

Password reset flow with success state.

### NotFound
**Route**: `*`

404 error page with navigation.

---

## Styling Guide

### Color Classes
```css
/* Primary */
bg-[#1E88E5] text-[#1E88E5]

/* Accent (Green) */
bg-[#2E7D32] text-[#2E7D32]

/* Warning */
bg-[#F9A825] text-[#F9A825]

/* Danger */
bg-[#D32F2F] text-[#D32F2F]

/* Background */
bg-[#F6F8FB]

/* Text */
text-[#1F2937] text-[#6B7280]
```

### Common Patterns
```tsx
// Card
className="bg-white rounded-xl shadow-sm border border-gray-100 p-6"

// Button Primary
className="px-4 py-2 bg-[#1E88E5] text-white rounded-lg hover:bg-[#1565C0]"

// Button Secondary
className="px-4 py-2 bg-white border border-gray-200 text-[#1F2937] rounded-lg hover:bg-gray-50"

// Input
className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E88E5]"
```

### Responsive Breakpoints
```tsx
// Mobile first
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4"

// Desktop specific
className="hidden lg:block"

// Mobile specific
className="lg:hidden"
```

---

## Best Practices

### Component Structure
1. Import statements
2. Props interface
3. Component function
4. JSX return

### State Management
- Use `useState` for local state
- Use `useLanguage` for i18n
- Props for component communication

### Styling
- Utility-first with Tailwind
- Use `cn()` for conditional classes
- Consistent spacing (4, 6, 8, 12, 16, 24)

### Accessibility
- Semantic HTML elements
- Button for clickable items
- Labels for form inputs
- Alt text for images

### Performance
- Avoid inline functions in JSX where possible
- Use `key` prop in lists
- Lazy load heavy components (future)

---

## File Naming

- **Components**: PascalCase (e.g., `StatCard.tsx`)
- **Pages**: PascalCase (e.g., `Dashboard.tsx`)
- **Utilities**: camelCase (e.g., `utils.ts`)
- **Contexts**: PascalCase with "Context" suffix
- **Hooks**: camelCase with "use" prefix (e.g., `useLanguage`)

---

## Import Paths

```tsx
// Components
import { StatCard } from '../components/ui/StatCard';
import { Sidebar } from '../components/layout/Sidebar';

// Contexts
import { useLanguage } from '../contexts/LanguageContext';

// Utils
import { cn, formatCurrency } from '../lib/utils';

// Icons
import { Zap, Bell } from 'lucide-react';

// Router
import { Link, useNavigate } from 'react-router';
```

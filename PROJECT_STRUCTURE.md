# Electricity Consumption Tracking Platform - Sonelgaz Médéa

## 🎯 Project Overview

A comprehensive, bilingual (Arabic RTL / French LTR) web application for tracking and managing electricity consumption with professional dashboard UI. Built for Sonelgaz - Direction de Distribution Wilaya de Médéa.

## 🏗️ Architecture

### Core Features
- ✅ Full Arabic (RTL) and French (LTR) language support
- ✅ Responsive design (Desktop 1440px / Mobile 390px)
- ✅ Professional dashboard with real-time metrics
- ✅ Consumption tracking (Daily/Monthly views)
- ✅ Bill estimation with tier breakdown
- ✅ Month-to-month comparison
- ✅ Energy-saving tips system
- ✅ Admin panel (Users, Tariffs, Import, Activity Log)
- ✅ User settings and preferences
- ✅ Account linking with meter number
- ✅ Complete UI states (empty, loading, error, success)
- ✅ Official Sonelgaz branding integration

### Sonelgaz Branding
- Primary Blue: #008AC9
- Accent Green: #00A651
- Warning: #F9A825
- Danger: #D32F2F
- Background: #F6F8FB
- Official Sonelgaz logo integrated across all screens

### Typography
- Primary Font: Cairo / Tajawal (Arabic)
- Fallback: Inter
- Consistent spacing: 16px grid
- Rounded corners: 12px (--radius: 0.75rem)

## 📁 File Structure

```
/src/app/
├── components/
│   ├── branding/
│   │   └── SonelgazLogo.tsx     # Official logo component
│   ├── layout/
│   │   ├── Sidebar.tsx          # Desktop navigation
│   │   ├── MobileSidebar.tsx    # Mobile navigation
│   │   └── Topbar.tsx           # Top bar with filters
│   └── ui/
│       ├── Badge.tsx            # Status badges
│       ├── StatCard.tsx         # KPI cards
│       ├── EmptyState.tsx       # No data states
│       ├── LoadingSkeleton.tsx  # Loading states
│       ├── StateMessages.tsx    # Success/Error messages
│       └── Toast.tsx            # Notifications
├── pages/
│   ├── Login.tsx                # Authentication
│   ├── Register.tsx             # Account creation
│   ├── ForgotPassword.tsx       # Password recovery
│   ├── LinkMeterAccount.tsx     # Link meter after first login
│   ├── Dashboard.tsx            # Main dashboard
│   ├── Consumption.tsx          # Daily/Monthly consumption
│   ├── Bill.tsx                 # Bill estimation
│   ├── Comparison.tsx           # Month-to-month comparison
│   ├── Tips.tsx                 # Energy-saving tips
│   ├── Admin.tsx                # Admin panel (4 tabs)
│   ├── Settings.tsx             # User settings
│   ├── PFEChecklist.tsx         # Requirements checklist
│   └── NotFound.tsx             # 404 page
├── contexts/
│   └── LanguageContext.tsx      # Arabic/French i18n
├── i18n/
│   └── translations.ts          # Translation strings
└── routes.tsx                   # React Router config
```

## 🎨 Design System

### Components
- **StatCard**: KPI metrics with icons, values, and trends
- **Badge**: Colored status indicators
- **EmptyState**: Placeholder for missing data
- **LoadingSkeleton**: Shimmer loading states
- **StateMessages**: Success/Error messages
- **Toast**: Success/Error notifications

### Layouts
- **MainLayout**: Sidebar + Topbar + Content
- **AuthLayout**: Centered auth forms

## 🌐 Internationalization (i18n)

The app supports Arabic (RTL) and French (LTR) with:
- Dynamic text direction
- Translated UI labels
- Date/Number formatting
- Language toggle in settings

### Usage
```tsx
const { t, language, setLanguage, isRTL } = useLanguage();
```

## 📊 Mock Data

All screens use realistic mock data:
- kWh consumption values
- DA (Algerian Dinar) currency
- Dates in DD/MM/YYYY format
- Percentage trends
- Tariff tiers (3 levels)

## 🚀 Routing

- `/` - Dashboard
- `/consumption` - Consumption tracking
- `/bill` - Bill estimation
- `/comparison` - Month comparison
- `/tips` - Energy tips
- `/admin` - Admin panel
- `/settings` - User settings
- `/login` - Login page
- `/register` - Registration
- `/forgot-password` - Password reset

## 📱 Responsive Behavior

### Desktop (≥1024px)
- Full sidebar visible
- Topbar with all filters
- Multi-column layouts

### Mobile (<1024px)
- Hamburger menu
- Collapsible sidebar
- Single-column layouts
- Touch-optimized spacing

## 🎯 Key Screens

### Dashboard
- 4 KPI cards (Today, Month, Bill, Average)
- 30-day line chart
- Bill summary with tier breakdown
- Smart tips panel
- Alerts panel

### Consumption
- Tabs: Daily / Monthly
- Date range filters
- Line/Bar charts
- Data tables with trends
- Export functionality

### Bill Estimation
- Month selector
- Tier accordion with details
- Total summary card
- PDF download (UI only)

### Comparison
- Dual month selector
- Delta metrics (kWh, %, DA)
- Side-by-side bar chart
- Insights panel

### Tips
- Category filters
- Progress tracking
- Mark as done toggles
- Impact indicators (High/Medium/Low)

### Admin
- Users management table
- Tariff configuration cards
- CSV import dropzone
- Role-based access
- Activity log

## 🔧 Technologies

- React 18
- TypeScript
- React Router 7
- Recharts (charts)
- Lucide React (icons)
- Tailwind CSS v4
- Motion (animations)

## 🎨 Styling

- Utility-first with Tailwind CSS
- Custom color system in theme.css
- Responsive breakpoints
- Soft shadows and gradients
- Smooth transitions

## 📝 Notes

- All data is mocked (no backend required)
- Language persists in localStorage
- User role defaults to "admin" (shows admin menu)
- Charts use Recharts with custom styling
- RTL/LTR fully supported in all components
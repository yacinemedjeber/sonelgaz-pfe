# ⚡ Quick Start Guide

## 🌐 Language Toggle
- Default: **Arabic (RTL)**
- Toggle: Top-right corner or Settings page
- Switch to: **French (LTR)**

## 🔐 Authentication
Navigate to `/login` to access:
- **Login**: Email + Password
- **Register**: Create new account (`/register`)
- **Forgot Password**: Reset flow (`/forgot-password`)

*Note: Auth is UI-only. Any credentials will work.*

## 📍 Main Routes

| Route | Description |
|-------|-------------|
| `/` | Dashboard with KPIs and charts |
| `/consumption` | Daily/Monthly consumption views |
| `/bill` | Bill estimation with tier breakdown |
| `/comparison` | Compare two months |
| `/tips` | Energy-saving tips (10 tips) |
| `/admin` | Admin panel (Users, Tariffs, Import) |
| `/settings` | Profile, Password, Language, Theme |

## 📊 Features

### Dashboard
- **4 KPI Cards**: Today's kWh, Monthly kWh, Bill estimate, Daily average
- **Line Chart**: 30 days of consumption data
- **Bill Summary**: Tier breakdown (3 tiers)
- **Tips Panel**: 3 quick energy tips
- **Alerts**: Notifications (e.g., "+18% this week")

### Consumption Page
- **Tabs**: Daily / Monthly
- **Daily View**: 8 days of data with trends
- **Monthly View**: 12 months bar chart + table
- **Export**: Download button (UI only)
- **Empty State**: Click "Import CSV" to toggle data

### Bill Page
- **Month Selector**: Choose month
- **Tier Accordion**: 3 expandable tiers with details
- **Summary Card**: Total kWh and estimated DA
- **Actions**: Save estimate, Download PDF (UI only)

### Comparison Page
- **Dual Selectors**: Month A vs Month B
- **Delta Cards**: ΔkWh, Δ%, ΔBill
- **Bar Chart**: Side-by-side comparison
- **Insights**: Possible causes for changes

### Tips Page
- **Categories**: 6 filters (All, Lighting, AC, Kitchen, Standby, Appliances)
- **10 Tips**: With impact levels (High/Medium/Low)
- **Progress Tracker**: % completion
- **Mark as Done**: Toggle completion

### Admin Page
- **Users Tab**: Search, table, role badges
- **Tariffs Tab**: 3 tier cards with prices
- **Import Tab**: CSV dropzone + preview table

### Settings Page
- **Profile**: Name, Email, Phone
- **Password**: Change password form
- **Language**: Arabic ⇄ French toggle
- **Theme**: Light / Dark mode (UI only)

## 🎨 Design Features

### Colors
- Blue (#1E88E5) - Primary actions
- Green (#2E7D32) - Success, positive trends
- Yellow (#F9A825) - Warnings
- Red (#D32F2F) - Errors, negative trends

### Typography
- **Fonts**: Cairo/Tajawal (Arabic), Inter (fallback)
- **Spacing**: 16px grid system
- **Corners**: 12px border-radius

### Responsive
- **Desktop** (≥1024px): Full sidebar + topbar
- **Mobile** (<1024px): Hamburger menu + mobile sidebar

## 🔄 RTL/LTR Support
- Arabic: Right-to-left layout
- French: Left-to-right layout
- Icons and spacing adapt automatically

## 📱 Mobile Navigation
1. Tap hamburger menu (top-left)
2. Sidebar slides in from left/right
3. Tap outside or X to close

## 💡 Mock Data
All data is static/mocked:
- kWh values: Realistic consumption
- Currency: Algerian Dinar (DA)
- Dates: February 2026
- User: "Ahmed Khaled" / "أحمد خالد"

## 🚀 Getting Started
1. Navigate to `/login`
2. Enter any email/password
3. Explore the dashboard
4. Toggle language (AR ⇄ FR)
5. Test all pages via sidebar

## 📌 Pro Tips
- Admin role shows Admin menu item
- Empty state in Consumption toggles data
- Tips can be marked as completed
- All forms are UI-only (no backend)
- Language preference persists

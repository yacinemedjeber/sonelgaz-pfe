# Unified Electricity & Gas Billing System

## Overview
The Sonelgaz platform now supports **unified bill calculation** for both electricity and gas services with identical UI/UX structure.

## Key Features

### 1. Service Switcher (Top Bar)
- Located in the main navigation topbar
- Toggle between Electricity (⚡ كهرباء) and Gas (🔥 غاز)
- Instantly updates all bill calculations, tariffs, and units across the platform

### 2. Unified Bill Page (`/src/app/pages/Bill.tsx`)
- **Same layout** for both services
- **Same components**: month selector, tier breakdown, summary, disclaimer
- **Dynamic elements**:
  - Service badge (blue for electricity, orange for gas)
  - Unit labels (kWh for electricity, m³ for gas)
  - Tariff values (service-specific pricing tiers)

### 3. Billing Structure
Both services share:
- ✅ Consumption tiers (3 levels)
- ✅ Fixed fees
- ✅ Tax calculation (19% VAT)
- ✅ Accordion tier breakdown
- ✅ Payment information
- ✅ Estimate disclaimer

### 4. Tariff Management (`/src/app/lib/tariffs.ts`)

#### Electricity Tariffs
```typescript
Tier 1: 0-125 kWh @ 1.779 DA/kWh
Tier 2: 125-250 kWh @ 4.179 DA/kWh
Tier 3: 250+ kWh @ 5.597 DA/kWh
Fixed Fee: 135 DA
```

#### Gas Tariffs
```typescript
Tier 1: 0-50 m³ @ 2.5 DA/m³
Tier 2: 50-150 m³ @ 3.8 DA/m³
Tier 3: 150+ m³ @ 4.9 DA/m³
Fixed Fee: 90 DA
```

### 5. Admin Tariff Editor (`/src/app/pages/Admin.tsx`)
- **Same UI** for managing both service tariffs
- Service context automatically loads correct tariff values
- Edit tariffs using the same card-based interface
- Real-time preview when switching services

## Implementation Details

### Service Context (`/src/app/contexts/ServiceContext.tsx`)
Manages the global service type state:
- `serviceType`: 'electricity' | 'gas'
- `setServiceType()`: Toggle between services
- `getUnit()`: Returns 'kWh' or 'm³'
- `getUnitAr()`: Returns Arabic unit labels

### Service Selector Component (`/src/app/components/ui/ServiceSelector.tsx`)
- Compact toggle switch with icons
- Visual feedback (active state highlighting)
- Used in topbar for global service switching

### Translation Keys
Added bilingual support:
- `electricity` / `electricityBill`
- `gas` / `gasBill`
- `service`
- `pricePerUnit` (generic, replaces `pricePerKWh`)
- `estimateDisclaimer`
- `fixedFee` / `tax`

## User Experience

### Client Flow
1. User logs in → sees default service (electricity)
2. Clicks service toggle in topbar → switches to gas
3. Navigates to Bill page → sees gas tariffs and m³ units
4. Switches back to electricity → same UI, different values

### Admin Flow
1. Admin opens Tariffs tab
2. Service selector shows current service tariffs
3. Edits tariff values → changes apply to selected service only
4. Switches service → different tariff set loads instantly

## Benefits
✅ **Code reusability**: One bill component serves both services  
✅ **Consistent UX**: Users familiar with electricity bills understand gas bills instantly  
✅ **Maintainability**: Update bill logic once, applies to both services  
✅ **Scalability**: Easy to add new services (e.g., water) in the future  
✅ **Branding**: Sonelgaz manages multiple utilities with one cohesive interface

## File Changes
- ✅ Created `/src/app/contexts/ServiceContext.tsx`
- ✅ Created `/src/app/components/ui/ServiceSelector.tsx`
- ✅ Created `/src/app/lib/tariffs.ts`
- ✅ Updated `/src/app/pages/Bill.tsx` (unified structure)
- ✅ Updated `/src/app/pages/Admin.tsx` (dynamic tariffs)
- ✅ Updated `/src/app/components/layout/Topbar.tsx` (added service selector)
- ✅ Updated `/src/app/i18n/translations.ts` (new keys)
- ✅ Updated `/src/app/App.tsx` (added ServiceProvider)

---

**Note**: The platform maintains Sonelgaz branding (#008AC9 blue, #00A651 green), Arabic RTL-first design, and full responsive support across all service types.

# Visual UI Reference: Electricity vs Gas

## 🎨 Component Variations

### Service Selector (Topbar)
```
┌─────────────────────────────────────┐
│ [⚡ Electricity] [ Gas 🔥]         │  ← Inactive state
│ [ Electricity ⚡] [🔥 Gas]         │  ← Active state (Gas selected)
└─────────────────────────────────────┘
```

### Dashboard KPI Cards

**Electricity Mode:**
```
┌────────────────────┐  ┌────────────────────┐
│ ⚡ Today           │  │ 📈 This Month      │
│ 18.5 kWh          │  │ 487.3 kWh          │
│                    │  │ +12.5% vs last     │
└────────────────────┘  └────────────────────┘
```

**Gas Mode:**
```
┌────────────────────┐  ┌────────────────────┐
│ 🔥 Today           │  │ 📈 This Month      │
│ 4.9 m³            │  │ 129.5 m³           │
│                    │  │ +12.5% vs last     │
└────────────────────┘  └────────────────────┘
```

### Bill Page Header

**Electricity:**
```
┌──────────────────────────────────────────┐
│ Estimation de facture    [⚡ Electricity] │
│ Details et estimation...                  │
└──────────────────────────────────────────┘
```

**Gas:**
```
┌──────────────────────────────────────────┐
│ Estimation de facture    [🔥 Gas]        │
│ Details et estimation...                  │
└──────────────────────────────────────────┘
```

### Tier Breakdown (Accordion)

**Electricity:**
```
┌─────────────────────────────────────────┐
│ │ Tranche 1                    1,687 DA │
│ │ 0 - 125 kWh                           │
│ ▼                                        │
│   Range: 0 - 125 kWh                    │
│   Consumption: 125 kWh                  │
│   Price/unit: 1.779 DA                  │
│   Subtotal: 223.88 DA                   │
└─────────────────────────────────────────┘
```

**Gas:**
```
┌─────────────────────────────────────────┐
│ │ Tranche 1                      125 DA │
│ │ 0 - 50 m³                             │
│ ▼                                        │
│   Range: 0 - 50 m³                      │
│   Consumption: 50 m³                    │
│   Price/unit: 2.500 DA                  │
│   Subtotal: 125.00 DA                   │
└─────────────────────────────────────────┘
```

### Tips Categories

**Electricity:**
```
[💡 All] [💡 Lighting] [🌀 AC/Heating] [🍽️ Kitchen] [🔌 Standby]
```

**Gas:**
```
[🔥 All] [⚠️ Leaks] [🍳 Cooking] [🔥 Heating] [💧 Water Heater] [⚠️ Safety]
```

### Tips Cards

**Electricity Example:**
```
┌────────────────────────────────────────┐
│ ⭕ Replace bulbs with LED              │
│    LED consume 80% less energy         │
│                        [HIGH IMPACT] ← │
└────────────────────────────────────────┘
```

**Gas Example:**
```
┌────────────────────────────────────────┐
│ ⭕ Check for leaks regularly           │
│    Small leak can waste 30% of gas     │
│                        [HIGH IMPACT] ← │
└────────────────────────────────────────┘
```

### Consumption Chart

**Electricity:**
```
  kWh
  25 ┤                              ╭─╮
  20 ┤                          ╭──╯  ╰╮
  15 ┤                  ╭──────╯      ╰─╮
  10 ┤          ╭──────╯                ╰──
   5 ┤──────────╯
     └────────────────────────────────────
      Jan  Feb  Mar  Apr  May  Jun  Jul
```

**Gas:**
```
  m³
   6 ┤                              ╭─╮
   5 ┤                          ╭──╯  ╰╮
   4 ┤                  ╭──────╯      ╰─╮
   3 ┤          ╭──────╯                ╰──
   2 ┤──────────╯
     └────────────────────────────────────
      Jan  Feb  Mar  Apr  May  Jun  Jul
```

### Admin Tariffs Display

**Electricity:**
```
┌──────────────────────┐
│ Tranche 1            │
│ Range: 0-125 kWh     │
│ Price: 1.779 DA      │
│            [Edit ✏️]  │
└──────────────────────┘
```

**Gas:**
```
┌──────────────────────┐
│ Tranche 1            │
│ Range: 0-50 m³       │
│ Price: 2.500 DA      │
│            [Edit ✏️]  │
└──────────────────────┘
```

---

## 🎯 Color Coding

### Electricity Theme
- Primary: `#1E88E5` (Blue)
- Badge: `bg-blue-100 text-[#1E88E5]`
- Icon: `⚡ Zap`

### Gas Theme
- Primary: `#F57C00` (Orange)
- Badge: `bg-orange-100 text-[#F57C00]`
- Icon: `🔥 Flame`

### Common (Both)
- Success: `#2E7D32` (Green)
- Warning: `#F9A825` (Yellow)
- Error: `#D32F2F` (Red)
- Background: `#F6F8FB`
- Border: `#E5E7EB`

---

## 📐 Layout Structure

### Page Header (All Pages)
```
┌────────────────────────────────────────────┐
│ Title                     [Service Badge]   │
│ Subtitle                  [🔥 Gas]          │
└────────────────────────────────────────────┘
```

### Bill Summary Sidebar
```
┌─────────────────────────┐
│  📄 Summary             │
│  February 2026          │
│  ─────────────────────  │
│  Total Consumption:     │
│  487.3 kWh              │ ← Changes to m³
│  ─────────────────────  │
│  Estimated Total:       │
│  8,245.50 DA            │
└─────────────────────────┘
```

### Disclaimer (Bottom of Bill)
```
┌────────────────────────────────────────────┐
│ ⚠️ This is an estimate and not a payment  │
│    document                                 │
└────────────────────────────────────────────┘
```

---

## 🌍 RTL vs LTR Example

### Arabic (RTL)
```
┌────────────────────────────────────────────┐
│             [غاز 🔥]        تقدير الفاتورة │
│             تفاصيل وتقدير الفاتورة الشهرية  │
└────────────────────────────────────────────┘
```

### French (LTR)
```
┌────────────────────────────────────────────┐
│ Estimation de facture    [🔥 Gaz]          │
│ Détails et estimation de votre facture     │
└────────────────────────────────────────────┘
```

---

## 📱 Mobile Adaptation

### Service Selector (Mobile)
```
┌────────────────────┐
│ ⚡ Electricity     │  ← Full width buttons
├────────────────────┤
│ 🔥 Gas             │  ← stacked vertically
└────────────────────┘
```

### KPI Cards (Mobile)
```
┌───────────────────┐
│ ⚡ Today          │
│ 18.5 kWh         │
└───────────────────┘
┌───────────────────┐
│ 📈 This Month     │
│ 487.3 kWh        │
│ +12.5%           │
└───────────────────┘
```

---

## ✅ Consistency Checklist

### Every Page Must Have:
- [x] Service badge or icon
- [x] Correct unit (kWh / m³)
- [x] Service-specific data
- [x] RTL/LTR support
- [x] Responsive layout
- [x] Sonelgaz branding
- [x] Arabic + French labels

### Every Form Must Have:
- [x] Service context awareness
- [x] Unit validation
- [x] Localized error messages
- [x] Proper number formatting
- [x] DA currency symbol

### Every Chart Must Show:
- [x] Correct axis labels (kWh/m³)
- [x] Appropriate scale
- [x] Service-themed colors
- [x] Tooltip with unit
- [x] Legend if needed

---

**Visual Reference Version**: 1.0  
**Compatibility**: Desktop (1440px) & Mobile (390px)  
**Language Support**: Arabic (RTL) & French (LTR)

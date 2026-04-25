Update the Sonelgaz web application with a new page that allows customers to manually calculate their bill based on meter readings.

IMPORTANT:
- Billing cycle in Algeria is every 90 days.
- Update any existing information in the project to reflect that billing period is 90 days.
- Remove any previous assumption about monthly billing if it exists.
- Keep 4 tranches system.
- Keep tariff 54M (Household).

1) ADD NEW PAGE
Page name:
Arabic: حساب الفاتورة بالبيان
French: Calcul de facture par relevé

2) PAGE PURPOSE
Allow the customer to calculate their bill by entering:
- Previous reading (from last invoice or website)
- Current reading (from the physical meter)

3) INPUT FIELDS

Section title:
Arabic: إدخال بيانات العداد
French: Saisie des relevés

Fields:
- Previous Reading
  Arabic: البيان السابق
  French: Ancien relevé
  Type: Number
  Required

- Current Reading
  Arabic: البيان الجديد
  French: Nouveau relevé
  Type: Number
  Required

- Billing Period (Auto-filled)
  Arabic: دورة الفوترة (90 يوم)
  French: Période de facturation (90 jours)
  Non-editable label

Validation rules:
- Current reading must be greater than previous reading
- Show error if invalid:
  "البيان الجديد يجب أن يكون أكبر من البيان السابق"

4) CALCULATION LOGIC (UI level)
After clicking:
Button: احسب الفاتورة / Calculer

System calculates:
Consumption = Current Reading - Previous Reading

Then apply 4 tranches tariff system (54M – Household).

5) RESULTS SECTION

Display:
- Total Consumption (kWh or m³)
- Breakdown by 4 tranches
- Total Estimated Amount (DA)
- Tariff label:
  التعريفة: 54M (منزلي)

Add info note:
"الفاتورة تصدر كل 90 يوم حسب نظام الفوترة المعتمد في الجزائر"

6) UX REQUIREMENTS
- Show loading state while calculating
- Show error state if fields empty
- Show success state with animated result
- Allow user to:
  - Save estimation
  - Download PDF (UI only)
  - Compare with previous cycle

7) RESPONSIVE DESIGN
Provide:
- Desktop version (1440px)
- Mobile version (390px)

8) ADMIN UPDATE
Ensure Admin tariff configuration still controls 4 tranches used in this calculation.

Maintain:
- Sonelgaz branding
- Arabic RTL primary
- Clean professional layout
- Consistent design system
Update the Sonelgaz web application with the following changes:

1) REGISTER PAGE – Add NIN (18 digits mandatory)

- Add a required input field under personal information:
  Arabic label: رقم التعريف الوطني (NIN)
  French label: Numéro d’Identification Nationale
- Field rules:
  • Must be exactly 18 digits
  • Numbers only
  • Cannot contain letters or symbols
- Placeholder example:
  18xxxxxxxxxxxxxxxx
- Validation states:
  • Error if less than 18 digits
  • Error if more than 18 digits
  • Error if contains non-numeric characters
  • Success state when exactly 18 digits are entered
- Show inline error message in Arabic:
  "يجب أن يتكون رقم التعريف الوطني من 18 رقمًا"
- Maintain RTL layout for Arabic.

2) NEW PAGE – Identity Approval by National ID Card

Create a new page called:
  Arabic: طلب المصادقة على الحساب
  French: Vérification du compte

Page content:
- Step indicator (Step 1 of 2: Upload ID / Step 2 of 2: Review)
- Upload section:
  • Upload front side of National ID card
  • Upload back side of National ID card
  • Camera-style upload area (mobile friendly)
  • Drag & drop support for desktop
- Show preview thumbnails after upload
- Add checkbox:
  "أوافق على استخدام بطاقتي الوطنية للتحقق من الهوية"
- Submit button:
  "إرسال للمصادقة"
- After submission show status:
  "حالة الحساب: قيد المراجعة"
- Add status badge visible in Profile: Pending / Approved / Rejected

3) BILL PAGE – Add Tariff 54M (Household)

- On Bill / Facture page, display clearly:
  Arabic: التعريفة: 54M (منزلي)
  French: Tarif: 54M (Résidentiel / Ménage)
- Add tooltip explanation:
  "تعريفة 54M مخصصة للاستهلاك المنزلي"
- Keep the 4 tranches calculation unchanged.
- Display tariff label in:
  • Bill summary
  • PDF preview modal (UI only)
  • Bill breakdown header

Ensure:
- Consistent Sonelgaz branding
- RTL for Arabic
- Proper error, loading, and success states
- Desktop and mobile responsive frames
# Bill Easierzz — Plain-Word Test Checklist

1. **Landing & Language Toggle**
   - Tap `தமிழ்` in the top header. Confirm headings, buttons, and sample calculation switch to Tamil. Tap `English` to switch back.
2. **Sign In & 3-Step Onboarding**
   - Tap `Sign in`, enter an email, tap `Send 6-digit email code`, verify the OTP panel appears, then tap `Verify & continue`.
   - Step through Business → Vehicle → Customer and tap `Finish setup`. Confirm Home shows your business name.
3. **Home Dashboard & QA States**
   - Toggle `Normal`, `Loading`, `Empty`, `Error`, and `Offline` in the state strip. Confirm each state renders cleanly.
4. **Photo Scan & AI Review**
   - Open `Scan notebook photo`. Test zoom in, zoom out, and rotate 90°.
   - Notice `Confirm & add to bill` is disabled until you tick the `I checked 5:30 PM against photo` checkbox.
   - Switch between `Use app: ₹10,200` and `Use notebook: ₹10,000`.
   - Optionally upload a real handwritten notebook photo via `Take / add photos` to test live Gemini extraction.
5. **New Bill (Manual Entry)**
   - Add a row, duplicate a row, change hours or rate, and edit Advance. Confirm Total and Balance due update immediately.
   - Tap `Preview & issue PDF` to create an issued bill and jump to the A4 bill preview.
6. **Records & Search**
   - Search `Lake Road` and filter by `Needs review`, `Confirmed`, and `Billed`.
7. **Bills & Payments**
   - Tap `Add payment` on Bill `#BE-2026-014`, enter an amount, choose a payment method, and save. Confirm balance drops (or becomes `Paid`).
8. **Directory, Settings & Admin**
   - Add a customer, vehicle, or operator in `More`.
   - In `Settings`, switch hour rounding, unlink/relink WhatsApp, and download the JSON backup.
   - In `Admin`, raise a photo limit and tap `Retry job` on the failed AI job.
9. **Documents & Exports**
   - Switch between `A4 Bill PDF`, `Project Summary`, and `Excel (.xlsx)`.
   - Tap `Print / Save PDF` and `Download .xlsx` to verify real export files.

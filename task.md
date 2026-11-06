
## Phase 205: Ethiopian 13-Month Calendar Standardization for Statutory Payroll
- `[x]` Converted `src/app/hr/payroll/page.tsx`, `actions.ts`, and `PayrollModals.tsx` to standard 13-month Ethiopian calendar periods (`ETHIOPIAN_PAYROLL_MONTHS` and `ETHIOPIAN_PAYROLL_YEARS`).
- `[x]` Migrated existing payroll records to Ethiopian calendar references (e.g., 2019 ዓ.ም).

## Phase 206: Ethiopian Bilingual Calendar Extension for Timesheets & Site Daily Diary (Form OF-028)
- `[x]` Timesheet & Attendance (`/hr/timesheet`): Month filter and batch period generation converted to Ethiopian months (Meskerem to Pagume) and Ethiopian fiscal years.
- `[x]` Site Daily Diary (Form OF-028, `/projects/diary`): Integrated live Ethiopian bilingual dates (Gregorian + Ethiopian) in form header and 3-party sign-off matrix.

## Phase 207: Subcontractor Payment Certificates (Form OF-060) Ethiopian Date & Seal Matrix
- `[x]` Form OF-060 Subcontractor Interim Payment Certificate (`/contracts/certificates/[id]`): Updated with dynamic Ethiopian bilingual dates across Contractor, Subcontractor, and Consultant sign-off seals.

## Phase 208: Employee Loan Management Module with Flexible Carry-Forward & Payroll Integration
- `[x]` Statutory Legal Grounding: Ethiopian Labour Proclamation No. 1156/2019 (Art. 59) and Civil Code. Real-time debt-to-income threshold alert (> 33.3% of basic wage).
- `[x]` Loan Categories: Personal Loan, Emergency Loan, Salary Advance, Medical Loan, Housing Loan, Other.
- `[x]` Multi-Tier Approval Workflow: Submit (`PENDING`) -> Review (`REVIEWED`) -> Management Approval (`APPROVED`) -> Finance Disbursement (`ACTIVE`) -> Settle (`COMPLETED`).
- `[x]` Critical Carry-Forward Engine: Postponed installments skip deduction in the targeted payroll month, preserve outstanding balance, and automatically append a new installment at the end of the loan tenure.
- `[x]` Payroll Integration: Direct deduction linkage in `generateMonthlyPayroll` and separate payslip deduction item in `/hr/payroll/payslip/[id]`.
- `[x]` Management Dashboard & 9 Standard Reports: Created `/hr/loans` with 6 KPI cards, 5 tabs, CSV export, and printable official statements via `CompanyLetterhead`.

## Phase 209: Executive Approvals Command Center Integration with Employee Loans
- `[x]` Integrated `LOAN` workflow into `/approvals` alongside Subcontractor IPCs, Purchase Orders, Material Requests, Medical Claims, Job Cards, and Staff Leave.
- `[x]` Supported single and batch approval/rejection with DoA authorization audit logging.

## Phase 210: Corporate Master & Print Template Studio Photo Cropper & ERP Upgrade
- `[x]` Enterprise HTML5 Canvas Photo Cropper Modal (`src/components/common/PhotoCropperModal.tsx`): 1:1 Square, Circle Mask, 6:1 & 8:1 Ultra-Wide Banners, 8:1 & 10:1 Wave Ribbon, and A4 Portrait aspect presets with live zoom, pan, 90° rotation, flip, and high-DPI canvas output.
- `[x]` Interactive Logo, Header Banner & Footer Wave Ribbon Studio in `/settings` (Tab: `printTemplate`): Added "Upload & Crop", "Re-Crop Active Asset", and "Reset Default" controls with aspect-ratio badges.
- `[x]` Corporate Color Quick Presets: 1-click theme presets (AGA Amber Gold, Royal Blue, Crimson Red, Emerald Highway, Dark Slate).
- `[x]` Multi-Document Live Preview Switcher: Real-time rendering across Official Letter, Interim Payment Certificate (IPC #04), Store Issue Voucher (Model-19 SIV), and Confidential Employee Payslip.
- `[x]` 13-Month Ethiopian Calendar Payroll & Pension Engine Verification: Confirmed live deployment of Ethiopian months (Meskerem through Pagume) and fiscal years (2016 - 2019 ዓ.ም) in Payroll Generation and Batch Processing.

## Phase 211: 9 Mandated Statutory Management Reports Engine for Employee Loans
- `[x]` Built comprehensive 9-report multi-view suite in `/hr/loans` (Tab: Reports): Summary, Monthly Deductions, Outstanding Debt & DTI, Postponed/Carried-Forward, Completed Settlements, Overdue Delinquencies, Disbursement Audit, Individual Statements, and Payroll Reconciliation.
- `[x]` Real-time Debt-to-Income (DTI) threshold analysis against Ethiopian Labour Proclamation No. 1156/2019 Art. 59 (33.3% ceiling).
- `[x]` Individual Employee Statement of Account with print action on `CompanyLetterhead` and dynamic CSV export for every active report.

## Phase 212: ICT Support & Maintenance Workflow Integration into Executive Approvals Command Center
- `[x]` Integrated `ICT` workflow tab into `/approvals` alongside Subcontractor IPCs, Purchase Orders, Material Requests, Medical Claims, Job Cards, and Staff Loans.
- `[x]` Live counters for pending high-priority and critical ICT tickets across company headquarters and construction project sites.
- `[x]` Single and batch approval/rejection actions with immutable sign-off audit logging and DoA compliance.

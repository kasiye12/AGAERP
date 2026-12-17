# TNT Enterprise Resource Planning (ERP)

Welcome to the TNT ERP system, a comprehensive enterprise-grade application built with **Next.js**, **Prisma**, and **PostgreSQL**. 

This system was developed to satisfy a robust 177KB requirements specification covering 17 major operational modules, including HR, Finance, Procurement, Project Management, and Business Intelligence.

## 🚀 Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Database**: PostgreSQL (via Prisma ORM)
- **Authentication**: NextAuth.js (Credentials Provider)

## 📦 System Modules

The application is structured into the following fully integrated dashboards:
1. **Business Intelligence**: Real-time project KPIs, budget variance, and system alerts.
2. **Enterprise Reports**: PDF/CSV ready tabular data engine.
3. **HR & Users**: Employee lifecycle, payroll, recruitment, leave management, and performance reviews.
4. **General Service**: Office maintenance ticketing, utility bills, and security/cleaning shift tracking.
5. **Audit & Supervision**: Technical audit findings, corrective actions, and linked subcontract payments.
6. **Budget & Finance**: Double-entry accounting ledger and project budget tracking.
7. **Equipment**: Fixed asset registry, fleet dispatch, and heavy machinery maintenance logs.
8. **Projects**: Project charters, phases, sub-contractor billing, and QA inspections.
9. **Contract Admin**: Bid proposals and letters of credit.
10. **Procurement**: Vendor management, material requests, and purchase orders.
11. **Supply Chain**: Inventory valuation, stock issuing, and import/export tracking.
12. **Document Vault**: Centralized enterprise electronic records.
13. **System Settings**: Role-Based Access Control (RBAC), API Docs, Help Center, and system audit logs.

## 🛠️ Getting Started

### 1. Prerequisites
Ensure you have **Node.js** (v18+) and **PostgreSQL** installed on your system.

### 2. Environment Variables
Create a `.env` file in the root directory and configure your PostgreSQL connection string and NextAuth secret:
```env
DATABASE_URL="postgresql://sa:kasu%4011%4022@localhost:5432/tnt_erp"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-super-secret-key-here"
```

### 3. Database Initialization
Once your PostgreSQL server is running, push the Prisma schema and seed the database:
```bash
npm install
npx prisma db push
npx prisma db seed
```

### 4. Start the Application
Run the Next.js development server:
```bash
npm run dev
```
Navigate to `http://localhost:3000` in your browser.

## 🔑 Default Credentials

The database seed script automatically creates an administrator account for you to access the system:
- **Username**: `admin`
- **Password**: `admin123`

## 🛡️ Architecture & Security
- **Role-Based Access Control**: Managed dynamically via the `/settings/roles` matrix. Administrators can toggle permissions (`APPROVE_BUDGET`, `CREATE_PROJECT`) without touching the codebase.
- **Audit Logging**: All database mutations (CREATE, UPDATE, DELETE) are intercepted and logged in the `/settings/audit-logs` dashboard.

---
*Built with precision and care to handle the complexities of modern enterprise operations.*
# AGAERP

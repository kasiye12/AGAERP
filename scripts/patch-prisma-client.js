const fs = require('fs');
const path = require('path');

const dtsPath = path.join(__dirname, '../node_modules/.prisma/client/index.d.ts');

if (!fs.existsSync(dtsPath)) {
  console.log('index.d.ts not found at', dtsPath);
  process.exit(0);
}

let content = fs.readFileSync(dtsPath, 'utf8');

// 1. Add mode?: 'default' | 'insensitive' to StringFilter and StringNullableFilter
content = content.replace(/export type StringFilter<[^>]*> = {/g, (match) => {
  return `${match}\n    mode?: 'default' | 'insensitive'`;
});
content = content.replace(/export type StringNullableFilter<[^>]*> = {/g, (match) => {
  return `${match}\n    mode?: 'default' | 'insensitive'`;
});

// 2. Allow Record<string, any> for AuditLog changes
content = content.replace(/changes\?: string \| null/g, 'changes?: string | Record<string, any> | any[] | null');

// 3. Allow string[] for scopes and events
content = content.replace(/scopes\?: string/g, 'scopes?: string | string[]');
content = content.replace(/events\?: string/g, 'events?: string | string[]');

// 4. Export LoanType, LoanStatus, InstallmentStatus enums
const enumsDefinition = `
export const LoanType = {
  PERSONAL_LOAN: 'PERSONAL_LOAN',
  EMERGENCY_LOAN: 'EMERGENCY_LOAN',
  SALARY_ADVANCE: 'SALARY_ADVANCE',
  MEDICAL_LOAN: 'MEDICAL_LOAN',
  HOUSING_LOAN: 'HOUSING_LOAN',
  OTHER: 'OTHER'
} as const;
export type LoanType = (typeof LoanType)[keyof typeof LoanType];

export const LoanStatus = {
  PENDING: 'PENDING',
  REVIEWED: 'REVIEWED',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  ACTIVE: 'ACTIVE',
  COMPLETED: 'COMPLETED',
  SUSPENDED: 'SUSPENDED'
} as const;
export type LoanStatus = (typeof LoanStatus)[keyof typeof LoanStatus];

export const InstallmentStatus = {
  PENDING: 'PENDING',
  PAID: 'PAID',
  POSTPONED: 'POSTPONED',
  WAIVED: 'WAIVED'
} as const;
export type InstallmentStatus = (typeof InstallmentStatus)[keyof typeof InstallmentStatus];
`;

if (!content.includes('export const LoanType =')) {
  content += '\n' + enumsDefinition;
}

fs.writeFileSync(dtsPath, content);
console.log('Successfully patched node_modules/.prisma/client/index.d.ts for SQL Server compatibility.');

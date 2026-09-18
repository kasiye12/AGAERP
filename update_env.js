const fs = require('fs');
let code = fs.readFileSync('.env', 'utf8');
code = code.replace(
  'DATABASE_URL="postgresql://sa:kasu%4011%4022@localhost:5433/tnt_erp?host=/home/ks/.gemini/antigravity/scratch/tnt-erp/pgdata"',
  'DATABASE_URL="postgresql://sa:kasu%4011%4022@localhost:5432/tnt_erp"'
);
fs.writeFileSync('.env', code);

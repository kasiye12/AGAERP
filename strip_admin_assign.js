const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

const startStr = "// Assign Admin role to the default admin user";
const endStr = "console.log('Seed completed successfully.')";

const startIdx = code.indexOf(startStr);
const endIdx = code.indexOf(endStr);

if (startIdx !== -1 && endIdx !== -1) {
  code = code.substring(0, startIdx) + code.substring(endIdx);
  fs.writeFileSync('prisma/seed.ts', code);
}

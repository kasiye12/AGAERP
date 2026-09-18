const fs = require('fs');
let code = fs.readFileSync('prisma/seed.ts', 'utf8');

code = code.replace('materialId: material1.id', 'materialId: (await prisma.materialItem.findFirst()).id');
code = code.replace('projectId: project1.id', 'projectId: (await prisma.project.findFirst()).id');

fs.writeFileSync('prisma/seed.ts', code);

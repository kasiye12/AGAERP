const { execFileSync } = require('child_process');
const { Connection, Request } = require('tedious');

const config = {
  server: 'localhost',
  authentication: {
    type: 'default',
    options: {
      userName: 'sa',
      password: 'kasu@11@22'
    }
  },
  options: {
    port: 1433,
    database: 'tnt_erp',
    trustServerCertificate: true,
    encrypt: false,
    requestTimeout: 180000
  }
};

function executeSql(conn, sql) {
  return new Promise((resolve, reject) => {
    const req = new Request(sql, (err, rowCount) => {
      if (err) return reject(err);
      resolve(rowCount);
    });
    conn.execSql(req);
  });
}

function querySql(conn, sql) {
  return new Promise((resolve, reject) => {
    const rows = [];
    const req = new Request(sql, (err) => {
      if (err) return reject(err);
      resolve(rows);
    });
    req.on('row', (columns) => {
      const row = {};
      columns.forEach(col => {
        row[col.metadata.colName] = col.value;
      });
      rows.push(row);
    });
    conn.execSql(req);
  });
}

async function run() {
  console.log('Connecting to SQL Server (tnt_erp)...');
  const conn = new Connection(config);

  await new Promise((resolve, reject) => {
    conn.on('connect', (err) => {
      if (err) reject(err);
      else resolve();
    });
    conn.connect();
  });

  console.log('Connected to SQL Server successfully.');

  // Disable all foreign keys
  console.log('Disabling FK constraints in SQL Server...');
  await executeSql(conn, 'EXEC sp_msforeachtable "ALTER TABLE ? NOCHECK CONSTRAINT all";');

  // Get SQL Server tables
  const mssqlTablesRaw = await querySql(conn, "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = 'dbo' AND TABLE_TYPE = 'BASE TABLE'");
  const mssqlTables = new Set(mssqlTablesRaw.map(r => r.TABLE_NAME));

  // Get PostgreSQL tables
  const pgTablesRaw = execFileSync('psql', ['-h', 'localhost', '-p', '5433', '-U', 'sa', '-d', 'tnt_erp', '-t', '-A', '-c', 
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;"
  ]).toString().trim().split('\n').filter(Boolean);

  console.log(`Found ${pgTablesRaw.length} PostgreSQL tables and ${mssqlTables.size} SQL Server tables.`);

  let totalMigratedRows = 0;
  let tablesMigrated = 0;

  for (const table of pgTablesRaw) {
    if (table.startsWith('_prisma_') || !mssqlTables.has(table)) {
      continue;
    }

    // Get column types from SQL Server
    const colDefs = await querySql(conn, `SELECT COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = 'dbo' AND TABLE_NAME = '${table}';`);
    const colMap = new Map();
    colDefs.forEach(c => colMap.set(c.COLUMN_NAME, c.DATA_TYPE.toLowerCase()));

    // Get rows from PostgreSQL with large maxBuffer
    let psqlOutput;
    try {
      psqlOutput = execFileSync('psql', ['-h', 'localhost', '-p', '5433', '-U', 'sa', '-d', 'tnt_erp', '-t', '-A', '-c',
        `SELECT row_to_json(t) FROM "${table}" t;`
      ], { maxBuffer: 200 * 1024 * 1024 }).toString().trim();
    } catch (e) {
      console.error(`Failed to export from PG table ${table}:`, e.message);
      continue;
    }

    if (!psqlOutput) continue;

    const lines = psqlOutput.split('\n').filter(Boolean);
    if (lines.length === 0) continue;

    const rows = lines.map(line => {
      try {
        return JSON.parse(line);
      } catch (e) {
        return null;
      }
    }).filter(Boolean);

    if (rows.length === 0) continue;

    // Filter columns that exist in SQL Server
    const validCols = Object.keys(rows[0]).filter(c => colMap.has(c));
    if (validCols.length === 0) continue;

    // Truncate or delete existing in MSSQL to avoid duplicates
    try {
      await executeSql(conn, `DELETE FROM [${table}];`);
    } catch (e) {
      // ignore
    }

    const formatValue = (val, dataType) => {
      if (val === null || val === undefined) return 'NULL';

      if (dataType === 'bit') {
        return val ? 1 : 0;
      }

      if (dataType.includes('int') || dataType.includes('decimal') || dataType.includes('numeric') || dataType.includes('float')) {
        if (typeof val === 'number') return val;
        const num = Number(val);
        return isNaN(num) ? 'NULL' : num;
      }

      // String, Date, or JSON
      let strVal;
      if (typeof val === 'object') {
        strVal = JSON.stringify(val);
      } else {
        strVal = String(val);
      }

      // Clean null bytes if any
      strVal = strVal.replace(/\0/g, '');
      // Escape single quotes for SQL Server
      const escaped = strVal.replace(/'/g, "''");
      return `N'${escaped}'`;
    };

    // Batch insert in chunks of 50
    const chunkSize = 50;
    let tableSuccessCount = 0;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const valuesList = chunk.map(row => {
        const rowVals = validCols.map(c => formatValue(row[c], colMap.get(c) || ''));
        return `(${rowVals.join(', ')})`;
      });

      const colHeader = validCols.map(c => `[${c}]`).join(', ');
      const insertSql = `INSERT INTO [${table}] (${colHeader}) VALUES\n${valuesList.join(',\n')};`;
      try {
        await executeSql(conn, insertSql);
        tableSuccessCount += chunk.length;
      } catch (err) {
        // Fallback: try row-by-row
        for (const row of chunk) {
          const singleVal = validCols.map(c => formatValue(row[c], colMap.get(c) || '')).join(', ');
          try {
            await executeSql(conn, `INSERT INTO [${table}] (${colHeader}) VALUES (${singleVal});`);
            tableSuccessCount++;
          } catch (rErr) {
            console.error(`  Row insert error in ${table}:`, rErr.message.substring(0, 150));
          }
        }
      }
    }

    totalMigratedRows += tableSuccessCount;
    tablesMigrated++;
    console.log(`[${tablesMigrated}/${pgTablesRaw.length}] ${table}: migrated ${tableSuccessCount}/${rows.length} rows.`);
  }

  // Re-enable FK constraints
  console.log('Re-enabling FK constraints in SQL Server...');
  try {
    await executeSql(conn, 'EXEC sp_msforeachtable "ALTER TABLE ? WITH CHECK CHECK CONSTRAINT all";');
    console.log('FK constraints re-enabled successfully.');
  } catch (err) {
    console.warn('Note on re-enabling constraints:', err.message);
  }

  console.log(`\n==============================================`);
  console.log(`MIGRATION COMPLETE!`);
  console.log(`Total rows migrated: ${totalMigratedRows}`);
  console.log(`Total tables migrated: ${tablesMigrated}`);
  console.log(`==============================================\n`);
  conn.close();
}

run().catch(err => {
  console.error('Fatal migration error:', err);
  process.exit(1);
});

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildZipArchive, ZipEntryInput } from "@/lib/zipBuilder";
import zlib from "zlib";

export const dynamic = "force-dynamic";

interface TableCatalogEntry {
  tableName: string;
  schemaName: string;
  totalRows: number;
  totalKb: number;
}

const SENSITIVE_COLUMNS = new Set([
  "passwordHash",
  "tokenHash",
  "secret",
  "signingSecret",
]);

async function requireSystemAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return { allowed: false as const, status: 401, error: "Authentication required." };
  }

  const sessionUser = session.user as any;
  const userId = sessionUser.id || null;
  const dbUser = userId
    ? await prisma.user.findUnique({
        where: { id: userId },
        include: { role: { include: { permissions: true } } },
      })
    : null;

  const roleCode = dbUser?.role?.code || sessionUser.roleCode || "";
  const roleName = (dbUser?.role?.name || sessionUser.role || "").toLowerCase();
  const permNames = new Set((dbUser?.role?.permissions || []).map((p) => p.name));

  const isAdmin =
    roleCode === "ROLE_SYS_ADMIN" ||
    roleName.includes("administrator") ||
    permNames.has("SYS_SECURITY_GOVERNANCE");

  if (!isAdmin) {
    return {
      allowed: false as const,
      status: 403,
      error: "Access Denied: Only System Administrators may inspect or export full database backups.",
    };
  }

  return {
    allowed: true as const,
    userId,
    username: dbUser?.username || sessionUser.username || "admin",
  };
}

async function fetchSqlServerCatalog(): Promise<{
  engineLabel: string;
  versionDetail: string;
  databaseName: string;
  schemaName: string;
  tables: TableCatalogEntry[];
}> {
  const [metaRows, tableRows] = await Promise.all([
    prisma.$queryRaw<Array<{ ver: string; dbName: string; schemaName: string }>>`
      SELECT @@VERSION AS ver, DB_NAME() AS dbName, SCHEMA_NAME() AS schemaName
    `,
    prisma.$queryRawUnsafe<TableCatalogEntry[]>(`
      SELECT
        t.name AS tableName,
        SCHEMA_NAME(t.schema_id) AS schemaName,
        CAST(SUM(CASE WHEN i.index_id IN (0, 1) THEN p.rows ELSE 0 END) AS INT) AS totalRows,
        CAST(ISNULL(SUM(a.total_pages), 0) * 8 AS INT) AS totalKb
      FROM sys.tables t
      INNER JOIN sys.indexes i ON t.object_id = i.object_id
      INNER JOIN sys.partitions p ON i.object_id = p.object_id AND i.index_id = p.index_id
      LEFT JOIN sys.allocation_units a ON p.partition_id = a.container_id
      WHERE t.is_ms_shipped = 0
      GROUP BY t.name, t.schema_id
      ORDER BY t.name ASC
    `),
  ]);

  const rawVer = String(metaRows?.[0]?.ver || "").split("\n")[0].trim();
  const yearMatch = rawVer.match(/Microsoft SQL Server\s+(\d{4})/);

  return {
    engineLabel: yearMatch ? `SQL Server ${yearMatch[1]}` : "Microsoft SQL Server",
    versionDetail: rawVer || "Microsoft SQL Server",
    databaseName: String(metaRows?.[0]?.dbName || "tnt_erp"),
    schemaName: String(metaRows?.[0]?.schemaName || "dbo"),
    tables: tableRows,
  };
}

function normalizeCellValue(
  col: string,
  val: unknown,
  redactSecrets: boolean
): unknown {
  if (redactSecrets && SENSITIVE_COLUMNS.has(col) && val !== null && val !== undefined) {
    return "[REDACTED]";
  }
  if (val === null || val === undefined) return null;
  if (typeof val === "bigint") return val.toString();
  if (val instanceof Date) return val.toISOString();
  if (Buffer.isBuffer(val) || val instanceof Uint8Array) {
    return Buffer.from(val).toString("base64");
  }
  if (typeof val === "object") {
    // Handle Decimal.js / Prisma Decimal objects cleanly
    if (typeof (val as any).toFixed === "function" && typeof (val as any).toNumber === "function") {
      return Number((val as any).toString());
    }
    return JSON.stringify(val);
  }
  return val;
}

function toCsvCell(val: unknown): string {
  if (val === null || val === undefined) return "";
  const str = typeof val === "string" ? val : String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toSqlServerLiteral(
  col: string,
  val: unknown,
  redactSecrets: boolean
): string {
  if (redactSecrets && SENSITIVE_COLUMNS.has(col) && val !== null && val !== undefined) {
    return "N'[REDACTED]'";
  }
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "boolean") return val ? "1" : "0";
  if (typeof val === "number") return Number.isFinite(val) ? String(val) : "NULL";
  if (typeof val === "bigint") return val.toString();
  if (val instanceof Date) {
    return `CONVERT(DATETIME2, '${val.toISOString()}', 127)`;
  }
  if (Buffer.isBuffer(val) || val instanceof Uint8Array) {
    return `0x${Buffer.from(val).toString("hex")}`;
  }
  if (typeof val === "object") {
    if (typeof (val as any).toFixed === "function") {
      return (val as any).toString();
    }
    const jsonEscaped = JSON.stringify(val).replace(/'/g, "''");
    return `N'${jsonEscaped}'`;
  }
  const escaped = String(val).replace(/'/g, "''");
  return `N'${escaped}'`;
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireSystemAdmin();
    if (!auth.allowed) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("mode") || "export";
    const format = (searchParams.get("format") || "json.gz").toLowerCase();
    const redactSecrets = searchParams.get("redactSecrets") !== "false";
    const tablesParam = searchParams.get("tables");

    const catalog = await fetchSqlServerCatalog();

    if (mode === "catalog") {
      const totalRows = catalog.tables.reduce((sum, t) => sum + Number(t.totalRows || 0), 0);
      const totalKb = catalog.tables.reduce((sum, t) => sum + Number(t.totalKb || 0), 0);
      return NextResponse.json({
        success: true,
        engineLabel: catalog.engineLabel,
        versionDetail: catalog.versionDetail,
        databaseName: catalog.databaseName,
        schemaName: catalog.schemaName,
        totalTables: catalog.tables.length,
        totalRows,
        totalKb,
        tables: catalog.tables,
      });
    }

    // Build validated target table list strictly from SQL Server catalog
    const catalogMap = new Map(catalog.tables.map((t) => [t.tableName, t]));
    let selectedTables: TableCatalogEntry[];
    if (tablesParam && tablesParam.trim().length > 0) {
      const requested = tablesParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      selectedTables = requested
        .map((name) => catalogMap.get(name))
        .filter((t): t is TableCatalogEntry => Boolean(t));
    } else {
      selectedTables = catalog.tables;
    }

    if (selectedTables.length === 0) {
      return NextResponse.json(
        { error: "No valid SQL Server tables matched the export request." },
        { status: 400 }
      );
    }

    const safeIdent = (name: string) => {
      if (!/^[A-Za-z0-9_]+$/.test(name)) {
        throw new Error(`Invalid SQL identifier: ${name}`);
      }
      return `[${name}]`;
    };

    // Fetch identity columns & column lists once when generating SQL Server dump
    const identityTables = new Set<string>();
    const tableColumnsMap = new Map<string, string[]>();

    if (format === "sql" || format === "sql.gz") {
      const colRows = await prisma.$queryRawUnsafe<
        Array<{ tableName: string; columnName: string; isIdentity: number }>
      >(`
        SELECT
          t.name AS tableName,
          c.name AS columnName,
          CAST(COLUMNPROPERTY(t.object_id, c.name, 'IsIdentity') AS INT) AS isIdentity
        FROM sys.tables t
        INNER JOIN sys.columns c ON t.object_id = c.object_id
        WHERE t.is_ms_shipped = 0
        ORDER BY t.name ASC, c.column_id ASC
      `);
      for (const cr of colRows) {
        if (!tableColumnsMap.has(cr.tableName)) tableColumnsMap.set(cr.tableName, []);
        tableColumnsMap.get(cr.tableName)!.push(cr.columnName);
        if (cr.isIdentity === 1) identityTables.add(cr.tableName);
      }
    }

    const exportedAt = new Date().toISOString();
    const timestampSlug = exportedAt.replace(/[:.]/g, "-").slice(0, 19);
    const scopeLabel =
      selectedTables.length === catalog.tables.length
        ? "FULL_DATABASE"
        : `${selectedTables.length}_SELECTED_TABLES`;

    let totalExportedRows = 0;

    // 1. JSON or GZIPPED JSON EXPORT
    if (format === "json" || format === "json.gz") {
      const tablesPayload: Record<string, any[]> = {};
      const rowCounts: Record<string, number> = {};

      for (const tbl of selectedTables) {
        const schemaIdent = safeIdent(tbl.schemaName);
        const tableIdent = safeIdent(tbl.tableName);
        const rawRows = await prisma.$queryRawUnsafe<Record<string, any>[]>(
          `SELECT * FROM ${schemaIdent}.${tableIdent}`
        );
        const normalizedRows = rawRows.map((row) => {
          const clean: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(row)) {
            clean[k] = normalizeCellValue(k, v, redactSecrets);
          }
          return clean;
        });
        tablesPayload[tbl.tableName] = normalizedRows;
        rowCounts[tbl.tableName] = normalizedRows.length;
        totalExportedRows += normalizedRows.length;
      }

      const snapshot = {
        meta: {
          application: "TNT / AGA Construction Enterprise ERP",
          format: "SQL_SERVER_JSON_SNAPSHOT",
          exportedAt,
          exportedBy: auth.username,
          engine: catalog.engineLabel,
          versionDetail: catalog.versionDetail,
          databaseName: catalog.databaseName,
          schemaName: catalog.schemaName,
          scope: scopeLabel,
          redactSecrets,
          tableCount: selectedTables.length,
          totalRows: totalExportedRows,
          rowCounts,
        },
        tables: tablesPayload,
      };

      const jsonBuffer = Buffer.from(JSON.stringify(snapshot, null, 2), "utf8");
      const outBuffer =
        format === "json.gz" ? zlib.gzipSync(jsonBuffer, { level: 6 }) : jsonBuffer;

      await prisma.auditLog.create({
        data: {
          action: "DATABASE_EXPORT",
          entity: "Database",
          userId: auth.userId,
          changes: {
            format,
            scope: scopeLabel,
            tableCount: selectedTables.length,
            totalRows: totalExportedRows,
            sizeBytes: outBuffer.length,
            redactSecrets,
            exportedAt,
          },
        },
      });

      const filename = `${catalog.databaseName}_${timestampSlug}.${format}`;
      return new NextResponse(new Uint8Array(outBuffer), {
        status: 200,
        headers: {
          "Content-Type":
            format === "json.gz" ? "application/gzip" : "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Content-Length": String(outBuffer.length),
          "Cache-Control": "no-store",
        },
      });
    }

    // 2. MULTI-TABLE CSV ZIP ARCHIVE
    if (format === "csv-zip") {
      const zipEntries: ZipEntryInput[] = [];
      const summaryLines = ["Table,Schema,ExportedRows,AllocatedKB"];

      for (let idx = 0; idx < selectedTables.length; idx++) {
        const tbl = selectedTables[idx];
        const schemaIdent = safeIdent(tbl.schemaName);
        const tableIdent = safeIdent(tbl.tableName);
        const rawRows = await prisma.$queryRawUnsafe<Record<string, any>[]>(
          `SELECT * FROM ${schemaIdent}.${tableIdent}`
        );

        totalExportedRows += rawRows.length;
        summaryLines.push(
          `${tbl.tableName},${tbl.schemaName},${rawRows.length},${tbl.totalKb}`
        );

        if (rawRows.length === 0) {
          zipEntries.push({
            name: `tables/${tbl.tableName}.csv`,
            content: "\uFEFF",
          });
          continue;
        }

        const headers = Object.keys(rawRows[0]);
        const csvRows = [headers.map(toCsvCell).join(",")];
        for (const r of rawRows) {
          csvRows.push(
            headers
              .map((h) => toCsvCell(normalizeCellValue(h, r[h], redactSecrets)))
              .join(",")
          );
        }

        zipEntries.push({
          name: `tables/${tbl.tableName}.csv`,
          content: `\uFEFF${csvRows.join("\r\n")}`,
        });
      }

      const manifest = {
        application: "TNT / AGA Construction Enterprise ERP",
        format: "SQL_SERVER_CSV_ZIP_BUNDLE",
        exportedAt,
        exportedBy: auth.username,
        engine: catalog.engineLabel,
        versionDetail: catalog.versionDetail,
        databaseName: catalog.databaseName,
        schemaName: catalog.schemaName,
        scope: scopeLabel,
        redactSecrets,
        tableCount: selectedTables.length,
        totalRows: totalExportedRows,
      };

      zipEntries.unshift(
        { name: "manifest.json", content: JSON.stringify(manifest, null, 2) },
        { name: "_table_summary.csv", content: `\uFEFF${summaryLines.join("\r\n")}` }
      );

      const zipBuf = buildZipArchive(zipEntries);

      await prisma.auditLog.create({
        data: {
          action: "DATABASE_EXPORT",
          entity: "Database",
          userId: auth.userId,
          changes: {
            format,
            scope: scopeLabel,
            tableCount: selectedTables.length,
            totalRows: totalExportedRows,
            sizeBytes: zipBuf.length,
            redactSecrets,
            exportedAt,
          },
        },
      });

      const filename = `${catalog.databaseName}_csv_bundle_${timestampSlug}.zip`;
      return new NextResponse(new Uint8Array(zipBuf), {
        status: 200,
        headers: {
          "Content-Type": "application/zip",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Content-Length": String(zipBuf.length),
          "Cache-Control": "no-store",
        },
      });
    }

    // 3. MICROSOFT SQL SERVER T-SQL INSERT DUMP (.sql or .sql.gz)
    if (format === "sql" || format === "sql.gz") {
      const chunks: string[] = [
        `-- ============================================================================`,
        `-- TNT / AGA Construction Enterprise ERP — Microsoft SQL Server Full Data Dump`,
        `-- Engine: ${catalog.engineLabel} (${catalog.versionDetail})`,
        `-- Database: [${catalog.databaseName}] | Schema: [${catalog.schemaName}]`,
        `-- Exported At: ${exportedAt} | By: ${auth.username}`,
        `-- Tables: ${selectedTables.length} | Scope: ${scopeLabel} | Secrets Redacted: ${redactSecrets}`,
        `-- ============================================================================`,
        `SET NOCOUNT ON;`,
        `GO`,
        ``,
      ];

      for (const tbl of selectedTables) {
        const schemaIdent = safeIdent(tbl.schemaName);
        const tableIdent = safeIdent(tbl.tableName);
        const rawRows = await prisma.$queryRawUnsafe<Record<string, any>[]>(
          `SELECT * FROM ${schemaIdent}.${tableIdent}`
        );

        totalExportedRows += rawRows.length;
        chunks.push(
          `-- Table: ${schemaIdent}.${tableIdent} (${rawRows.length} rows)`
        );
        if (rawRows.length === 0) {
          chunks.push(``);
          continue;
        }

        const cols = tableColumnsMap.get(tbl.tableName) || Object.keys(rawRows[0]);
        const colListSql = cols.map(safeIdent).join(", ");
        const hasIdentity = identityTables.has(tbl.tableName);

        if (hasIdentity) {
          chunks.push(`SET IDENTITY_INSERT ${schemaIdent}.${tableIdent} ON;`);
        }

        for (const r of rawRows) {
          const valuesSql = cols
            .map((c) => toSqlServerLiteral(c, r[c], redactSecrets))
            .join(", ");
          chunks.push(
            `INSERT INTO ${schemaIdent}.${tableIdent} (${colListSql}) VALUES (${valuesSql});`
          );
        }

        if (hasIdentity) {
          chunks.push(`SET IDENTITY_INSERT ${schemaIdent}.${tableIdent} OFF;`);
        }
        chunks.push(`GO`);
        chunks.push(``);
      }

      const sqlBuf = Buffer.from(chunks.join("\n"), "utf8");
      const outBuf =
        format === "sql.gz" ? zlib.gzipSync(sqlBuf, { level: 6 }) : sqlBuf;

      await prisma.auditLog.create({
        data: {
          action: "DATABASE_EXPORT",
          entity: "Database",
          userId: auth.userId,
          changes: {
            format,
            scope: scopeLabel,
            tableCount: selectedTables.length,
            totalRows: totalExportedRows,
            sizeBytes: outBuf.length,
            redactSecrets,
            exportedAt,
          },
        },
      });

      const filename = `${catalog.databaseName}_tsql_dump_${timestampSlug}.${format}`;
      return new NextResponse(new Uint8Array(outBuf), {
        status: 200,
        headers: {
          "Content-Type":
            format === "sql.gz" ? "application/gzip" : "application/sql; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Content-Length": String(outBuf.length),
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json(
      { error: `Unsupported export format "${format}". Use json, json.gz, sql, sql.gz, or csv-zip.` },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("Database export API error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to generate SQL Server database export." },
      { status: 500 }
    );
  }
}

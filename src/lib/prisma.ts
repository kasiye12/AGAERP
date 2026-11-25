import { PrismaClient } from '@prisma/client'

// Self-healing environment loader for standalone builds and container runtimes
if (!process.env.DATABASE_URL && typeof process !== 'undefined' && typeof process.loadEnvFile === 'function') {
  try {
    process.loadEnvFile()
  } catch {}
}

function stripMode(obj: any): any {
  if (!obj || typeof obj !== 'object') return obj
  if (obj instanceof Date) return obj
  if (Array.isArray(obj)) return obj.map(stripMode)
  const clean: any = {}
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'mode' && (v === 'insensitive' || v === 'default')) continue
    clean[k] = stripMode(v)
  }
  return clean
}

const JSON_FIELDS = new Set([
  'changes',
  'scopes',
  'events',
  'fieldPositions',
  'causesMatrix',
  'claimEvents',
  'correspondenceMatrix',
  'snapshotJson',
  'permissions',
  'payload'
])

function sanitizeData(data: any): any {
  if (!data || typeof data !== 'object') return data
  if (data instanceof Date) return data
  if (Array.isArray(data)) return data.map(sanitizeData)
  const clean: any = {}
  for (const [k, v] of Object.entries(data)) {
    if (JSON_FIELDS.has(k) && typeof v === 'object' && v !== null && !(v instanceof Date)) {
      clean[k] = JSON.stringify(v)
    } else {
      clean[k] = sanitizeData(v)
    }
  }
  return clean
}

function createExtendedClient() {
  const basePrisma = new PrismaClient()
  return basePrisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }: any) {
          if (args && typeof args === 'object') {
            if (args.where) args.where = stripMode(args.where)
            if (args.data) args.data = sanitizeData(args.data)
            if (args.create) args.create = sanitizeData(args.create)
            if (args.update) args.update = sanitizeData(args.update)
          }
          return query(args)
        }
      }
    }
  })
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// In case hot reload or previous client needs refresh
export const prisma = (globalForPrisma.prisma ?? createExtendedClient()) as unknown as PrismaClient

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

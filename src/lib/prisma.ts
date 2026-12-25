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
  if (Array.isArray(obj)) {
    let changed = false
    const out = obj.map((item) => {
      const next = stripMode(item)
      if (next !== item) changed = true
      return next
    })
    return changed ? out : obj
  }
  let clean: any = null
  for (const k in obj) {
    if (!Object.prototype.hasOwnProperty.call(obj, k)) continue
    const v = obj[k]
    if (k === 'mode' && (v === 'insensitive' || v === 'default')) {
      if (!clean) clean = { ...obj }
      delete clean[k]
      continue
    }
    if (v && typeof v === 'object' && !(v instanceof Date)) {
      const next = stripMode(v)
      if (next !== v) {
        if (!clean) clean = { ...obj }
        clean[k] = next
      }
    }
  }
  return clean ?? obj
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

const RELATION_MUTATION_KEYS = new Set([
  'connect',
  'disconnect',
  'set',
  'connectOrCreate',
  'delete',
  'deleteMany',
  'update',
  'updateMany',
  'upsert',
  'create',
  'createMany',
])

function isRelationInput(val: any): boolean {
  if (!val || typeof val !== 'object' || Array.isArray(val) || val instanceof Date) return false
  const keys = Object.keys(val)
  return keys.length > 0 && keys.every((k) => RELATION_MUTATION_KEYS.has(k))
}

function sanitizeData(data: any, model?: string): any {
  if (!data || typeof data !== 'object') return data
  if (data instanceof Date) return data
  if (Array.isArray(data)) {
    let changed = false
    const out = data.map((item) => {
      const next = sanitizeData(item, model)
      if (next !== item) changed = true
      return next
    })
    return changed ? out : data
  }
  let clean: any = null
  for (const k in data) {
    if (!Object.prototype.hasOwnProperty.call(data, k)) continue
    const v = data[k]
    if (!v || typeof v !== 'object' || v instanceof Date) continue
    const isRolePermissionsRelation = k === 'permissions' && (model === 'Role' || isRelationInput(v))
    if (!isRolePermissionsRelation && JSON_FIELDS.has(k)) {
      if (!clean) clean = { ...data }
      clean[k] = JSON.stringify(v)
    } else {
      const next = sanitizeData(v, model)
      if (next !== v) {
        if (!clean) clean = { ...data }
        clean[k] = next
      }
    }
  }
  return clean ?? data
}

function createExtendedClient() {
  const basePrisma = new PrismaClient()
  return basePrisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }: any) {
          if (args && typeof args === 'object') {
            if (args.where) args.where = stripMode(args.where)
            if (args.data) args.data = sanitizeData(args.data, model)
            if (args.create) args.create = sanitizeData(args.create, model)
            if (args.update) args.update = sanitizeData(args.update, model)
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

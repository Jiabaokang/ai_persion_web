import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as schema from '~/server/utils/schema'
import { hashSessionId } from '~/server/utils/session'
import { useDB } from '~/server/utils/db'

vi.mock('~/server/utils/db', () => ({ useDB: vi.fn() }))
vi.mock('~/server/utils/password', () => ({ verifyPassword: async () => true }))
vi.mock('~/server/utils/cookie', () => ({
  getSessionIdFromCookie: (event: { sid: string }) => event.sid,
  setSessionCookie: vi.fn(),
}))

describe('写作后台只授权站点管理员', () => {
  let sqlite: Database.Database

  beforeEach(() => {
    vi.stubEnv('ADMIN_USERNAME', 'owner')
    vi.stubGlobal('defineEventHandler', (handler: unknown) => handler)
    vi.stubGlobal('createError', (error: unknown) => error)
    vi.stubGlobal('getRequestHeader', () => '127.0.0.1')
    vi.stubGlobal('readValidatedBody', (event: { username: string }) => ({ ...event, password: 'valid' }))
    sqlite = new Database(':memory:')
    const db = drizzle(sqlite, { schema })
    migrate(db, { migrationsFolder: './drizzle' })
    vi.mocked(useDB).mockReturnValue(db)
    db.insert(schema.users).values([{ id: 1, username: 'admin', passwordHash: 'x' }, { id: 2, username: 'owner', passwordHash: 'x' }]).run()
    const expiresAt = new Date(Date.now() + 60000)
    db.insert(schema.sessions).values([
      { id: hashSessionId('old'), userId: 1, expiresAt },
      { id: hashSessionId('current'), userId: 2, expiresAt },
      { id: hashSessionId('expired'), userId: 2, expiresAt: new Date(0) },
    ]).run()
  })

  afterEach(() => {
    sqlite.close()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('生产环境缺少管理员配置时不回退到默认账号', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('ADMIN_USERNAME', undefined)
    const { getAdminUsername } = await import('~/server/utils/admin-auth')
    expect(getAdminUsername()).toBe('')
  })

  it('其他账号即使密码正确也不能登录，只有管理员能创建会话', async () => {
    const { default: login } = await import('~/server/api/auth/login.post')
    const run = login as unknown as (event: { username: string }) => Promise<unknown>
    await expect(run({ username: 'admin' })).rejects.toMatchObject({ statusCode: 401 })
    await expect(run({ username: 'owner' })).resolves.toEqual({ id: 2, username: 'owner' })
    expect(useDB().select().from(schema.sessions).all()).toHaveLength(4)
  })

  it('检查当前用户时拒绝旧账号和已过期的会话', async () => {
    const { default: me } = await import('~/server/api/auth/me.get')
    const run = me as unknown as (event: { sid: string }) => unknown
    expect(() => run({ sid: 'old' })).toThrowError(expect.objectContaining({ statusCode: 401 }))
    expect(() => run({ sid: 'expired' })).toThrowError(expect.objectContaining({ statusCode: 401 }))
    expect(run({ sid: 'current' })).toEqual({ id: 2, username: 'owner' })
  })

  it('旧账号读取内容时按访客处理，不能修改内容和标签', async () => {
    vi.stubGlobal('setResponseHeader', vi.fn())
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { siteUrl: '127.0.0.1' } }))
    const { default: middleware } = await import('~/server/middleware/auth')
    async function request(sid: string, path: string, method: string) {
      const context: { user?: unknown } = {}
      await middleware({ path, method, sid, context } as unknown as Parameters<typeof middleware>[0])
      return context.user
    }
    expect(await request('old', '/api/contents', 'GET')).toBeFalsy()
    for (const path of ['/api/contents/1', '/api/tags/1']) {
      await expect(request('old', path, 'DELETE')).rejects.toMatchObject({ statusCode: 401 })
      expect(await request('current', path, 'DELETE')).toEqual({ id: 2, username: 'owner' })
    }
  })
})

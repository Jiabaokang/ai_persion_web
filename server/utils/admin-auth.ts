import { and, eq, gt } from 'drizzle-orm'
import { useDB } from './db'
import { sessions, users } from './schema'
import { hashSessionId } from './session'

export function getAdminUsername() {
  return process.env.ADMIN_USERNAME || (process.env.NODE_ENV === 'production' ? '' : 'admin')
}

// 每次读取会话都核对当前站点管理员，旧账号的有效 Cookie 不再授予写作权限。
export function findAdminSession(sid: string | undefined) {
  if (!sid) return null
  return useDB()
    .select({ id: users.id, username: users.username })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(
      eq(users.username, getAdminUsername()),
      eq(sessions.id, hashSessionId(sid)),
      gt(sessions.expiresAt, new Date()),
    ))
    .get() ?? null
}

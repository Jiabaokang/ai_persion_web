import { findAdminSession } from '~/server/utils/admin-auth'
import { getSessionIdFromCookie } from '~/server/utils/cookie'

export default defineEventHandler((event) => {
  const user = findAdminSession(getSessionIdFromCookie(event))
  if (!user) throw createError({ statusCode: 401, statusMessage: 'Not authenticated' })
  return user
})

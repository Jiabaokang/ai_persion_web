import { getSessionIdFromCookie } from '~/server/utils/cookie'
import { findAdminSession } from '~/server/utils/admin-auth'
import { assertValidMutationRequest, getSecurityHeaders } from '~/server/utils/security'
import { useApiRateLimiter } from '~/server/utils/rate-limit'

const ALWAYS_PROTECT = ['/api/upload', '/api/wechat']
const READ_WRITE_PATHS = ['/api/contents', '/api/tags']

function getClientIp(event: any) {
  return getRequestHeader(event, 'x-forwarded-for')?.split(',')[0]?.trim()
    || getRequestIP(event, { xForwardedFor: false })
    || 'unknown'
}

function assertSafeWriteRequest(event: any) {
  if (event.method === 'GET' || event.method === 'HEAD') return
  const config = useRuntimeConfig(event)
  const expectedOrigin = String(config.public.siteUrl).replace(/\/$/, '')
  const contentType = getRequestHeader(event, 'content-type')

  // DELETE has no JSON body, but it must still come from the configured site origin.
  if (event.method === 'DELETE') {
    if (getRequestHeader(event, 'origin') !== expectedOrigin) {
      throw createError({ statusCode: 403, statusMessage: 'Invalid request origin' })
    }
    return
  }

  try {
    assertValidMutationRequest({
      origin: getRequestHeader(event, 'origin'),
      expectedOrigin,
      contentType,
      contentLength: getRequestHeader(event, 'content-length'),
    })
  }
  catch (error: any) {
    const statusCode = error.message === 'Request body too large' ? 413 : 403
    throw createError({ statusCode, statusMessage: error.message })
  }
}

export default defineEventHandler(async (event) => {
  for (const [name, value] of Object.entries(getSecurityHeaders())) setResponseHeader(event, name, value)

  const path = event.path.toLowerCase()
  if (!path.startsWith('/api/')) return
  if (!useApiRateLimiter().allow(getClientIp(event))) {
    throw createError({ statusCode: 429, statusMessage: 'Too many requests, try later' })
  }
  assertSafeWriteRequest(event)

  const alwaysProtected = ALWAYS_PROTECT.some(prefix => path.startsWith(prefix))
  if (!alwaysProtected && !READ_WRITE_PATHS.some(prefix => path.startsWith(prefix))) return

  const user = findAdminSession(getSessionIdFromCookie(event))
  if (!user && (alwaysProtected || event.method !== 'GET')) {
    throw createError({ statusCode: 401, statusMessage: 'Not authenticated' })
  }
  event.context.user = user
})

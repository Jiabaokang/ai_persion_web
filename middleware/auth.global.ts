export default defineNuxtRouteMiddleware(async (to) => {
  // 笔记可公开阅读；私密内容仍由服务端逐条校验，写作区域要求登录。
  const protectedPaths = ['/inspiration', '/admin']
  if (!protectedPaths.some(p => to.path.toLowerCase().startsWith(p))) return
  const { user, fetchMe } = useAuth()
  // 每次进入写作区都向服务端确认权限，避免沿用已失效的本地登录状态。
  await fetchMe()
  if (!user.value) return navigateTo(`/login?redirect=${encodeURIComponent(to.fullPath)}`)
})

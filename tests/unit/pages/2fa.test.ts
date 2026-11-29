import { webcrypto } from 'node:crypto'
import { mount, flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TwoFactorPage from '../../../pages/2fa.vue'

const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'
let wrapper: ReturnType<typeof mount>

beforeEach(() => {
  vi.stubGlobal('crypto', webcrypto)
  vi.stubGlobal('useHead', vi.fn())
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
  vi.setSystemTime(59000)
  wrapper = mount(TwoFactorPage)
})

afterEach(() => {
  wrapper.unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function generate(input = secret) {
  await wrapper.get('textarea').setValue(input)
  await wrapper.get('form').trigger('submit')
  await vi.waitFor(() => expect(wrapper.get('[data-code]').text()).toBe('287082'))
}

describe('在线 2FA 页面', () => {
  it('批量生成并在 30 秒边界自动刷新，错误行独立反馈', async () => {
    await generate(`${secret}\nINVALID1`)
    expect(wrapper.text()).toContain('第 2 行')
    expect(wrapper.text()).toContain('无效的 Base32')
    expect(wrapper.text()).toContain('1 秒后更新')
    await vi.advanceTimersByTimeAsync(1000)
    await vi.waitFor(() => expect(wrapper.get('[data-code]').text()).toBe('359152'))
    expect(wrapper.text()).toContain('30 秒后更新')
  })

  it('编辑和清空立即移除旧码，停止刷新', async () => {
    await generate()
    await wrapper.get('textarea').setValue('MY')
    expect(wrapper.find('[data-code]').exists()).toBe(false)
    await generate()
    await wrapper.get('[data-clear]').trigger('click')
    expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toBe('')
    expect(wrapper.find('[data-code]').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(30000)
    expect(wrapper.find('[data-code]').exists()).toBe(false)
  })

  it('清空后正在进行的计算不得恢复旧结果', async () => {
    const original = webcrypto.subtle.sign.bind(webcrypto.subtle)
    let finish!: () => void
    const waiting = new Promise<void>((resolve) => {
      finish = resolve
    })
    const sign = vi.spyOn(webcrypto.subtle, 'sign').mockImplementation(async (...args) => {
      await waiting
      return original(...args)
    })
    await wrapper.get('textarea').setValue(secret)
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(sign).toHaveBeenCalled())
    await wrapper.get('[data-clear]').trigger('click')
    finish()
    await sign.mock.results[0]!.value
    await flushPromises()
    expect(wrapper.find('[data-code]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('正在生成')
  })

  it('复制当前验证码并反馈；权限失败时允许手动复制', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    await generate()
    await wrapper.get('[data-copy]').trigger('click')
    await vi.waitFor(() => expect(wrapper.get('[role="status"]').text()).toContain('已复制'))
    expect(writeText).toHaveBeenCalledWith('287082')
    writeText.mockRejectedValue(new Error('denied'))
    await wrapper.get('[data-copy]').trigger('click')
    await vi.waitFor(() => expect(wrapper.get('[role="status"]').text()).toContain('请手动选择'))
  })

  it('不支持安全计算时给出可操作的提示', async () => {
    vi.stubGlobal('crypto', {})
    await wrapper.get('textarea').setValue(secret)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('HTTPS')
    expect(wrapper.find('[data-code]').exists()).toBe(false)
  })

  it('设备时间跳到下一周期时不复制过期验证码', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    await generate()
    vi.setSystemTime(60000)
    await wrapper.get('[data-copy]').trigger('click')
    await vi.waitFor(() =>
      expect(wrapper.get('[role="status"]').text()).toContain('请再次点击复制'),
    )
    expect(writeText).not.toHaveBeenCalled()
    expect(wrapper.get('[data-code]').text()).toBe('359152')
    await wrapper.get('[data-copy]').trigger('click')
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith('359152'))
  })

  it('页面离开时清除密钥，浏览器后退缓存不保留输入', async () => {
    await generate()
    window.dispatchEvent(new Event('pagehide'))
    await flushPromises()
    expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toBe('')
    expect(wrapper.find('[data-code]').exists()).toBe(false)
  })

  it('限制批量数量，保留输入以供修改', async () => {
    const input = Array.from({ length: 51 }, () => secret).join('\n')
    await wrapper.get('textarea').setValue(input)
    await wrapper.get('form').trigger('submit')
    expect(wrapper.get('[role="alert"]').text()).toContain('最多 50')
    expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toBe(input)
  })
})

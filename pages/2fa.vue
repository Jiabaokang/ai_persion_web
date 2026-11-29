<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { generateTotp, parseTotpInput } from '~/utils/totp'
import type { TotpOptions } from '~/utils/totp'

interface Result {
  line: number
  options?: TotpOptions
  code: string
  error: string
  counter: number
}

useHead({
  title: '在线 2FA · 智识花园',
  meta: [
    {
      name: 'description',
      content: '在浏览器本地生成双重验证动态验证码，支持自动刷新与复制，不上传或保存密钥。',
    },
  ],
})

const input = ref('')
const results = ref<Result[]>([])
const now = ref(0)
const busy = ref(false)
const formError = ref('')
const feedback = ref('')
let revision = 0
let refreshId = 0
let timer: ReturnType<typeof setInterval> | undefined

// 输入变化即撤销旧结果，防止异步计算完成后恢复旧验证码。
function resetResults() {
  revision++
  results.value = []
  busy.value = false
  formError.value = ''
  feedback.value = ''
}

function clear() {
  input.value = ''
  resetResults()
}

// 每秒校准本机时间，仅在周期变化时重新计算，后台恢复后也能追上当前周期。
async function refreshCodes() {
  const version = revision
  const request = ++refreshId
  const timestamp = Date.now()
  now.value = timestamp
  const updated = await Promise.all(
    results.value.map(async (result) => {
      if (!result.options || result.error) return result
      const counter = Math.floor(timestamp / 1000 / result.options.period)
      if (result.counter === counter) return result
      try {
        return { ...result, code: await generateTotp(result.options, timestamp), counter }
      }
      catch {
        return {
          ...result,
          code: '',
          error: '无法安全生成验证码，请使用支持 Web Crypto 的浏览器并通过 HTTPS 访问。',
        }
      }
    }),
  )
  if (version === revision && request === refreshId) results.value = updated
}

async function generate() {
  resetResults()
  const lines = input.value
    .split(/\r?\n/)
    .map((value, index) => ({ value: value.trim(), line: index + 1 }))
    .filter(item => item.value)
  if (!lines.length || lines.length > 50 || input.value.length > 20000) {
    formError.value = '请输入密钥，每行一个；一次最多 50 个，总长度不超过 20000 字符。'
    return
  }
  results.value = lines.map(({ value, line }) => {
    try {
      return { line, options: parseTotpInput(value), code: '', error: '', counter: -1 }
    }
    catch (error) {
      return { line, code: '', error: (error as Error).message, counter: -1 }
    }
  })
  const version = revision
  busy.value = true
  await refreshCodes()
  if (version === revision) busy.value = false
}

async function copy(result: Result) {
  if (!result.options || !result.code) return
  if (result.counter !== Math.floor(Date.now() / 1000 / result.options.period)) {
    const version = revision
    await refreshCodes()
    if (version === revision) feedback.value = '验证码已更新，请再次点击复制。'
    return
  }
  const version = revision
  try {
    await navigator.clipboard.writeText(result.code)
    if (version === revision) feedback.value = `第 ${result.line} 行验证码已复制。`
  }
  catch {
    if (version === revision) feedback.value = '复制失败，请手动选择验证码并复制。'
  }
}

function isCurrent(result: Result) {
  return !!result.options && result.counter === Math.floor(now.value / 1000 / result.options.period)
}

onMounted(() => {
  now.value = Date.now()
  timer = setInterval(() => {
    void refreshCodes()
  }, 1000)
  window.addEventListener('pagehide', clear)
})

onBeforeUnmount(() => {
  clearInterval(timer)
  window.removeEventListener('pagehide', clear)
  clear()
})
</script>

<template>
  <!-- 在线验证码工作台：输入与结果只保留在当前页面内存。 -->
  <div class="totp-page editorial-index">
    <header class="editorial-index__header">
      <div>
        <p class="paper-kicker">
          日常工具 / 01
        </p>
        <h1>在线 2FA</h1>
      </div>
      <p>在这里，获取此刻的验证码。<br>密钥留在你的浏览器里。</p>
    </header>

    <div class="totp-workspace">
      <section
        class="totp-sheet paper-surface"
        aria-labelledby="totp-input-title"
      >
        <div class="totp-section-heading">
          <h2 id="totp-input-title">
            输入验证密钥
          </h2>
          <span class="totp-local"><span
            class="i-carbon-locked"
            aria-hidden="true"
          /> 本地计算</span>
        </div>
        <form @submit.prevent="generate">
          <label for="totp-secret">2FA 密钥或 otpauth 链接</label>
          <p
            id="totp-input-help"
            class="totp-help"
          >
            每行一个，最多 50 个。普通密钥生成 6 位验证码，每 30 秒更新。
          </p>
          <textarea
            id="totp-secret"
            v-model="input"
            rows="6"
            maxlength="20000"
            autocomplete="off"
            autocapitalize="off"
            :spellcheck="false"
            aria-describedby="totp-input-help totp-privacy"
            :aria-invalid="!!formError"
            placeholder="粘贴你的 2FA 密钥"
            @input="resetResults"
          />
          <p
            v-if="formError"
            class="totp-error"
            role="alert"
          >
            {{ formError }}
          </p>
          <div class="totp-actions">
            <button
              class="totp-primary"
              type="submit"
              :disabled="busy || !input.trim()"
            >
              {{ busy ? '正在生成…' : '获取验证码' }}
              <span
                class="i-carbon-arrow-right"
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              data-clear
              :disabled="!input && !results.length"
              @click="clear"
            >
              清空
            </button>
          </div>
        </form>
        <section
          v-if="results.length"
          class="totp-results"
          aria-labelledby="totp-results-title"
          :aria-busy="busy"
        >
          <div class="totp-section-heading">
            <h2 id="totp-results-title">
              当前验证码
            </h2>
            <span class="paper-muted">自动更新 · 无需重复获取</span>
          </div>
          <div class="totp-result-grid">
            <article
              v-for="result in results"
              :key="result.line"
              class="totp-result paper-surface"
            >
              <p class="totp-result-label">
                第 {{ result.line }} 行
              </p>
              <p
                v-if="result.error"
                class="totp-error"
                role="alert"
              >
                {{ result.error }}
              </p>
              <template v-else>
                <div class="totp-code-row">
                  <strong
                    v-if="result.code && isCurrent(result)"
                    class="totp-code"
                    data-code
                  >{{
                    result.code
                  }}</strong>
                  <span
                    v-else
                    class="paper-muted"
                  >正在生成…</span>
                  <button
                    type="button"
                    data-copy
                    :aria-label="`复制第 ${result.line} 行验证码`"
                    :disabled="!result.code || !isCurrent(result)"
                    @click="copy(result)"
                  >
                    复制
                  </button>
                </div>
                <p
                  v-if="result.options"
                  class="totp-countdown"
                >
                  {{ result.options.period - (Math.floor(now / 1000) % result.options.period) }}
                  秒后更新
                  <span>{{ result.options.digits }} 位 / {{ result.options.period }} 秒</span>
                </p>
                <progress
                  v-if="result.options"
                  :max="result.options.period"
                  :value="result.options.period - (Math.floor(now / 1000) % result.options.period)"
                  aria-label="验证码剩余有效秒数"
                />
              </template>
            </article>
          </div>
        </section>
        <p
          class="totp-feedback"
          role="status"
          aria-live="polite"
        >
          {{ feedback }}
        </p>
        <p
          id="totp-privacy"
          class="totp-privacy"
        >
          密钥不上传、不保存。刷新或离开页面后，需要重新输入。
        </p>
      </section>

      <aside
        class="totp-guide"
        aria-labelledby="totp-guide-title"
      >
        <p class="paper-kicker">
          使用小记
        </p>
        <h2 id="totp-guide-title">
          一把密钥，一次验证
        </h2>
        <ol>
          <li>从已开启双重验证的服务中，复制设置时提供的密钥。</li>
          <li>粘贴密钥并获取验证码，复制到对应服务完成验证。</li>
          <li>接近到期时，等下一组验证码更新后再使用。</li>
        </ol>
        <p>验证码依赖设备时间。若验证失败，请先检查系统日期与时间是否自动同步。</p>
        <p class="totp-caution">
          密钥等同于验证器的凭证，请妥善保管，仅在可信设备上使用。
        </p>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.totp-workspace {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(230px, 1fr);
  gap: 32px;
  align-items: start;
}
.totp-sheet {
  padding: 28px;
}
.totp-section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 22px;
  flex-wrap: wrap;
}
.totp-section-heading h2,
.totp-guide h2 {
  font-size: 1.25rem;
  font-weight: 500;
}
.totp-local {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--accent-moss);
  font-size: 0.8rem;
}
.totp-sheet label {
  font-weight: 600;
  font-size: 0.9rem;
}
.totp-help,
.totp-privacy,
.totp-guide,
.totp-section-heading > .paper-muted {
  color: var(--ink-secondary);
  font-size: 0.85rem;
}
.totp-help {
  margin: 8px 0 14px;
}
.totp-sheet textarea {
  display: block;
  width: 100%;
  min-height: 160px;
  resize: vertical;
  padding: 14px;
  border: 1px solid var(--rule-strong);
  border-radius: var(--radius-sm);
  background: var(--paper-surface);
  color: var(--ink-primary);
  font-family: var(--font-mono);
  font-size: 0.9rem;
  overflow-wrap: anywhere;
}
.totp-sheet textarea::placeholder {
  color: var(--ink-secondary);
}
.totp-actions {
  display: flex;
  gap: 12px;
  margin-top: 18px;
}
.totp-actions button,
.totp-code-row button {
  min-height: 44px;
  padding: 10px 18px;
  border: 1px solid var(--rule-strong);
  border-radius: var(--radius-sm);
}
.totp-actions .totp-primary {
  display: inline-flex;
  gap: 16px;
  align-items: center;
  border-color: var(--accent-terracotta-dark);
  background: var(--accent-terracotta-dark);
  color: var(--paper-surface);
}
.totp-actions button:disabled,
.totp-code-row button:disabled {
  opacity: 0.5;
}
.totp-actions button:hover:not(:disabled),
.totp-code-row button:hover:not(:disabled) {
  border-color: var(--accent-terracotta);
}
.totp-privacy {
  border-top: 1px solid var(--rule-color);
  margin: 24px 0 0;
  padding-top: 16px;
}
.totp-guide {
  padding-top: 16px;
}
.totp-guide .paper-kicker {
  margin-bottom: 12px;
}
.totp-guide ol {
  padding-left: 20px;
  margin: 20px 0;
}
.totp-guide li {
  padding-left: 4px;
  margin-bottom: 12px;
}
.totp-caution {
  padding-top: 16px;
  border-top: 1px solid var(--rule-color);
}
.totp-results {
  margin-top: 36px;
  padding-top: 26px;
  border-top: 1px solid var(--rule-strong);
}
.totp-result-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 16px;
}
.totp-result {
  min-width: 0;
  padding: 22px;
}
.totp-result-label {
  margin-bottom: 12px;
  font-size: 0.8rem;
  color: var(--ink-secondary);
}
.totp-code-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.totp-code {
  font-family: var(--font-mono);
  font-size: clamp(1.7rem, 3vw, 2.25rem);
  letter-spacing: 0.07em;
  font-variant-numeric: tabular-nums;
  user-select: all;
}
.totp-code-row button {
  font-size: 0.85rem;
}
.totp-countdown {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.8rem;
  color: var(--ink-secondary);
  margin: 16px 0 8px;
  font-variant-numeric: tabular-nums;
}
.totp-result progress {
  display: block;
  width: 100%;
  height: 4px;
  border: 0;
  accent-color: var(--accent-moss);
  background: var(--paper-muted);
}
.totp-result progress::-webkit-progress-bar {
  background: var(--paper-muted);
}
.totp-result progress::-webkit-progress-value {
  background: var(--accent-moss);
}
.totp-result progress::-moz-progress-bar {
  background: var(--accent-moss);
}
.totp-error {
  margin: 12px 0 0;
  color: var(--accent-terracotta-dark);
  font-size: 0.85rem;
}
.totp-feedback {
  min-height: 1.7em;
  margin: 18px 0 0;
  color: var(--ink-secondary);
  font-size: 0.9rem;
}
@media (max-width: 900px) {
  .totp-workspace {
    grid-template-columns: 1fr;
    gap: 24px;
  }
  .totp-guide {
    padding-top: 0;
  }
}
@media (max-width: 640px) {
  .totp-sheet {
    padding: 20px;
  }
  .totp-result {
    padding: 18px;
  }
}
</style>

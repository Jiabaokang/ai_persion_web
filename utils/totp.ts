export interface TotpOptions {
  secret: Uint8Array<ArrayBuffer>
  algorithm: 'SHA-1' | 'SHA-256' | 'SHA-512'
  digits: number
  period: number
}

// 严格验证 Base32，避免把拼错的密钥静默解码成另一把密钥。
export function parseTotpInput(input: string): TotpOptions {
  let secret = input.trim()
  let algorithm: TotpOptions['algorithm'] = 'SHA-1'
  let digits = 6
  let period = 30
  if (/^otpauth:/i.test(secret)) {
    try {
      const uri = new URL(secret)
      decodeURIComponent(uri.pathname)
      if (uri.protocol !== 'otpauth:' || uri.hostname !== 'totp') throw new Error()
      const algorithms: Record<string, TotpOptions['algorithm']> = {
        SHA1: 'SHA-1',
        SHA256: 'SHA-256',
        SHA512: 'SHA-512',
      }
      algorithm = algorithms[(uri.searchParams.get('algorithm') ?? 'SHA1').toUpperCase()]!
      digits = Number(uri.searchParams.get('digits') ?? 6)
      const interval = uri.searchParams.get('period') ?? '30'
      period = Number(interval)
      if (
        !algorithm
        || ![6, 8].includes(digits)
        || !/^\d+$/.test(interval)
        || period < 1
        || period > 300
      )
        throw new Error()
      secret = uri.searchParams.get('secret') ?? ''
    }
    catch {
      throw new Error('无效的 TOTP 链接：请检查类型、算法、位数和周期。')
    }
  }

  const normalized = secret.replace(/\s/g, '').toUpperCase()
  const raw = normalized.replace(/=+$/, '')
  const remainder = raw.length % 8
  if (
    !raw
    || normalized.length > 4096
    || !/^[A-Z2-7]+={0,6}$/.test(normalized)
    || ![0, 2, 4, 5, 7].includes(remainder)
    || (normalized.includes('=') && normalized.length !== Math.ceil(raw.length / 8) * 8)
  ) {
    throw new Error('无效的 Base32 密钥，请只输入字母 A–Z 和数字 2–7。')
  }
  const bytes = new Uint8Array(Math.floor((raw.length * 5) / 8))
  let buffer = 0
  let bits = 0
  let index = 0
  for (const char of raw) {
    buffer = (buffer << 5) | 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(char)
    bits += 5
    if (bits >= 8) {
      bits -= 8
      bytes[index++] = (buffer >>> bits) & 255
      buffer &= (1 << bits) - 1
    }
  }
  if (buffer !== 0) throw new Error('密钥末尾编码无效，请检查是否复制完整。')
  return { secret: bytes, algorithm, digits, period }
}

// 使用浏览器内置 HMAC 实现 RFC 6238；密钥不离开当前页面。
export async function generateTotp(options: TotpOptions, now = Date.now()): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error('当前浏览器不支持安全计算，请通过 HTTPS 访问。')
  const counter = new ArrayBuffer(8)
  new DataView(counter).setBigUint64(0, BigInt(Math.floor(now / 1000 / options.period)))
  const key = await crypto.subtle.importKey(
    'raw',
    options.secret,
    { name: 'HMAC', hash: options.algorithm },
    false,
    ['sign'],
  )
  const hash = new Uint8Array(await crypto.subtle.sign('HMAC', key, counter))
  const offset = hash[hash.length - 1]! & 15
  const value = new DataView(hash.buffer).getUint32(offset) & 0x7fffffff
  return String(value % 10 ** options.digits).padStart(options.digits, '0')
}

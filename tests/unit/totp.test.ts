// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { generateTotp, parseTotpInput } from '../../utils/totp'

const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'

describe('TOTP', () => {
  it.each([
    [59, '94287082'],
    [1111111109, '07081804'],
    [1111111111, '14050471'],
    [1234567890, '89005924'],
    [2000000000, '69279037'],
    [20000000000, '65353130'],
  ])('匹配 RFC 6238 SHA1 向量 %i', async (seconds, code) => {
    const options = parseTotpInput(`otpauth://totp/Test?secret=${secret}&digits=8`)
    expect(await generateTotp(options, seconds * 1000)).toBe(code)
  })

  it('普通密钥默认生成 6 位，支持小写和分组空格', async () => {
    expect(
      await generateTotp(parseTotpInput(secret.toLowerCase().replace(/(.{4})/g, '$1 ')), 59000),
    ).toBe('287082')
  })

  it.each([
    ['SHA256', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA', '46119246'],
    [
      'SHA512',
      'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNA',
      '90693936',
    ],
  ])('支持 URI 的 %s', async (algorithm, key, code) => {
    expect(
      await generateTotp(
        parseTotpInput(`otpauth://totp/Test?secret=${key}&algorithm=${algorithm}&digits=8`),
        59000,
      ),
    ).toBe(code)
  })

  it('按周期边界更新，并保留验证码前导零', async () => {
    const options = parseTotpInput(secret)
    expect(await generateTotp(options, 29999)).toBe('755224')
    expect(await generateTotp(options, 30000)).toBe('287082')
    expect(await generateTotp(options, 1111111109000)).toBe('081804')
    expect(
      await generateTotp(parseTotpInput(`otpauth://totp/Test?secret=${secret}&period=60`), 59000),
    ).toBe('755224')
  })

  it('接受正确 Base32 填充', () => {
    expect(parseTotpInput('MY======').secret).toEqual(new Uint8Array([102]))
  })

  it.each([
    '',
    'ABC1',
    'A',
    'MZ',
    'MY=',
    'MY======A',
    'A'.repeat(4097),
    'otpauth://hotp/Test?secret=MY',
    'otpauth://totp/Test',
    'otpauth://totp/Test?secret=MY&algorithm=MD5',
    'otpauth://totp/Test?secret=MY&digits=7',
    'otpauth://totp/Test?secret=MY&period=0',
    'otpauth://totp/Test?secret=MY&period=1.5',
    'otpauth://totp/Test?secret=MY&period=301',
    'otpauth://totp/%GG?secret=MY',
  ])('拒绝无效输入 %#', (input) => {
    expect(() => parseTotpInput(input)).toThrow()
  })
})

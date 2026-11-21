import { pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto'
export const ITERATIONS = 600000
const pattern = /^pbkdf2-sha256\$(600000|[7-9]\d{5}|1000000)\$([0-9a-f]{32})\$([0-9a-f]{64})$/
export function isCredentialHash(value: unknown): value is string {
  return typeof value === 'string' && value === value.trim() && pattern.test(value)
}
export function hashCredential(value: string): string {
  const salt = randomBytes(16)
  return ['pbkdf2-sha256', ITERATIONS, salt.toString('hex'), pbkdf2Sync(value, salt, ITERATIONS, 32, 'sha256').toString('hex')].join('$')
}
const dummy = hashCredential(randomBytes(32).toString('hex'))
export function verifyCredential(input: string, stored: unknown): boolean {
  const valid = isCredentialHash(stored)
  const parts = (valid ? stored as string : dummy).split('$')
  const actual = pbkdf2Sync(input, Buffer.from(parts[2], 'hex'), Number(parts[1]), 32, 'sha256')
  return timingSafeEqual(actual, Buffer.from(parts[3], 'hex')) && valid
}

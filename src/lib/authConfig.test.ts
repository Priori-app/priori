import { expect, it } from 'vitest'
import { publicSupabaseConfig, safeCallbackLocation } from './authConfig'
it('aceita chave pública e HTTP apenas em loopback', () => {
  expect(
    publicSupabaseConfig('http://127.0.0.1:54321/', 'sb_publishable_fixture')
      ?.loopback,
  ).toBe(true)
  expect(
    publicSupabaseConfig('https://example.com', 'sb_publishable_fixture')
      ?.loopback,
  ).toBe(false)
  expect(
    publicSupabaseConfig('http://example.com', 'sb_publishable_fixture'),
  ).toBeNull()
  expect(
    publicSupabaseConfig(
      'https://example.com@alias.example',
      'sb_publishable_fixture',
    ),
  ).toBeNull()
  expect(
    publicSupabaseConfig('https://example.com', 'sb_secret_fixture'),
  ).toBeNull()
  expect(
    publicSupabaseConfig(
      'https://example.com',
      undefined,
      'header.' + btoa('{"role":"anon"}') + '.sig',
    ),
  ).not.toBeNull()
})
it('limpa artefatos de callback e preserva a rota hash', () => {
  expect(
    safeCallbackLocation('https://example.com/?code=x&refresh_token=y#/entrar')
      .href,
  ).toBe('https://example.com/#/entrar')
  expect(
    safeCallbackLocation('https://example.com/#access_token=x&refresh_token=y')
      .href,
  ).toBe('https://example.com/')
})

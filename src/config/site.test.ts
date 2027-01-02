import { expect, it } from 'vitest'
import { externalUrl, site, whatsappUrl } from './site'
it('publica o catálogo real sem contatos fictícios ou oportunidades simuladas', () => {
  expect(site.services.map((offer) => offer.status)).toEqual(
    Array(7).fill('ativo'),
  )
  expect(site.kits.map((offer) => offer.status)).toEqual(
    Array(5).fill('em_breve'),
  )
  expect(site.team).toHaveLength(1)
  expect(site.projects).toEqual([])
  expect(site.contactEmail).toBe('')
  expect(site.commercialForm).toBe('')
  expect(whatsappUrl('Olá')).toBeUndefined()
  expect(externalUrl(site.application)).toBeUndefined()
  expect(externalUrl(site.payment.pix)).toBeUndefined()
})

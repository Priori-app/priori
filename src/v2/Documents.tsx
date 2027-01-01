import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { snapshot, type Project, type Fields } from '../lib/storage'
import { downloadBlob } from '../lib/browser'
import { Form, type Props } from './Desk'
export const protocol = [
  'Introdução e justificativa',
  'Pergunta',
  'Objetivo geral',
  'Elegibilidade · critérios de inclusão e exclusão',
  'Estratégia de busca',
  'Seleção e conflitos',
  'Extração e desfechos',
  'Risco de viés',
  'Análise estatística',
  'Cronograma',
]
const manuscript = [
  'Título',
  'Resumo',
  'Introdução',
  'Métodos',
  'Resultados',
  'Discussão',
  'Conclusão',
  'Referências',
]
export function freeze(p: Project, section: string, names: string[]) {
  const data: Fields = {}
  for (const name of [...names, 'Responsável', 'Justificativa da versão'])
    data[name] = p.data[name] ?? ''
  return snapshot(p, section, data)
}
export async function word(data: Fields) {
  const { zipSync, strToU8 } = await import('fflate')
  const paragraphs = Object.entries(data)
    .flat()
    .flatMap((s) => s.split('\n'))
    .map(
      (line) =>
        '<w:p><w:r><w:t>' +
        line
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;')
          .replaceAll('>', '&gt;') +
        '</w:t></w:r></w:p>',
    )
    .join('')
  return zipSync({
    '[Content_Types].xml': strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    ),
    '_rels/.rels': strToU8(
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    ),
    'word/document.xml': strToU8(
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
        paragraphs +
        '</w:body></w:document>',
    ),
  })
}
export function Documents({ p, save, patch }: Props) {
  const section = useLocation().pathname.endsWith('protocolo')
    ? 'Protocolo'
    : 'Manuscrito'
  const names = section === 'Protocolo' ? protocol : manuscript
  const [id, setId] = useState('')
  const versions = p.history.filter((v) => v.section === section)
  const selected = versions.find((v) => v.id === id)
  const data = Object.fromEntries(names.map((k) => [k, p.data[k] ?? '']))
  return (
    <>
      {(section === 'Protocolo'
        ? [
            { title: 'Pergunta e justificativa', fields: names.slice(0, 3) },
            { title: 'Desenho e métodos', fields: names.slice(3, 9) },
            {
              title: 'Planejamento e versão',
              fields: [...names.slice(9), 'Justificativa da versão'],
            },
          ]
        : [
            { title: 'Título e resumo', fields: names.slice(0, 2) },
            { title: 'Estrutura IMRaD', fields: names.slice(2, 6) },
            {
              title: 'Conclusão, referências e versão',
              fields: [...names.slice(6), 'Justificativa da versão'],
            },
          ]
      ).map(({ title, fields }) => (
        <section className="panel stack" key={title}>
          <h2>{title}</h2>
          <Form data={p.data} change={patch} names={fields} />
        </section>
      ))}
      <div className="cluster">
        <button
          className="button primary"
          onClick={() => save(freeze(p, section, names))}
        >
          Salvar versão
        </button>
        <button
          className="button"
          onClick={async () =>
            downloadBlob(
              new Blob([new Uint8Array(await word(data))]),
              section + '.docx',
            )
          }
        >
          Word
        </button>
        <button className="button" onClick={() => print()}>
          Imprimir PDF
        </button>
      </div>
      <div className="print-document">
        {Object.entries(data).map(([k, v]) => (
          <section key={k}>
            <h2>{k}</h2>
            <pre>{v}</pre>
          </section>
        ))}
      </div>
      <label>
        Histórico
        <select value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Selecione a versão</option>
          {versions.map((v) => (
            <option key={v.id} value={v.id}>
              {v.date}
            </option>
          ))}
        </select>
      </label>
      {selected && (
        <>
          <pre>{JSON.stringify(selected.data, null, 2)}</pre>
          <button
            className="button"
            onClick={() =>
              save(
                freeze(
                  {
                    ...p,
                    data: {
                      ...p.data,
                      ...selected.data,
                      'Justificativa da versão': 'Restaurada ' + id,
                    },
                  },
                  section,
                  names,
                ),
              )
            }
          >
            Restaurar em nova versão
          </button>
        </>
      )}
      {section === 'Protocolo' && (
        <p>
          Antes do registro em PROSPERO ou OSF, confira elegibilidade da
          revisão, equipe, critérios, desfechos e plano de análise. Campos
          pendentes:{' '}
          {names.filter((k) => !p.data[k]?.trim()).join(', ') || 'nenhum'}
        </p>
      )}
    </>
  )
}

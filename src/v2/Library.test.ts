import 'fake-indexeddb/auto'
import {it,expect} from 'vitest'
import {parseRefs} from './Library'
import {create,commit,designs,page,entry} from '../lib/storage'
it('interpreta quatro formatos',()=>{
 for(const [ext,text] of [['ris','TY  - JOUR\nTI  - Saúde\nER  -'],['nbib','PMID- 1\nTI  - Saúde'],['csv','Title\nSaúde'],['bib','@article{key,title={Saúde}}']])expect(parseRefs(text,'teste.'+ext)[0].title).toBe('Saúde')
})
it('pagina 5500 referências sintéticas',async()=>{
 const p=create('bench','Sintético',designs[0])
 await commit(p,Array.from({length:5500},(_,i)=>entry(p.id,'Teste '+i)))
 expect((await page(p,5450)).rows).toHaveLength(50)
},20000)

import 'fake-indexeddb/auto'
import {it,expect} from 'vitest'
import {create,commit,entry,page,migrate,backup,restore,clear,list,designs} from './index'
it('isola contas e projetos, recusa revisão antiga e restaura uma cópia',async()=>{
 for(const d of designs)expect(create('a','Projeto',d).design).toBe(d)
 const p=create('a','A',designs[0])
 const saved=await commit(p,[entry(p.id,'Referência')])
 await expect(commit(p)).rejects.toThrow()
 const copy=await restore('b',await backup(saved))
 expect(copy.id).not.toBe(p.id)
 expect((await page(copy)).total).toBe(1)
 await clear('a')
 expect(await list('a')).toHaveLength(0)
 expect(await list('b')).toHaveLength(1)
})
it('recusa legado inválido e não duplica migração',async()=>{
 await expect(migrate([null,'{}',null])).rejects.toThrow()
 await migrate([null,'[]',null])
 await expect(migrate([null,'[]',null])).rejects.toThrow()
})

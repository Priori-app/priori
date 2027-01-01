import {it,expect} from 'vitest'
import {continuous,pool} from '../advanced'
it('valida MD, g aproximado e variâncias',()=>{
 const args=[4,2,10,2,2,10]
 expect(continuous(args,false).variance).toBeCloseTo(.8,12)
 expect(continuous(args,true).value).toBeCloseTo(68/71,12)
 expect(()=>continuous([1,0,10,1,1,10],true)).toThrow()
})
it('REML com variância unitária igual estima variância amostral menos 1',()=>{
 const rows=[0,2,4].map(x=>continuous([x,1,2,0,1,2],false))
 const out=pool(rows,'linear','REML')
 expect(out.result.tau2).toBeCloseTo(3,8)
 expect(out.prediction[1]).toBeCloseTo(2+12.706204736*Math.sqrt(3+4/3),5)
 expect(pool(rows,'linear','DL').result.tau2).toBeCloseTo(3)
})

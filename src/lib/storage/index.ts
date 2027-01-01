import { openDB, type DBSchema } from 'idb'
import { z } from 'zod'
import {readArticles} from '../screening'
import {readDraft} from '../search'
import {readForest} from '../forest'
import {keys} from '../browser'

export const designs=['Revisão sistemática','Revisão integrativa','Revisão de escopo','Revisão narrativa','Metanálise','Estudo transversal','Estudo de coorte','Ensaio clínico','Relato de caso'] as const
const fields=z.record(z.string().refine(k=>!['__proto__','constructor','prototype'].includes(k)),z.string())
export type Fields=z.infer<typeof fields>
const version=z.object({id:z.uuid(),section:z.string(),date:z.string(),data:fields})
const projects=z.object({schema:z.literal(2),id:z.uuid(),owner:z.string(),title:z.string().trim().min(1),design:z.enum(designs),revision:z.int().nonnegative(),updated:z.string(),data:fields,history:z.array(version)})
export type Project=z.infer<typeof projects>
const record=z.object({id:z.string().min(1),project:z.uuid(),report:z.uuid(),study:z.uuid(),title:z.string().trim().min(1),data:fields})
export type Entry=z.infer<typeof record>
export const bundle=z.object({project:projects,records:z.array(record)}).refine(b=>b.records.every(r=>r.project===b.project.id)&&new Set(b.records.map(r=>r.id)).size===b.records.length)
export type Bundle=z.infer<typeof bundle>
interface Database extends DBSchema{
 projects:{key:string,value:Project,indexes:{owner:string}}
 records:{key:[string,string],value:Entry,indexes:{project:string}}
 legacy:{key:string,value:string}
}
const database=()=>openDB<Database>('priori-v2',1,{upgrade(db){
 db.createObjectStore('projects',{keyPath:'id'}).createIndex('owner','owner')
 db.createObjectStore('records',{keyPath:['project','id']}).createIndex('project','project')
 db.createObjectStore('legacy')
}})
export function create(owner:string,title:string,design:Project['design']):Project{
 return projects.parse({schema:2,id:crypto.randomUUID(),owner,title,design,revision:0,updated:new Date().toISOString(),data:{},history:[]})
}
export function entry(project:string,title:string,data:Fields={}):Entry{
 return {id:crypto.randomUUID(),project,title,data,report:crypto.randomUUID(),study:crypto.randomUUID()}
}
export function snapshot(p:Project,section:string,data:Fields){
 return {...p,history:[...p.history,{id:crypto.randomUUID(),section,date:new Date().toISOString(),data:{...data}}]}
}
export async function list(owner:string){
 const db=await database()
 try{return (await db.getAllFromIndex('projects','owner',owner)).sort((a,b)=>b.updated.localeCompare(a.updated))}
 finally{db.close()}
}
export async function commit(p:Project,rows:Entry[]=[],remove:string[]=[],migration=false){
 const db=await database()
 try{
 const tx=db.transaction(['projects','records','legacy'],'readwrite')
 const store=tx.objectStore('projects')
 const current=await store.get(p.id)
 if((current?.revision??0)!==p.revision||current&&current.owner!==p.owner)throw Error('Alteração em outra aba. Exporte a cópia de emergência e recarregue.')
 if(migration&&await tx.objectStore('legacy').get(p.owner))throw Error('Migração já realizada.')
 const next={...p,revision:p.revision+1,updated:new Date().toISOString()}
 if(rows.some(r=>r.project!==p.id||!r.title.trim()))throw Error('Registro inválido ou de outro projeto.')
 const refs=tx.objectStore('records')
 try{
 await store.put(next)
 for(const row of rows)await refs.put(row)
 for(const id of remove)await refs.delete([p.id,id])
 if(migration){
 if(await refs.index('project').count(p.id)!==rows.length)throw Error('Falha de integridade')
 await tx.objectStore('legacy').put(p.id,p.owner)
 }
 await tx.done
 return next
 }catch(error){try{tx.abort()}catch{/* transação já encerrada */}await tx.done.catch(()=>{});throw error}
 }finally{db.close()}
}
export async function page(p:Project,offset=0,limit=50){
 const db=await database()
 try{
 const tx=db.transaction(['projects','records'])
 if((await tx.objectStore('projects').get(p.id))?.owner!==p.owner)throw Error('Projeto indisponível')
 const idx=tx.objectStore('records').index('project')
 const total=await idx.count(p.id)
 let cursor=await idx.openCursor(p.id)
 if(cursor&&offset)cursor=await cursor.advance(offset)
 const rows:Entry[]=[]
 while(cursor&&rows.length<limit){rows.push(cursor.value);cursor=await cursor.continue()}
 return {rows,total}
 }finally{db.close()}
}
export async function backup(project:Project):Promise<Bundle>{
 return {project,records:(await page(project,0,Infinity)).rows}
}
export async function restore(owner:string,value:unknown){
 const b=bundle.parse(value)
 const id=crypto.randomUUID()
 return commit({...b.project,id,owner,revision:0,title:b.project.title+' (cópia)'},b.records.map(r=>({...r,project:id})))
}
export function legacyData(){
 return [keys.search,keys.screening,keys.forest].map(key=>localStorage.getItem(key))
}
export async function migrate(raw:(string|null)[]){
 if(raw.length!==3||!raw.some(Boolean))throw Error('Sem dados antigos')
 const [a,b,c]=raw.map(x=>x?JSON.parse(x):null)
 const articles=readArticles(b??[])
 if(!articles||raw[0]&&!readDraft(a)||raw[2]&&!readForest(c))throw Error('Backup legado inválido')
 const p=create('local','Importação do MVP','Revisão sistemática')
 p.data={legacy:JSON.stringify(raw),search:raw[0]??'',forest:raw[2]??''}
 return commit(p,articles.map(item=>({...entry(p.id,item.title,{...item,example:String(item.example),legacyDecision:item.decision}),id:item.id})),[],true)
}
export async function clear(owner:string){
 const db=await database()
 try{
 const tx=db.transaction(['projects','records','legacy'],'readwrite')
 const store=tx.objectStore('projects')
 for(const id of await store.index('owner').getAllKeys(owner)){
 const rows=tx.objectStore('records')
 for(const key of await rows.index('project').getAllKeys(id))await rows.delete(key)
 await store.delete(id)
 }
 await tx.objectStore('legacy').delete(owner)
 await tx.done
 }finally{db.close()}
}

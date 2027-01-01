import {metaAnalysis,type StudyEffect,type Scale} from './index'
import {jStat} from 'jstat'
export function continuous(numbers:number[],standardized:boolean):StudyEffect{
 const [a,s,n,b,t,m]=numbers
 if(numbers.length!==6||!numbers.every(Number.isFinite)||![n,m].every(x=>Number.isSafeInteger(x)&&x>=2)||s<=0||t<=0)throw Error('Confira médias, DP positivos e amostras inteiras ≥ 2.')
 const df=n+m-2
 const pooled=Math.sqrt(((n-1)*s*s+(m-1)*t*t)/df)
 const value=standardized?(a-b)/pooled*(1-3/(4*df-1)):a-b
 const variance=standardized?1/n+1/m+value**2/(2*(n+m)):s*s/n+t*t/m
 const margin=1.95996398454*Math.sqrt(variance)
 if(!Number.isFinite(value+margin)||!Number.isFinite(value-margin)||variance<=0)throw Error('Limite numérico')
 return {value,transformed:value,variance,lower:value-margin,upper:value+margin}
}
function reml(rows:StudyEffect[]){
 function score(tau:number){
 const w=rows.map(r=>1/(r.variance+tau))
 const sum=w.reduce((a,b)=>a+b)
 const mu=rows.reduce((a,r,i)=>a+r.transformed*w[i]/sum,0)
 const result=rows.reduce((a,r,i)=>a+w[i]**2*((r.transformed-mu)**2+1/sum),0)-sum
 if(!Number.isFinite(result))throw Error('REML fora dos limites numéricos')
 return result
 }
 if(rows.length===1||score(0)<=0)return 0
 let lo=0,hi=Math.max(...rows.map(r=>r.variance))
 for(let i=0;i<100&&score(hi)>0;i++)hi*=2
 if(score(hi)>0)throw Error('REML não convergiu')
 for(let i=0;i<120;i++){
 const mid=(lo+hi)/2
 if(score(mid)>0)lo=mid
 else hi=mid
 if(hi-lo<=1e-10*hi)return hi
 }
 throw Error('REML não convergiu')
}
export function pool(rows:StudyEffect[],scale:Scale,model:string){
 const baseline=metaAnalysis(rows,scale,model==='DL'?'random':'fixed')
 const tau2=model==='REML'?reml(rows):baseline.tau2
 const adjusted=rows.map(r=>({...r,variance:r.variance+(model==='fixo'?0:tau2)}))
 const combined=model==='REML'?metaAnalysis(adjusted,scale,'fixed'):baseline
 const result={...baseline,pooled:combined.pooled,weights:combined.weights,tau2}
 let prediction:number[]=[]
 if(rows.length>=3&&model!=='fixo'){
 const se2=1/adjusted.reduce((sum,r)=>sum+1/r.variance,0)
 const margin=jStat.studentt.inv(.975,rows.length-2)*Math.sqrt(tau2+se2)
 const center=scale==='log'?Math.log(result.pooled.value):result.pooled.value
 prediction=[center-margin,center+margin].map(x=>scale==='log'?Math.exp(x):x)
 if(!prediction.every(v=>Number.isFinite(v)&&(scale!=='log'||v>0)))throw Error('Intervalo de predição fora dos limites')
 }
 return {result,prediction}
}

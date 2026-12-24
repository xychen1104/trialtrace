// Node 20+. All bundled records are fictional.
import {readFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {pathToFileURL} from 'node:url'

export const sample = [
  ['protocol:4','A','response',12,42,100],
  ['report:2','A','response',12,40,100],
  ['report:3','A','response',24,51,95],
  ['registry:5','B','response',12,21,50],
  ['report:7','B','response',12,21,50]
]
function validate([source,study,endpoint,week,events,total,...extra]) {
  if (extra.length || ![source,study,endpoint].every(s=>typeof s==='string' && s.trim()) ||
      ![week,events,total].every(Number.isSafeInteger) ||
      week<0 || events<0 || total<1 || events>total) throw Error('Invalid evidence row')
  return {source,study,endpoint,week,events,total}
}

export function review(rows, query) {
  const evidence=rows.map(validate)
  if(new Set(evidence.map(r=>r.source)).size!==evidence.length) throw Error('Duplicate source locator')
  const matches=evidence.filter(r=>r.study===query.study && r.endpoint===query.endpoint && r.week===query.week)
  const counts=new Set(matches.map(r=>r.events+'/'+r.total))
  const status=!matches.length?'missing':counts.size>1?'conflict':matches.length===1?'single':'consistent'
  return {query,status,requiresReview:status!=='consistent',
    result:counts.size===1?[...counts][0]:null, sources:matches,
    trace:{scanned:rows.length,matched:matches.length,distinctCounts:counts.size}}
}

// The model can select a locator, never supply numerical evidence.
export async function interpret(question, rows, send) {
  const keys=rows.map(validate).map(({study,endpoint,week})=>({study,endpoint,week}))
  const allowed=keys.filter(k=>[k.study,k.endpoint,String(k.week)].every(
    token=>question.toLowerCase().split(/[^a-z0-9]+/).includes(token.toLowerCase())))
  if(new Set(allowed.map(k=>JSON.stringify(k))).size!==1) return {status:'ambiguous',requiresReview:true}
  try {
    const q=await send(question,keys)
    if(!allowed.some(k=>Object.keys(k).every(field=>q[field]===k[field]))) throw Error()
    return review(rows,allowed[0])
  } catch {
    return {status:'unverified_query',requiresReview:true}
  }
}

async function model(question,keys) {
  const response=await fetch(process.env.MODEL_URL,{
    method:'POST',signal:AbortSignal.timeout(10000),
    headers:{'Content-Type':'application/json',...(process.env.MODEL_KEY?{Authorization:'Bearer '+process.env.MODEL_KEY}:{})},
    body:JSON.stringify({model:process.env.MODEL_NAME,response_format:{type:'json_object'},
      messages:[{role:'system',content:'Return the requested study, endpoint and integer week as one JSON object. Return {} if uncertain. Known keys: '+JSON.stringify(keys)},
        {role:'user',content:question}]})
  })
  if(!response.ok) throw Error('Model unavailable')
  return JSON.parse((await response.json()).choices[0].message.content)
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const {values:v}=parseArgs({options:Object.fromEntries(['file','study','endpoint','week','ask'].map(k=>[k,{type:'string'}]))})
  const rows=v.file?JSON.parse(readFileSync(v.file,'utf8')):sample
  const result=v.ask?await interpret(v.ask,rows,model):review(rows,
    {study:v.study??'A',endpoint:v.endpoint??'response',week:Number(v.week??12)})
  console.log(JSON.stringify(result,null,2))
}

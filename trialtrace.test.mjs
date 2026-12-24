import test from 'node:test'
import assert from 'node:assert/strict'
import {sample,review,interpret} from './trialtrace.mjs'
const q={study:'A',endpoint:'response',week:12}
const ask=send=>interpret('Study A response week 12',sample,send)
test('withholds conflicting counts',()=>{
  const r=review(sample,q)
  assert.equal(r.status,'conflict')
  assert.equal(r.result,null)
  assert.deepEqual(r.sources.map(s=>s.source),['protocol:4','report:2'])
})
test('isolates visits',()=>assert.equal(review(sample,{...q,week:24}).result,'51/95'))
test('flags single source',()=>assert.ok(review(sample.slice(0,1),q).requiresReview))
test('isolates studies',()=>assert.equal(review(sample,{...q,study:'B'}).status,'consistent'))
test('missing endpoint',()=>assert.equal(review(sample,{...q,endpoint:'other'}).status,'missing'))
test('equal rates with different denominators conflict',()=>assert.equal(review([sample[0],['x','A','response',12,21,50]],q).status,'conflict'))
test('duplicate locator',()=>assert.throws(()=>review([...sample,sample[0]],q)))
test('impossible count',()=>assert.throws(()=>review([['x','A','response',12,4,3]],q)))
test('model cannot overwrite counts',async()=>assert.equal((await ask(()=>({...q,events:99}))).result,null))
test('wrong visit',async()=>assert.equal((await ask(()=>({...q,week:24}))).status,'unverified_query'))
test('provider failure',async()=>assert.ok((await ask(()=>Promise.reject(Error()))).requiresReview))
test('multiple visits',async()=>assert.equal((await interpret('A response 12 and 24',sample,()=>q)).status,'ambiguous'))

import assert from 'node:assert/strict'
import crypto from 'node:crypto'

// This release's observed post-install delta is two daily-quote insertions.
// Never accept modifications/removals of existing records or study-table changes.
export function verifyRabbitExpressiveData(before,after){
 const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex')
 assert.deepEqual(Object.keys(after).sort(),Object.keys(before).sort(),'Database table set changed')
 const changed=Object.keys(before).filter(name=>hash(before[name])!==hash(after[name])).sort()
 if(!changed.length)return {allTablesExactMatch:true,allPreUpdateRowsPreserved:true,addedDailyQuoteRecords:0,changedTables:[]}
 assert.deepEqual(changed,['dailyQuotes','quoteHistory'],'Unexpected changed tables after installation')
 const added={}
 for(const name of changed){
  const oldHashes=new Set(before[name].map(hash)),newHashes=new Set(after[name].map(hash))
  assert.ok([...oldHashes].every(h=>newHashes.has(h)),`Existing ${name} records changed or disappeared`)
  added[name]=after[name].filter(row=>!oldHashes.has(hash(row)))
  assert.equal(added[name].length,1,`Unexpected number of new ${name} records`)
  assert.equal(after[name].length,before[name].length+1,`Unexpected ${name} count`)
 }
 const daily=added.dailyQuotes[0],history=added.quoteHistory[0]
 assert.equal(daily.date,'2026-12-10');assert.equal(history.date,daily.date)
 assert.equal(history.reason,'daily');assert.equal(history.quoteId,daily.quoteId)
 assert.equal(history.text,daily.text);assert.equal(history.shownAt,daily.updatedAt)
 assert.equal(daily.rotation,0);assert.equal(daily.attribution?.origin,'builtin')
 assert.deepEqual(daily.attribution,history.attribution)
 const quote=before.quotes.find(row=>row.id===daily.quoteId)
 assert.ok(quote,'New daily quote must reference an existing quote')
 assert.equal(daily.text,quote.text)
 return {allTablesExactMatch:false,allPreUpdateRowsPreserved:true,addedDailyQuoteRecords:2,changedTables:changed,learningTablesExactMatch:true,dailyQuoteId:daily.quoteId,date:daily.date,causeIndependentlyEstablished:false}
}

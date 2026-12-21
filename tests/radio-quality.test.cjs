const test=require('node:test');
const assert=require('node:assert/strict');
const {summarize,needsRetry,mergeObservations,safeCell}=require('../scripts/radio-quality.cjs');
const healthy={stream:'observed',track:'observed',program:'observed',logo:'observed'};
test('missing configuration and no current data are not confirmed failures',()=>{
  const row={...healthy,track:'not_configured',program:'no_data'};
  assert.equal(needsRetry(row),true);
  const merged=mergeObservations(row,row);
  assert.deepEqual(merged.alerts,[]);
  assert.deepEqual(merged.attention,['program']);
  assert.equal(summarize([merged]).alerts,0);
});
test('recoveries and repeat failures stay distinct',()=>{
  const merged=mergeObservations({...healthy,stream:'timeout',track:'error'},{...healthy,track:'error'});
  assert.deepEqual(merged.recovered,['stream']);
  assert.deepEqual(merged.alerts,['track']);
  assert.equal(summarize([merged]).alerts,1);
});
test('stream timeout twice is a diagnostic warning; healthy stations need no retry',()=>{
  const row={...healthy,stream:'timeout'};
  assert.equal(needsRetry(healthy),false);
  assert.deepEqual(mergeObservations(row,row).alerts,['stream']);
  assert.equal(needsRetry({...healthy,track:'not_configured'}),false);
  assert.equal(safeCell('a|<b>\nc'),'a/ b c');
});

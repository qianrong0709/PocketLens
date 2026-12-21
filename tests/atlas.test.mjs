import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {filterConfigurations,fieldValues,toggleSelection,normalizeSelection} from '../src/data/filter.mjs';
const data=JSON.parse(readFileSync(new URL('../src/data/atlas.json',import.meta.url)));
const {methods,configurations,sources}=data;
test('method, configuration and source identifiers are unique and references resolve',()=>{
 for(const records of [methods,configurations,sources])assert.equal(new Set(records.map(r=>r.id)).size,records.length);
 const mids=new Set(methods.map(m=>m.id)),sids=new Set(sources.map(s=>s.id));
 for(const c of configurations){assert(mids.has(c.methodId));for(const v of Object.values(c)){if(v&&typeof v==='object'&&'sourceId' in v){assert(sids.has(v.sourceId));assert(v.locator.length>0);assert(['reported','inferred','reviewed','documented','code_reviewed','unknown','not_reported'].includes(v.status));}}}
 for(const m of methods){assert(sids.has(m.sourceId));if(m.code==='Public')assert(sids.has(m.codeSourceId));}
});
test('combined filters match within one configuration, not across a method',()=>{
 assert.deepEqual(filterConfigurations(configurations,methods,{inputState:'Apo',inputs:'Holo protein'},'').map(c=>c.id),['apo2mol-pair']);
 assert.deepEqual(filterConfigurations(configurations,methods,{representations:'Voxel density',inputs:'Reference ligand'},'').map(c=>c.id),['voxbind-seed','ligan-prior']);
 assert.equal(filterConfigurations(configurations,methods,{task:'De novo',inputs:'Reference ligand'},'VoxBind').length,0);
});
test('Unknown is an explicit searchable category and code is method-scoped',()=>{
 const list=filterConfigurations(configurations,methods,{code:'Unknown'},'');assert(list.length>=2);assert(list.every(c=>fieldValues(c,'code',methods)[0]==='Unknown'));
 assert(filterConfigurations(configurations,methods,{pocketTreatment:'Unknown'},'').some(c=>c.methodId==='pidiff'));
});
test('search trims whitespace and ignores case',()=>{assert.equal(filterConfigurations(configurations,methods,{},'  APO2MOL  ').length,2);});
test('selection permits 2–4 unique configuration IDs and removes stale entries',()=>{
 let selected=[];configurations.slice(0,5).forEach(c=>selected=toggleSelection(selected,c.id));assert.equal(selected.length,4);
 assert.equal(toggleSelection(selected,selected[0]).length,3);
 assert.deepEqual(normalizeSelection([configurations[0].id,configurations[0].id,'missing'],configurations),[configurations[0].id]);
});
test('SeFMol is not classified as flexible protein; benchmark resources are not methods',()=>{
 assert.equal(configurations.find(c=>c.methodId==='sefmol').pocketTreatment.value,'Fixed pocket / ligand flexibility');
 for(const id of ['posebusters','plinder','molgenbench'])assert(!methods.some(m=>m.id===id));
});
test('served JSON equals the curated source and exact docking modes are never fabricated',()=>{
 assert.deepEqual(JSON.parse(readFileSync(new URL('../public/data/atlas.json',import.meta.url))),data);
 assert(configurations.every(c=>c.dockingProtocol.status==='unknown'));
});

test('one paper per method and complete evidence for all configurations', () => {
  assert(methods.length > 50);
  assert.equal(new Set(methods.map(m => m.sourceId)).size, methods.length);
  assert.deepEqual(new Set(configurations.map(c => c.methodId)), new Set(methods.map(m => m.id)));
  assert.match(data.catalogDigest, /^[a-f0-9]{64}$/);
  const refs = new Set(sources.map(s => s.id));
  for (const c of configurations) {
    assert.equal(c.scopeLabel, data.inputScopes[c.inputScope]);
    if (c.inputScope === 'entrypoint') assert(['documented', 'code_reviewed'].includes(c.inputs.status));
    for (const claim of c.evidence) assert(refs.has(claim.sourceId) && claim.locator && claim.statement);
    assert(c.atomCount.sourceId);
    for (const v of Object.values(c)) {
      if (v?.status) assert.equal(v.status === 'unknown', v.value === 'Unknown');
    }
  }
});
test('review mapping keeps non-pose methods and study-level evidence separate', () => {
  const byTable = n => new Set(filterConfigurations(configurations, methods, {reviewTable:'Table '+n}).map(c => c.methodId));
  assert.equal(byTable(1).size, 29);
  assert.deepEqual(data.related.filter(m => m.review.tables.includes(1)).map(m => m.id), ['pgmg','ecloudgen']);
  assert(!methods.some(m => data.related.some(r => r.id === m.id)));
  assert.equal(byTable(4).size, 8);
  assert.deepEqual(byTable(4), new Set(methods.filter(m => m.study_evidence?.source === data.review).map(m => m.id)));
});
test('family, input scope and aliases select the intended workflows', () => {
  const search = (q, f={}) => filterConfigurations(configurations, methods, f, q);
  assert.deepEqual(search('flowr', {inputScope:'Entry point',inputs:'Reference ligand'}).map(c=>c.id), ['flowr-pdb']);
  assert.deepEqual(search('BInD').map(c=>c.id), ['bind-pocket','bind-ref']);
  assert.deepEqual(search('TopMT').map(c=>c.id), ['topmt-mapping','topmt-scaffold']);
  assert.equal(search('OMTRA').length, 3);
  assert.equal(search('DynamicFlow', {inputState:'Apo'}).length, 0);
  assert.equal(new Set(search('', {family:'Pocket adaptability'}).map(c=>c.methodId)).size, 4);
  assert.equal(search('ED2Mol', {inputScope:'Paper conditions'}).length, 1);
});

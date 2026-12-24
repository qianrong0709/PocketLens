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
 assert.deepEqual(filterConfigurations(configurations,methods,{representations:'Voxel density',inputs:'Reference ligand'},'').map(c=>c.id),['voxbind-denovo','voxbind-seed','ligan-prior']);
 assert.equal(filterConfigurations(configurations,methods,{task:'De novo',inputs:'Holo protein'},'Apo2Mol').length,1);
 assert.equal(filterConfigurations(configurations,methods,{inputs:'Reference ligand'},'fraggen').length,1);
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
 for (const c of configurations) {
   if (c.dockingProtocol.status === 'unknown') continue;
   if (['epmolgen-electrostatics','graphbp-atom'].includes(c.id)) {
     assert.equal(c.audit.protocol.status,'code_reviewed');
     assert.equal(c.dockingProtocol.status,'reported');
     assert.equal(c.dockingProtocol.sourceId,methods.find(m=>m.id===c.methodId).sourceId);
   } else assert.equal(c.audit?.protocol.status, c.dockingProtocol.status);
   const url = sources.find(s => s.id === c.dockingProtocol.sourceId)?.url;
   assert(c.audit.protocol.sources.some(ref => ref.source === url));
 }
 assert.equal(configurations.find(c=>c.id==='diffint-hbond').dockingProtocol.status,'unknown');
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
  assert.equal(search('ED2Mol', {inputScope:'Entry point'}).length, 1);
});

test('four-part audit covers all configurations and separates weight evidence from code', () => {
  const get = f => filterConfigurations(configurations, methods, f);
  const audited = get({audit:'Reviewed'});
  assert.equal(audited.length, 74);
  assert.equal(get({audit:'Outside review'}).length, 0);
  assert.equal(get({audit:'Reviewed',inputScope:'Entry point'}).length,66);
  assert.equal(get({weights:'File listed'}).length,56);
  assert.equal(get({weights:'Unverified'}).length,14);
  assert.deepEqual(get({audit:'Outside review',weights:'Unverified'}),[]);
  for (const c of audited) {
    for(const f of ['entry','weights','split','protocol']){
      const note=c.audit[f];
      assert.equal(c.auditLabels[f],data.auditLevels[note.status]);
      assert(data.auditLevels[note.status] && note.detail && note.sources.length);
      assert(note.sources.every(s=>s.source.startsWith('https://') && s.locator));
    }
  }
});
test('entry, weights, split and protocol filters intersect on the same workflow', () => {
  const criteria = {entry:'Code inspected',weights:'File listed',split:'Code inspected',protocol:'Code inspected'};
  const ids = f => filterConfigurations(configurations, methods, f).map(c => c.methodId).sort();
  const matches = filterConfigurations(configurations, methods, criteria);
  assert.equal(matches.length,45);
  assert.deepEqual(matches.filter(c=>c.methodId==='autofragdiff').map(c=>c.id),['autofragdiff-pocket']);
  assert.deepEqual(matches.filter(c=>c.methodId==='omtra').map(c=>c.id).sort(),['omtra-center','omtra-ref','omtra-residues']);
  assert(!ids(criteria).includes('targetdiff'));
  assert.deepEqual(ids({split:'Unverified'}),['difffbdd']);
  assert.equal(ids({protocol:'Paper reports'}).length,14);
});
test('route-specific caveats and evidence search survive conversion', () => {
  const by = q => filterConfigurations(configurations, methods, {}, q);
  assert.deepEqual(by('6SD9').map(c=>c.methodId),['dynamicflow']);
  assert(by('GraphBP')[0].inputs.value.includes('Reference ligand'));
  assert(by('ED2Mol')[0].inputs.value.includes('Pocket center'));
  assert.equal(by('EDMolGPT')[0].audit.weights.status,'file_listed');
  assert.equal(by('MolCode')[0].audit.entry.status,'unverified');
  assert.equal(by('DiffFBDD')[0].audit.split.status,'unverified');
  assert.equal(methods.find(m=>m.id==='cbyg').code,'Supplement');
  assert.equal(methods.find(m=>m.id==='wang-ed').code,'By request');
});

test('review dates, implementation caveats and distinct weights survive synchronization', () => {
  const byId = id => configurations.find(c=>c.id===id);
  assert.equal(configurations.filter(c=>c.audit.checked==='2026-12-23').length,31);
  assert.equal(configurations.filter(c=>c.audit.checked==='2026-12-21').length,5);
  assert.equal(methods.find(m=>m.id==='sculptdrug').code,'Task unverified');
  assert.equal(byId('pidiff-denovo').audit.weights.status,'unverified');
  assert.equal(byId('targetdiff-pocket').audit.weights.status,'documented');
  assert.match(byId('apo2mol-prepared').audit.protocol.detail,/commented out/);
  assert(byId('bind-pocket').inputs.value.includes('Reference ligand'));
  assert(byId('flowr-pocket').inputs.value.includes('Ligand heavy atom count'));
  assert.match(byId('fraggen-geomgnn').audit.weights.detail,/cartesian_val_158/);
});

test('evidence gaps are per configuration and complementary to direct evidence', () => {
  const select = gap => filterConfigurations(configurations, methods, {gap});
  const gaps = select('Any gap');
  assert.equal(gaps.length,29);
  assert.equal(select('All four criteria met').length,45);
  assert.equal(configurations.filter(c=>c.audit.checked==='2026-12-24').length,38);
  for(const [field,count] of Object.entries({entry:8,weights:18,split:14,protocol:17})){
    const subset = select(data.auditFields[field]);
    assert.equal(subset.length,count);
    assert(subset.every(c => gaps.includes(c) && c.audit[field].status !== (field==='weights'?'file_listed':'code_reviewed')));
  }
  assert(!gaps.some(c=>c.id==='neat-pocket-atom'));
  assert(select('Model weights').some(c=>c.id==='d3fg-groups'));
  assert(!select('Evaluation protocol').some(c=>c.id==='d3fg-groups'));
});

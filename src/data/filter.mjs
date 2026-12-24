export const filterDefinitions = [
  ['task','Task'], ['family','Review family'], ['reviewTable','Review table'],
  ['audit','Reproducibility review'], ['gap','Missing direct evidence'], ['entry','Entry point evidence'], ['weights','Weight evidence'],
  ['split','Split evidence'], ['protocol','Protocol evidence'],
  ['inputScope','Input evidence'], ['representations','Pocket representation'],
  ['inputs','Inference input'], ['inputState','Input structure state'],
  ['pocketTreatment','Pocket / flexibility treatment'], ['framework','Generative framework'],
  ['code','Code availability']
];

const gapLabels = {entry:'Inference entry',weights:'Model weights',split:'Dataset split',protocol:'Evaluation protocol'};

export function evidenceGaps(audit) {
  return Object.keys(gapLabels).filter(key =>
    audit[key].status !== (key === 'weights' ? 'file_listed' : 'code_reviewed'));
}

export function fieldValues(config, field, methods) {
  if (field === 'gap') {
    if (!config.audit) return ['Outside review'];
    const gaps = evidenceGaps(config.audit);
    return gaps.length ? ['Any gap', ...gaps.map(key => gapLabels[key])] : ['All four criteria met'];
  }
  if (field === 'audit') return [config.audit ? 'Reviewed' : 'Outside review'];
  if (['entry','weights','split','protocol'].includes(field)) {
    return [config.auditLabels?.[field] ?? 'Outside review'];
  }
  if (field === 'inputScope') return [config.scopeLabel];
  if (['code', 'family', 'reviewTable'].includes(field)) {
    const method = methods.find(m => m.id === config.methodId);
    if (field === 'reviewTable') return (method?.review?.tables ?? []).map(t => 'Table ' + t);
    if (field === 'family') return [method?.familyLabel ?? 'Unknown'];
    return [method?.code ?? 'Unknown'];
  }
  const v = config[field]?.value;
  return Array.isArray(v) ? v : [v ?? 'Unknown'];
}

const folded = value => value.normalize('NFKC').trim().toLowerCase();
export function filterConfigurations(configs, methods, filters = {}, query = '') {
  const q = folded(query);
  const index = new Map(methods.map(m => [m.id, m]));
  // Exact matches take priority, e.g. BInD should not match every mention of binding.
  const exact = q && methods.find(m => [m.id, m.name, ...(m.aliases ?? [])].some(s => folded(s) === q));
  const configID = q && configs.find(c => folded(c.id) === q)?.id;
  return configs.filter(c => {
    const m = index.get(c.methodId);
    if (exact && exact.id !== c.methodId) return false;
    if (configID && configID !== c.id) return false;
    if (q && !exact && !configID) {
      const text = [c.id, m?.name, ...(m?.aliases ?? []), m?.title, m?.summary, c.label, c.notes,
        c.atomCount?.value, c.dataset?.value, c.dockingProtocol?.value,
        ...Object.values(c.audit ?? {}).map(note => note.detail ?? ''), ...c.evidence.map(e => e.statement),
        ...filterDefinitions.flatMap(([f]) => fieldValues(c, f, methods))].join(' ');
      if (!folded(text).includes(q)) return false;
    }
    return filterDefinitions.every(([field]) => {
      const values = filters[field];
      const selected = Array.isArray(values) ? values : values ? [values] : [];
      return !selected.length || selected.some(v => fieldValues(c, field, methods).includes(v));
    });
  });
}
export function toggleSelection(selected,id,max=4){return selected.includes(id)?selected.filter(x=>x!==id):selected.length<max?[...selected,id]:selected;}
export function normalizeSelection(ids,configs){return [...new Set(ids)].filter(id=>configs.some(c=>c.id===id)).slice(0,4);}

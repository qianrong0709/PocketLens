import {evidenceGaps} from '../data/filter.mjs';
import {atlas, configurations, type Audit, type Dimension, type Configuration, type EvidenceNote} from '../data/atlas';

const dimensions = Object.keys(atlas.auditFields) as Dimension[];
const reviewed = configurations.filter(c => c.audit);
const listed = reviewed.filter(c => c.audit?.weights.status === 'file_listed');

const codeAndFiles = reviewed.filter(c => c.audit && evidenceGaps(c.audit).length === 0);

export function AuditLinks() {
  return <nav className="audit-links" aria-label="Find reproducibility evidence">
    <a href="#/methods?audit=Reviewed">{reviewed.length} reviewed configurations →</a>
    <a href="#/methods?weights=File+listed">{listed.length} with weight files or archives listed →</a>
    <a href="#/methods?entry=Code+inspected&weights=File+listed&split=Code+inspected&protocol=Code+inspected">{codeAndFiles.length} with code for entry, split and evaluation plus weight listings →</a>
    <a href="#/methods?gap=Any+gap">{reviewed.length - codeAndFiles.length} with evidence gaps →</a>
    <a href="#/methods?audit=Reviewed&inputScope=Paper+conditions">Unresolved entry points →</a>
  </nav>;
}

function Evidence({note}: {note: EvidenceNote}) {
  return <>
    <span className={'audit-level '+note.status}>{atlas.auditLevels[note.status]}</span>
    <p>{note.detail}</p>
    <ul className="audit-references">{note.sources.map((ref,i) =>
      <li key={i}><a href={ref.source} target="_blank" rel="noreferrer">{ref.locator} ↗</a></li>
    )}</ul>
  </>;
}

export function AuditPanel({audit}: {audit: Audit}) {
  const gaps = evidenceGaps(audit);
  return <section className="audit-panel" aria-label="Reproducibility review">
    <p className="eyebrow">REPRODUCIBILITY REVIEW · {audit.checked}</p>
    <p><strong>{gaps.length ? 'Missing direct evidence' : 'All four evidence criteria met'}</strong>
      {gaps.length > 0 && ' · '+gaps.map(k => atlas.auditFields[k]).join(' · ')}</p>
    <p>Split code may only select a partition. Evaluation code may cover individual metrics such as validity. No checkpoint was loaded or benchmark reproduced.</p>
    <div className="audit-grid">{dimensions.map(f =>
      <section key={f}>
        <h3>{atlas.auditFields[f]}</h3>
        <Evidence note={audit[f]}/>
      </section>
    )}</div>
  </section>;
}

export function AuditRows({chosen}: {chosen:Configuration[]}) {
  if (!chosen.some(c => c.audit)) return null;
  return <>{dimensions.map(f => <tr key={f}>
    <th scope="row">{atlas.auditFields[f]}</th>
    {chosen.map(c => <td key={c.id} className="audit-cell">
      {c.audit ? <details><summary>{atlas.auditLevels[c.audit[f].status]}</summary>
        <Evidence note={c.audit[f]}/></details> : <small>Outside this review</small>}
    </td>)}
  </tr>)}</>;
}

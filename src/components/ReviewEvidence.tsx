import {atlas, methods, type Method} from '../data/atlas';

const inTable = (n: number) => methods.filter(m => m.review?.tables.includes(n));
const firstTable = inTable(1);
const studies = inTable(4);
const relatedInTable = atlas.related.filter(m => m.review.tables.includes(1));
const tableUrl = (n:number) => '#/methods?reviewTable=Table+' + n;

export function ReviewEvidence() {
  return <section className="review-evidence" aria-labelledby="review-index">
    <p className="eyebrow">DIGITAL DISCOVERY · <a href={atlas.review}>Read the review ↗</a></p>
    <h2 id="review-index">From the review to the methods</h2>
    <div className="review-entries">
      <a href={tableUrl(1)}>
        <strong>Table 1 · {firstTable.length} core methods →</strong>
        <span>Browse pocket representations and adaptability. The other {relatedInTable.length} entries appear below.</span>
      </a>
      <a href={tableUrl(4)}>
        <strong>Table 4 · {studies.length} study comparisons →</strong>
        <span>Open a method to see what its comparison measures and which conditions limit the conclusion.</span>
      </a>
    </div>
    <h3>Related work outside the 3D catalog</h3>
    <p>These approaches generate molecular strings. A separate step is needed to obtain a bound pose.</p>
    <ul>{atlas.related.map(r => <li key={r.id}>
      <a href={r.paper}>{r.name} ↗</a> · Ref. {r.review.reference}
      {r.review.tables.includes(1) ? ' · Table 1' : ' · Review text'}
      <span>{r.note}</span>
    </li>)}</ul>
  </section>;
}

export function MethodEvidence({method}: {method: Method}) {
  const review = method.review;
  const study = method.study_evidence;
  return <aside className="review-evidence method-evidence" aria-label="Review evidence">
    <div className="evidence-row">
      <a href={'#/methods?family=' + encodeURIComponent(method.familyLabel)}>{method.familyLabel} →</a>
      {review && <a href={review.url}>Review · Ref. {review.reference} ↗</a>}
      {review?.tables.map(t => <a key={t} href={tableUrl(t)}>Table {t} →</a>)}
      {!review?.tables.includes(1) && <small>Family assigned by PocketLens</small>}
      {method.repository_readme && <a href={method.repository_readme}>Repository instructions ↗</a>}
    </div>
    {study && <div className="study-note">
      <strong>Table 4 · {study.setting}</strong>
      <p>{study.interpretation}</p>
      <small>This comparison refers to the study setting. Check the selected configuration before applying it.</small>
    </div>}
    {method.availability_note && <p><a href={method.notice_url}>Repository notice ↗</a> {method.availability_note}</p>}
  </aside>;
}

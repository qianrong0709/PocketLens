import raw from './atlas.json';
export type Status = 'reported'|'inferred'|'unknown'|'not_reported'|'reviewed'|'code_reviewed'|'documented';
export type Claim<T = string> = {value:T; status:Status; sourceId:string; locator:string};
type Review = {reference:number;tables:number[];url:string};
type Study = {setting:string;interpretation:string;source:string;locator:string};
type Related = {id:string;name:string;paper:string;review:Review;note:string};
export type Method = {
  aliases:string[];family:string;familyLabel:string;review:Review|null;study_evidence?:Study;
  availability_note?:string;notice_url?:string;repository_readme?:string;
  id:string;name:string;title:string;year:number;framework:string;summary:string;sourceId:string;code:string;codeSourceId:string|null;repo:string|null;replication:string;localReferenceIds:string[]};
export type Dimension = 'entry'|'weights'|'split'|'protocol';
export type EvidenceNote = {status:string; detail:string; sources:{source:string;locator:string}[]};
export type Audit = Record<Dimension,EvidenceNote> & {checked:string};
export type Configuration = {audit?:Audit;auditLabels?:Record<Dimension,string>;atomCount:Claim;inputScope:string;scopeLabel:string;id:string;methodId:string;label:string;task:Claim;representations:Claim<string[]>;inputs:Claim<string[]>;inputState:Claim;pocketTreatment:Claim;framework:Claim;outputs:Claim<string[]>;dataset:Claim;dockingProtocol:Claim;notes:string;evidence:{statement:string;sourceId:string;locator:string}[];limitations:string[]};
export type Source = {id:string;title:string;url:string;version:string;kind:string;checked:string;localReferenceIds?:string[]};
export const atlas = raw as unknown as {auditFields:Record<Dimension,string>;auditLevels:Record<string,string>;auditDate:string;review:string;catalogDigest:string;related:Related[];schemaVersion:string;version:string;curationDate:string;literatureCutoff:string;cutoffNote:string;reviewTitle:string;reviewStatus:string;methods:Method[];configurations:Configuration[];sources:Source[]};
export const methods=atlas.methods, configurations=atlas.configurations, sources=atlas.sources;
export const getMethod=(id:string)=>methods.find(m=>m.id===id)!;
export const getSource=(id:string)=>sources.find(s=>s.id===id);

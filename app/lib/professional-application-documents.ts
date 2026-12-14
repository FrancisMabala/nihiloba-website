export const documentKinds = ['cv', 'cover_letter', 'diploma', 'certificate', 'other'] as const;
export type DocumentKind = typeof documentKinds[number];
export type DocumentRequirements = Partial<Record<DocumentKind, 'optional' | 'required'>>;
export type DocumentChoice = {kind:'none' | 'profile' | 'library'; reference?:string; revision?:number};
export type DocumentSelection = Record<'cv' | 'cover_letter', DocumentChoice> &
 Partial<Record<Exclude<DocumentKind, 'cv' | 'cover_letter'>, DocumentChoice>>;

export const legacyDocumentRequirements:DocumentRequirements={cv:'optional',cover_letter:'optional',diploma:'optional'};
export const profileDocumentKind = (kind:DocumentKind):kind is 'cv' | 'cover_letter' => kind==='cv' || kind==='cover_letter';

export function validDocumentRequirements(value:unknown):value is DocumentRequirements{
 return Boolean(value && typeof value==='object' && !Array.isArray(value) &&
  Object.entries(value).every(([kind,mode])=>documentKinds.some(valid=>valid===kind) && (mode==='optional'||mode==='required')));
}

export const applicationAttachmentKinds=['cv','motivation_letter','diploma','certificate','other'] as const;
export type ApplicationAttachmentKind=typeof applicationAttachmentKinds[number];

export const documentRuleCopy={
 fr:{required:'Obligatoire',missing:'Joignez les documents obligatoires avant l’envoi.',certificate:'Certificat ou attestation',other:'Autre document'},
 en:{required:'Required',missing:'Attach the required documents before submitting.',certificate:'Certificate',other:'Other document'},
 ln:{required:'Esengami',missing:'Bakisá mikanda oyo esengami liboso ya kotinda.',certificate:'Mokanda ya litatoli',other:'Mokanda mosusu'},
 sw:{required:'Inahitajika',missing:'Ambatisha hati zinazohitajika kabla ya kutuma.',certificate:'Cheti',other:'Hati nyingine'},
} as const;

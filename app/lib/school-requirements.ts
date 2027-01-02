// Exact headings from the Business SchoolAdmissionsDraft editor.
// A school may edit the draft. Keep all other reviewed text as written.
const headings = {
  "fr": [
    "Conditions d’inscription",
    "Âge ou niveau requis",
    "Documents à fournir",
    "Dates d’inscription",
    "Test d’admission",
    "Inscriptions ouvertes ou fermées et places disponibles",
    "Frais indicatifs et devise"
  ],
  "en": [
    "Admission requirements",
    "Required age or level",
    "Required documents",
    "Registration dates",
    "Admission test",
    "Open or closed registration and available places",
    "Indicative fees and currency"
  ],
  "ln": [
    "Masɛngami ya bokomisi nkombo",
    "Mbula to kelasi oyo esengami",
    "Mikanda ya kopesa",
    "Mikolo ya bokomisi nkombo",
    "Momekano ya kokota",
    "Bokomisi nkombo efungwami to ekangami mpe bisika oyo etikali",
    "Frais mpe lolenge ya mbongo"
  ],
  "sw": [
    "Masharti ya kujiunga",
    "Umri au kiwango kinachohitajika",
    "Nyaraka zinazohitajika",
    "Tarehe za usajili",
    "Mtihani wa kujiunga",
    "Usajili umefunguliwa au umefungwa na nafasi zilizopo",
    "Makadirio ya ada na sarafu"
  ]
} as const;

export function schoolRequirements(description:string){
  const blocks=description.replaceAll("\r\n","\n").split("\n\n");
  const [title,...lines]=blocks.pop()!.split("\n");
  for(const [lang,[heading,...fields]] of Object.entries(headings)){
    if(title!==heading||!lines.length||lines.length>fields.length)continue;
    const rows=[];
    let previous=-1;
    for(const line of lines){
      const index=fields.findIndex(field=>line.startsWith(field+" — "));
      if(index<=previous)return null;
      const label=fields[index], value=line.slice(label.length+3);
      if(!value.trim())return null;
      rows.push({label,value});
      previous=index;
    }
    return {intro:blocks.join("\n\n"),title,lang,rows};
  }
  return null;
}

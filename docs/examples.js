// The examples band, one set per UI language: the same five topics, each from its own wiki,
// with no link to a country. src/analyze.js results checked 2026-12-16 (default threshold 40),
// lowest sourced share first. map has one letter per paragraph in article order: s with a
// citation, l long without one, x short without one.
export const EXAMPLES = {
  uk: [
    {"lang":"uk","title":"Вулкан","total":50,"sourcedPercent":12,"map":"xssxxlxlllllxlsxllllxllxxxxxlslxxllsxxlslllllxxxxx"},
    {"lang":"uk","title":"Шоколад","total":62,"sourcedPercent":24,"map":"xxxssssssllssxllsssxllsxxxxxxxxlllxxxlxxlxxxlssllllllllxsxxxxx"},
    {"lang":"uk","title":"Блискавка","total":31,"sourcedPercent":35,"map":"sxsssslllllxxllxlllxslsxlsxsssx"},
    {"lang":"uk","title":"Шахи","total":133,"sourcedPercent":57,"map":"lllxllslllslxxlxssssssslsssssxssssxsssssxxxxslsxsxxxssslssxxlxlllsslssssssssslsxsssslsssslxxssxxxsssxssxxlxxxssxssssssssssssssssxlxll"},
    {"lang":"uk","title":"Чорна діра","total":139,"sourcedPercent":73,"map":"sslssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssxssssslsssssllxxxlxlllsllslsxlxllxslxxlllxxlxsslllllss"},
  ],
  en: [
    {"lang":"en","title":"Chess","total":137,"sourcedPercent":65,"map":"llllssssssllssslxxxlxlxsslllslxlllslxsssssssllsslsssssxxxslsssssssxlxsslxlxsxsxsssssssssssssssssslssslssxssssssssssssxssxsslsxssssssslsss"},
    {"lang":"en","title":"Lightning","total":112,"sourcedPercent":73,"map":"lssslxxxlslsssssssllxssssssslsssssssllslsllsssxsssssssssslsslxssssssssxxxlsssslsssssxssssssssssssssssssssssxxxsx"},
    {"lang":"en","title":"Chocolate","total":74,"sourcedPercent":80,"map":"xlllsssssssslssslssslssssssssssllssssssssssssssssssssssxsxslsssssslllsssss"},
    {"lang":"en","title":"Volcano","total":77,"sourcedPercent":86,"map":"ssssssssssssslssslssssslsssssssssxslsssssssssxssssslslsxlslssssssssssssssssss"},
    {"lang":"en","title":"Black hole","total":110,"sourcedPercent":95,"map":"lllllsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssxsssssssssssssssssssssssssssss"},
  ],
};

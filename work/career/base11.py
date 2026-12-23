exec(open('work/career/base.py',encoding='utf8').read().split("kt=open(")[0])
sub('src/career/career.css',[("@media (max-width: 1150px) {\n","@media (max-width: 1150px) {\n  .h-duel {\n    gap: 0.35em;\n  }\n  .h-duel .h-name {\n    font-size: 0.82em;\n  }\n  .h-duel > b {\n    font-size: 1.4em;\n  }\n"),
("  .h-tyres {\n    grid-auto-flow: row;","  .h-tyres small {\n    font-size: 0.72em;\n  }\n  .h-factory h3 {\n    overflow-wrap: normal;\n    font-size: 0.86em;\n  }\n  .h-tyres {\n    grid-auto-flow: row;")])
sub('tools/test-career.mjs',[("[['record'], ","[['record'], ['seasons'], "),("j[0] === 'record' ? 'tools/check-record.ts' :","['record', 'seasons'].includes(j[0]) ? `tools/check-${j[0]}.ts` :")])

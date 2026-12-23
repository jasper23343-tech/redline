exec(open('work/career/base.py',encoding='utf8').read().split("kt=open(")[0])
sub('src/career/state.ts',[("    sprint: c.sprintGot ?? 0,","    sprintScore: c.sprintGot ?? 0,"),
("interest, OFFER, post,","interest, OFFER, own, post,"),
("import { recognition } from","import { holdsSeat, recognition } from")])
sub('src/career/record.ts',[("(r.sprint ?? 0)","(r.sprintScore ?? 0)")])

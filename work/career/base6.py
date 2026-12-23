exec(open('work/career/base.py',encoding='utf8').read().split("kt=open(")[0])
sub('src/career/record.ts',[("  const target = clamp(field[clamp(c.deal.target, 1, field.length) - 1], 60, 99);\n","""  // the contract asks for a step up from where the season began, so the seat is never lost before the first race
  const first = c.history.findIndex((r) => r.season === c.season && r.tier === c.tier);
  const base = first < 0 ? current : rating({ ...c, history: c.history.slice(0, first) }, mine).overall;
  const target = clamp(clamp(field[clamp(c.deal.target, 1, field.length) - 1], base + 1, base + 5), 60, 99);
""")])

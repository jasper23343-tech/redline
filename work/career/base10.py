exec(open('work/career/base.py',encoding='utf8').read().split("kt=open(")[0])
sub('src/career/index.ts',[
("        if (code && !(e.detail > 1 && once.has(code.split(':')[0]))) action(code);",
 "        const again = e.detail > 0 && e.timeStamp - last.at < 400 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 8;\n        if (e.detail > 0) last = { at: e.timeStamp, x: e.clientX, y: e.clientY };\n        if (code && !(again && once.has(code.split(':')[0]))) action(code);"),
("  const once = new Set(","  let last = { at: -1e9, x: 0, y: 0 };\n  const once = new Set("),
])

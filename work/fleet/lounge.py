from pathlib import Path
p=Path('src/club/garage-test.mjs')
s=p.read_text().replace("    console.log('turn'", """    if(impact>.1 || (pos().x-cars[bay].x)*side<4 || pos().z> -10)process.exitCode=1;
    console.log('turn'""")
p.write_text(s)
p=Path('src/club/Garage.ts')
p.write_text(p.read_text(encoding='utf-8-sig').lstrip('\ufeff').rstrip()+'\n')

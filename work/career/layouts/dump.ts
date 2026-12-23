import fs from 'node:fs';
import { Road } from '../../../src/career/road.ts';
import { courses } from '../../../src/career/layouts.ts';
const r=JSON.parse(fs.readFileSync('public/career/routes.json','utf8')), out:any={};
for(const id in courses){const a=new Road(id,r); out[id]={w:a.w,L:a.L,p:a.path.map((p,i)=>[+p.x.toFixed(2),+p.z.toFixed(2),+p.y.toFixed(2),+a.line[i].toFixed(2),+a.yaw[i].toFixed(4),+a.wall[0][i].toFixed(1),+a.wall[1][i].toFixed(1)])};}
fs.writeFileSync('work/career/layouts/roads.json',JSON.stringify(out));

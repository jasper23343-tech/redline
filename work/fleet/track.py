exec(open('work/ai/config.py',encoding='utf-8-sig').read().split("edit('ui/front.ts'")[0])
edit('main.ts',('import { Radio }',"import { pitSigns } from './world/PitSigns';\nimport { Radio }"),('  const trackWorld = await buildTrack(ctx);','  const trackWorld = await buildTrack(ctx);\n  pitSigns(track,scene);'))
edit('ui/index.ts',('  private mapPts:',"""  private pitLine: number[] = [];
  private pitBox = [0,0];
  private mapPts:"""),('    this.mapPts = new Float32Array(pts);',"""    this.mapPts = new Float32Array(pts);
    this.pitLine = [];
    const pit = track.pit;
    if (pit) {
      for (let s=pit.s0; s<=pit.s3; s+=3) {
        const p=track.worldPoint(s,pit.side*(track.halfWidth(s)+.62*track.apron(s,pit.side)));
        this.pitLine.push(p.x,p.z);
      }
      const box = track.worldPoint(pit.box,pit.side*(track.halfWidth(pit.box)+pit.width-2.2));
      this.pitBox=[box.x,box.z];
    }"""),('<div class="hud-map plate">','<div class="pit-hint plate" data-k="pitHint" hidden></div><div class="hud-map plate">'),('    if (this.race) for (const d of this.race.drivers)',"""    const pit = this.track?.pit;
    if (pit && this.track) {
      const tr = this.track, entry = tr.wrap(pit.s0-t.s);
      const inLane = tr.pitU(t.s)>=0 && t.t*pit.side > tr.halfWidth(t.s);
      const box = tr.wrap(pit.box-t.s+tr.length*.5)-tr.length*.5;
      this.h.pitHint.hidden = !inLane && (entry>500 || t.s>tr.length-130 && t.speed<2 && !this.race?.view.clock);
      if (!this.h.pitHint.hidden) this.setText('pitHint', inLane
        ? (box < -4 ? 'PIT EXIT' : box < 4 ? 'BOX · STOP' : 'BOX  '+Math.round(box)+' m')
        : (pit.side>0?'PIT RIGHT':'PIT LEFT')+'  ·  '+Math.round(entry)+' m');
      ctx.beginPath();
      for (let i=0;i<this.pitLine.length;i+=2) ctx.lineTo(this.pitLine[i],this.pitLine[i+1]);
      ctx.strokeStyle='#ffcb45';ctx.lineWidth=2/k;ctx.stroke();
      ctx.save(); ctx.translate(this.pitBox[0],this.pitBox[1]);ctx.rotate(-th);ctx.scale(1/k,1/k);
      ctx.fillStyle='#c6f135';ctx.fillRect(-6,-7,12,14);
      ctx.fillStyle='#10151a';ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.fillText('P',0,4);
      ctx.restore();
    }
    if (this.race) for (const d of this.race.drivers)"""))
edit('world/env/Forest.ts',('iAl.a *= 1.0 + iMip * 0.3;',"""// Empty atlas texels are black. Undo the loss of light as the GPU averages
    // them into branch edges, and keep some gaps between distant boughs.
    iAl.rgb /= max(.31, mix(1., iAl.a, .84));
    iAl.a *= 1.0 + min(iMip,4.) * .135;"""),('vec3(1.08,1.04,.93)', 'vec3(.79,.93,.94)'),('normalize( wN ) * 0.75 + toCam * 0.25 + vec3( 0.0, 0.12, 0.0 )','normalize( wN ) * 0.68 + toCam * 0.21 + vec3( 0.0, 0.26, 0.0 )'),('vTransl * 0.62','vTransl * 0.38'))
edit('gfx/Taa.ts',('const SHARPEN = 0.5;', 'const SHARPEN = 0.29;'))

import * as T from 'three';

/** One material for all built things. `facade` holds the kind of surface, metres along and up the wall, and a seed. */
export function surface(night: boolean) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  mat.name = 'place';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.clock = clock;
    sh.vertexShader = 'attribute vec4 facade; varying vec4 vFacade; varying vec3 vSpot; varying float vFlat;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFacade=facade; vSpot=position; vFlat=normal.y;');
    sh.fragmentShader = `varying vec4 vFacade; varying vec3 vSpot; varying float vFlat; uniform float clock; float rough1,metal1; vec3 glow1;
      float h2(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float soft2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
      // a bar between two edges of a repeating cell, faded to its average when it gets thinner than a pixel
      float slab(float x,float lo,float hi){float a=clamp(fwidth(x),.0005,1.);float f=fract(x);float v=clamp((f-lo)/a+.5,0.,1.)-clamp((f-hi)/a+.5,0.,1.);return mix(v,hi-lo,smoothstep(.45,1.1,a));}
      ` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        float kind=floor(vFacade.x+.5), seed=vFacade.w; vec2 q=vFacade.yz; vec3 c=diffuseColor.rgb;
        rough1=.82; metal1=0.; glow1=vec3(0.);
        float grime=.86+.2*soft2(vSpot.xz*.31+vSpot.y*.27);
        if(kind<.5) c*=grime${night ? '*mix(1.,.3,step(.9,vFlat)*step(4.,vSpot.y))' : ''};
        else if(kind<1.5||(kind>7.5&&kind<8.5)){
          // masonry with windows, or a balcony on every floor
          float loggia=step(7.5,kind), W=mix(2.7+seed*.9,3.9,loggia), H=3.3;
          vec2 g=q/vec2(W,H), id=floor(g); float street=step(q.y,3.9);
          float wide=mix(.16+.07*fract(seed*7.),.4,loggia);
          float px=slab(g.x,.5-wide,.5+wide), py=mix(slab(g.y,.26,.74),slab(g.y,.06,.84),loggia);
          float hole=px*py;
          float r=h2(id+seed*91.);
          c*=grime*(.93+.07*step(.5,fract(seed*13.)));
          c=mix(c,c*1.14,slab(g.y,.84,.99)*mix(.5,1.,loggia));
          vec3 glass=mix(vec3(.02,.03,.04),vec3(.10,.13,.15),r*r);
          // curtains, shutters and the shade of the reveal
          glass=mix(glass,vec3(.42,.38,.32),step(.6,r)*.45); glass=mix(glass,c*.55,.22);
          float lid=step(.55,fract(seed*5.3))*(1.-loggia)*slab(g.x,.5-wide-.13,.5+wide+.13)*(1.-px)*py;
          c=mix(c,mix(vec3(.10,.16,.13),vec3(.34,.30,.26),step(.5,fract(seed*3.7))),lid*.8);
          float frame1=(1.-loggia)*(slab(g.x,.5-wide-.035,.5+wide+.035)*slab(g.y,.23,.77)-hole); c=mix(c,c*1.25+.05,clamp(frame1,0.,1.)*.7);
          float rail=loggia*px*slab(g.y,.06,.36);
          c=mix(c,glass*(1.-.35*loggia),hole);
          c=mix(c,mix(vec3(.55),vec3(.16,.2,.22),step(.5,fract(seed*9.))),rail*.55);
          rough1=mix(.85,.14,hole*(1.-rail)*(1.-.6*loggia));
          c=mix(c,vec3(.035,.04,.045),street*slab(q.x/5.5,.08,.92)*step(.35,q.y)*step(q.y,3.1)*.8);
          ${night ? `float on=step(.62,r)*hole; c*=mix(1.,.34,smoothstep(6.,26.,q.y)); vec3 warm=mix(vec3(1.,.62,.3),vec3(.85,.9,1.),step(.9,r)); glow1=warm*on*(.18+.6*fract(r*17.));
          glow1+=vec3(1.,.72,.42)*street*slab(q.x/5.5,.08,.92)*step(.35,q.y)*step(q.y,3.1)*.35*step(.4,h2(vec2(floor(q.x/5.5),seed)));` : ''}
        } else if(kind<2.5){
          // curtain wall
          vec2 g=q/vec2(1.5,3.9), id=floor(q/vec2(4.5,3.9)); float r=h2(id+seed*57.);
          float bars=max(slab(g.x,0.,.07),slab(g.y,0.,.22*step(.35,seed)+.05));
          vec3 pane=c*(.32+.12*r);
          c=mix(pane,c*mix(1.15,.6,step(.6,fract(seed*11.))),bars);
          rough1=mix(.1,.45,bars); metal1=mix(.35,.5,bars);
          ${night ? 'float whole=h2(vec2(id.y,seed*77.)), on=smoothstep(.42,.62,r*.55+whole*.45)*(1.-bars); c*=mix(.8,.2,smoothstep(4.,20.,q.y)); glow1=mix(vec3(1.,.74,.46),vec3(.78,.88,1.),step(.55,fract(seed*23.)))*on*(.10+.26*whole*fract(r*31.));' : ''}
        } else if(kind<3.5){
          glow1=c*${night ? '3.2' : '.55'}; rough1=.5;
        } else if(kind<4.5){
          rough1=.34; metal1=.35; c*=.9+.16*soft2(vSpot.xz*.9+vSpot.y);
        } else if(kind<5.5){
          // a wall of light: slow bands of colour over a dot grid
          float t=clock*.12, a=soft2(vec2(q.x*9.,q.y*5.+t))+.6*soft2(vec2(q.x*21.-t*2.,q.y*13.));
          vec3 pic=.5+.5*cos(6.283*(vec3(.0,.33,.62)+a*.75+q.y*.5+t*.4));
          pic=mix(pic,c*2.,.25);
          glow1=pic*pic*${night ? '1.9' : '.5'}; c=vec3(.03);
        } else if(kind<6.5){
          // empty seats and steps
          c*=(.35+.3*slab(q.y/.85,.1,.62))*(.75+.25*slab(q.x/14.,.06,1.)); rough1=.7;
        } else if(kind<7.5){
          float m=soft2(vSpot.xz*.6+vSpot.y*.8)*.6+soft2(vSpot.xz*2.3+vSpot.y*2.1)*.4;
          vec2 g=vec2(q.x/1.1+floor(q.y/.55)*.5,q.y/.55);
          c*=(.62+.62*m)*(1.-.28*max(slab(g.x,0.,.06),slab(g.y,0.,.1))*step(.01,q.y)); rough1=.94;
        } else if(kind>9.5){
          // one row of people: heads and shoulders cut out of the card
          vec2 g=vec2(q.x/.56,q.y); float id=floor(g.x), r=h2(vec2(id,floor(seed*997.)+floor(vSpot.y*2.1)));
          vec2 e=vec2((fract(g.x)-.5+(r-.5)*.16)*.56,q.y*1.05-(r-.5)*.14);
          float head=1.-smoothstep(.092,.108,length((e-vec2(0.,.83))*vec2(1.,.86))), trunk=(1.-smoothstep(.2,.225,abs(e.x)+max(0.,e.y-.58)*.9))*step(e.y,.72);
          float close=1.-smoothstep(.12,.45,fwidth(g.x)), aisle=slab(q.x/14.,.07,1.);
          float there=step(.1,r)*step(.5,aisle);
          if(mix(step(.93,q.y)*-1.+1.-step(q.y,-.1),max(head,trunk),close)*mix(1.,there,close)<.5) discard;
          vec3 shirt=.5+.5*cos(6.283*(vec3(0.,.33,.67)+fract(r*13.))); shirt=mix(vec3(dot(shirt,vec3(.33))),shirt,.5)*(.2+.6*fract(r*7.));
          shirt=mix(shirt,c*.9,step(.62,fract(r*29.))*.8);
          float wide=exp2(max(0.,floor(log2(fwidth(g.x)*2.5+.001)))), r2=h2(vec2(floor(g.x/wide),floor(vSpot.y*2.1)+wide)); vec3 dots=.5+.5*cos(6.283*(vec3(0.,.33,.67)+fract(r2*13.))); dots=mix(vec3(dot(dots,vec3(.33))),dots,.5)*(.12+.62*fract(r2*7.));
          c=mix(mix(dots,c*.6,.25),mix(shirt,mix(vec3(.42,.27,.2),vec3(.05,.04,.035),step(.88,e.y)),head),close);
          c*=mix(.55,1.,smoothstep(.1,.7,q.y)); rough1=.9;
        } else {
          // sheet-metal halls: ribs, a band of glazing, loading doors
          c*=grime*(.88+.16*slab(q.x/.9,.0,.5));
          float band=slab(q.y/60.,.07,.105)*step(5.,q.y)*slab(q.x/7.5,.03,.97), door=slab(q.x/15.,.3,.62)*step(q.y,4.2);
          c=mix(c,vec3(.03,.045,.055),band); c=mix(c,vec3(.12,.13,.14),door*.7); rough1=mix(.6,.15,band);
          ${night ? 'glow1=vec3(1.,.8,.55)*band*.5*step(.4,h2(vec2(floor(q.x/7.5),seed)));' : ''}
        }
        diffuseColor.rgb=c;
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rough1;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metal1;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=glow1;')
      // undersides see the road, not a meadow
      .replace('#include <opaque_fragment>', `float below=smoothstep(.3,.9,-inverseTransformDirection(normal,viewMatrix).y);
        outgoingLight=mix(outgoingLight,totalEmissiveRadiance+vec3(dot(outgoingLight-totalEmissiveRadiance,vec3(.3,.6,.1)))*vec3(1.,.97,.92),below*.9);
        #include <opaque_fragment>`);
  };
  return mat;
}
export const clock = { value: 0 };

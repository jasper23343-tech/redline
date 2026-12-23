import * as T from 'three';
import { colors, teams } from './state';

// One small, mipmapped print per entrant. Shared by both halves of a Formula
// chassis; the existing material.map teardown owns its lifetime.
function print(id: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 48;
  const pen = c.getContext('2d')!;
  pen.fillStyle = '#10141c';
  pen.fillRect(0, 0, 256, 48);
  pen.fillStyle = colors[id >> 1];
  pen.fillRect(0, 0, 57, 48);
  pen.fillStyle = '#10141c';
  pen.font = 'italic 900 36px Arial';
  pen.textAlign = 'center';
  pen.fillText(String(11 + id), 27, 37, 48);
  pen.fillStyle = '#fffdf9';
  pen.font = 'italic 900 33px Arial';
  pen.fillText(teams[id >> 1].toUpperCase(), 155, 36, 181);
  const label = new T.CanvasTexture(c);
  label.colorSpace = T.SRGBColorSpace;
  label.anisotropy = 2;
  return label;
}

// Keep existing steering uniforms and distinct rig programs. All cars with
// the same material and rig share a program, regardless of team.
function decorate(mat: T.MeshStandardMaterial, code: string, id: number, wing: T.Vector3, label?: T.Texture, hinge = new T.Vector3()) {
  const previous = mat.onBeforeCompile.bind(mat);
  const key = mat.customProgramCacheKey();
  if (label) mat.map = label;
  mat.customProgramCacheKey = () => key + code;
  mat.onBeforeCompile = (s, r) => {
    previous(s, r);
    s.uniforms.crest = { value: wing };
    s.uniforms.hinge = { value: hinge };
    s.uniforms.teamInk = { value: new T.Color(colors[id >> 1]) };
    s.uniforms.liveryMode = { value: (id >> 1) % 3 };
    const ring = code === tyres;
    s.vertexShader = (ring ? 'attribute vec3 ring; varying vec3 vRing;\n' : '') + 'varying vec3 panelPos; uniform vec3 hinge;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\npanelPos = position + hinge;' + (ring ? 'vRing = ring;' : ''),
    );
    s.fragmentShader = (ring ? 'varying vec3 vRing;\n' : '') + `
      varying vec3 panelPos;
      uniform vec3 crest, teamInk;
      uniform float liveryMode;
      float band(float offset, float width) {
        float aa = clamp(.6*fwidth(offset), .0002, .05);
        return 1.-smoothstep(width-aa, width+aa, abs(offset));
      }
      ` + s.fragmentShader.replace('#include <map_fragment>', '').replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      {
        vec3 p = panelPos;
        float x = abs(p.x);
        vec3 ink = vec3(.008,.012,.019);
        vec3 white = vec3(.88,.90,.86);
        ${code}
      }`,
    ).replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(6.));\n#include <opaque_fragment>'); // a sun glint, not a searchlight
  };
}

const suit = `
  float seam = x + .30*max(0.,.35-p.y) - .122;
  float yoke = p.y - .39 + .21*x;
  diffuseColor.rgb *= .75;
  diffuseColor.rgb = mix(diffuseColor.rgb,ink,smoothstep(-.005,.006,seam));
  diffuseColor.rgb = mix(diffuseColor.rgb,white,band(seam+.007,.003));
  diffuseColor.rgb = mix(diffuseColor.rgb,teamInk,band(yoke,.024));
  diffuseColor.rgb = mix(diffuseColor.rgb,white,band(yoke+.032,.003));
  diffuseColor.rgb = mix(diffuseColor.rgb,ink,band(p.y-.146,.021));
  vec2 st = vec2(p.x/.212,(p.y-.316)/.049)+.5;
  vec3 nameplate = texture2D(map,st).rgb;
  if (p.z>.22 && max(abs(st.x-.5),abs(st.y-.5))<.5) diffuseColor.rgb=nameplate;
  diffuseColor.rgb *= .71+.29*smoothstep(.19,.38,p.y);
`;

const kart = `
  float flash = x+.34*p.y+.22*p.z;
  diffuseColor.rgb = mix(diffuseColor.rgb,ink,band(flash-.132,.043));
  diffuseColor.rgb = mix(diffuseColor.rgb,white,band(flash-.074,.007));
  diffuseColor.rgb = mix(diffuseColor.rgb,ink,band(x,.022));
  diffuseColor.rgb = mix(diffuseColor.rgb,white,band(x-.032,.004));
  diffuseColor.rgb *= .63+.37*smoothstep(.04,.19,p.y);
`;

const paint = `
  float sweep = x+.26*p.y-.104*p.z;
  if(liveryMode>1.5) sweep=x-.23*p.y+.14*p.z+.15;
  if(liveryMode>.5 && liveryMode<1.5) sweep=x+.085*abs(p.z);
  float belt = sweep-.36;
  diffuseColor.rgb = mix(diffuseColor.rgb,ink,band(belt,.108));
  diffuseColor.rgb = mix(diffuseColor.rgb,white,band(belt-.127,.013));
  diffuseColor.rgb = mix(diffuseColor.rgb,white,band(belt+.13,.005));
  diffuseColor.rgb = mix(diffuseColor.rgb,ink,band(x,.043));
  diffuseColor.rgb = mix(diffuseColor.rgb,white,band(x-.058,.007));
  diffuseColor.rgb = mix(ink,diffuseColor.rgb,smoothstep(.123,.16,p.y));
  diffuseColor.rgb *= .62+.38*smoothstep(.14,.55,p.y);
`;

// Wing flap heights and rear offsets differ across the four Blender exports.
// Project through both fixed and team panels so the print follows the flap.
const flap = `
  bool premier=crest.y>2.3;
  vec2 st = vec2(p.x/(premier?1.03:.86),(p.y-crest.x+(premier?.34:.33)*(p.z-crest.y))/crest.z)+.5;
  // read the right way round from ahead, behind, and above with the wing open
  st = .5+(st-.5)*vec2(dFdx(st.x)<0.?-1.:1.,dFdy(st.y)<0.?-1.:1.);
  vec3 nameplate = texture2D(map,st).rgb;
  if (abs(p.z-crest.y)<.21 && p.y>(premier?.86:.60) && x<(premier?.536:.44)) {
    diffuseColor.rgb = ink;
    if (max(abs(st.x-.5),abs(st.y-.5))<.5) diffuseColor.rgb=nameplate;
  }
`;

const tyres = `
  float r = length(p.yz);
  float shoulder = abs(normalize(cross(dFdx(p),dFdy(p))).x);
  float wear = .5+.5*sin(376.*p.x+1.4*sin(p.x*97.));
  diffuseColor.rgb *= 1.+(.04+.16*wear)*(1.-shoulder);
  if(shoulder>.92 && r<.208) diffuseColor.rgb *= .75;
  float letters = step(.3,abs(sin(atan(p.y,p.z)*2.)));
  diffuseColor.rgb = mix(diffuseColor.rgb,vRing,step(.01,dot(vRing,vec3(1.)))*smoothstep(.7,.9,shoulder)*(1.-smoothstep(.011,.016,abs(r-.285)))*letters);
`;

/** Kart number boards: one on the rear bumper, one on the panel ahead of the wheel. */
function boards(model: T.Object3D, id: number) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const pen = c.getContext('2d')!;
  pen.fillStyle = '#ffcc16'; pen.fillRect(0, 0, 256, 128);
  pen.font = 'italic 900 108px Arial'; pen.fillStyle = '#101214'; pen.textAlign = 'center';
  pen.fillText(String(11 + id), 124, 104);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const paint = new T.MeshStandardMaterial({ map }), rear = new T.Mesh(new T.BoxGeometry(0.29, 0.145, 0.018), paint);
  rear.position.set(0, 0.2, 0.906);
  const front = new T.Mesh(new T.PlaneGeometry(0.205, 0.15), paint), up = new T.Vector3(0, 0.1, 0.14).normalize();
  const out = new T.Vector3(-1, 0, 0).cross(up);
  front.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(-1, 0, 0), up, out));
  front.position.set(0, 0.463, -0.49).addScaledVector(out, 0.02);
  model.add(rear, front);
}

export function finishCar(model: T.Object3D, tier: number, id: number, wet=false) {
  const label = print(id);
  if (!tier) boards(model, id);
  const wing = new T.Vector3(...[
    [0,0,1], [.85,1.63,.135], [.729,2.09,.145], [.917,1.92,.135], [.975,2.445,.158],
  ][tier]);
  model.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return;
    let mat = o.material;
    if (tier) {
      if (o.name.includes('wheel')) {
        // wheel material is shared by the whole field
        if (!mat.userData.slickFinish) {
          mat.userData.slickFinish = true;
          mat.roughness = .67;
          decorate(mat, tyres, id, wing);
        }
      } else if (mat.name === 'Team' || mat.name === 'Fixed') {
        const painted = mat.name === 'Team';
        if (!painted) mat = o.material = mat.clone();
        mat.roughness = painted ? .222 : .364;
        mat.metalness = painted ? .37 : .31;
        mat.envMapIntensity = painted ? 1.52 : 1.17;
        decorate(mat, (painted ? paint : '') + flap, id, wing, label, o.parent?.name.startsWith('flap') ? o.parent.position : o.name.startsWith('flap') ? o.position : undefined);
        if (!painted && wet && (tier===4 || tier===1 || tier===3)) {
          const base=mat.onBeforeCompile;
          const key=mat.customProgramCacheKey();
          mat.customProgramCacheKey=()=>key+'-rain';
          mat.onBeforeCompile=(shader,renderer)=>{
            base.call(mat,shader,renderer);
            shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
              #include <emissivemap_fragment>
              if(panelPos.z>1.46 && abs(panelPos.x)<.09 && vColor.r>.8 && vColor.g<.05) {
                vec2 lens=fract(panelPos.xy*29.)-.5;
                totalEmissiveRadiance+=vec3(1.,.018,.001)*(.55+4.*(1.-smoothstep(.19,.48,length(lens))));
              }`);
          };
        }
      }
    } else if (mat.name === 'Mono1') {
      mat.roughness = .85;
      decorate(mat, suit, id, wing, label);
    } else if (mat.name === 'Body' && o.parent?.name === 'Frame') {
      mat.envMapIntensity = 1.42;
      decorate(mat, kart, id, wing);
    } else if (mat.name === 'Piel') {
      if (mat.onBeforeCompile === T.Material.prototype.onBeforeCompile) mat = o.material = mat.clone();
      mat.color.set(0x222730);
      mat.roughness = .71;
      decorate(mat, `
        float knuckle = p.y-.127+.23*(x-.12);
        diffuseColor.rgb=mix(diffuseColor.rgb,teamInk,band(knuckle,.012));
        diffuseColor.rgb=mix(diffuseColor.rgb,white,band(knuckle+.017,.0025));
      `, id, wing);
    } else if (mat.name === 'Tires') {
      mat.color.set(0x242427);
      mat.roughness = .68;
    } else if (mat.name === 'Rims') {
      mat.envMapIntensity = 1.57;
    }
  });
}



import * as T from 'three';

// Local jambs and glazing on the existing architecture batch. No extra geometry
// per window. Dimensions distinguish towers, pit glazing and floodlight heads.
export function facades(mat:T.MeshLambertMaterial, dusk:boolean) {
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 facade; varying float kind;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      facade=position*size;
      facade.y+=instanceMatrix[3].y;
      kind=0.;
      if(size.x>7.9 && size.y>9.9 && size.z>6.9)kind=1.;
      if(size.x>15.9 && size.y>2. && size.y<2.3 && size.z>13.9)kind=2.;
      if(size.x>8.8 && size.y>1.63 && size.y<1.8 && size.z<.3)kind=2.;
      if(abs(instanceMatrix[3].y-15.64)<.01 && abs(size.x-.83)<.01)kind=3.;
      facade.x=abs(normal.x)>.5?facade.z:facade.x;
      facade.z=dot(instanceMatrix[3].xz,vec2(.63,.39));
      `);
    shader.fragmentShader='varying vec3 facade; varying float kind;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      if(kind>.5 && kind<2.5){
        vec2 uv=facade.xy/vec2(1.55,3.5);
        vec2 tile=floor(uv)+floor(facade.z);
        float randomPane=fract(sin(dot(tile,vec2(51.28,7.14)))*1932.);
        vec2 pane=abs(fract(uv)-.5);
        vec2 aa=clamp(fwidth(uv),.008,.24);
        float glass=1.-smoothstep(.454-aa.x,.454+aa.x,pane.x);
        if(kind<1.5) glass*=1.-smoothstep(.336-aa.y,.336+aa.y,pane.y);
        vec3 ray=normalize(vViewPosition);
        float shine=pow(1.-abs(dot(ray,normal)),3.);
        float reflection=clamp(facade.y*.021+.1+.3*shine,0.,1.);
        vec3 sky=mix(vec3(.018,.034,.048),vec3(.27,.38,.48),reflection);
        vec3 indoors=sky*(.6+.42*randomPane);
        if(${dusk?'true':'false'}){
          indoors*=.46;
          if(randomPane>.69)indoors=vec3(1.,.60,.25)*(.25+randomPane*.4);
        }
        outgoingLight=mix(outgoingLight,indoors,glass*.85);
      }
      if(kind>2.5)outgoingLight=vec3(5.,4.7,4.);
      #include <opaque_fragment>`);
  };
}

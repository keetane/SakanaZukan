export const noiseGLSL = `
float hash3(vec3 p){p=fract(p*.3183099+vec3(.1,.2,.3));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .53*noise3(p)+.27*noise3(p*2.07)+.13*noise3(p*4.13)+.065*noise3(p*8.23);}
`;
export const skyVertex = `varying vec3 vDirection;void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const skyFragment = `
uniform vec3 skyColor;uniform vec3 hazeColor;uniform vec3 sunDirection;varying vec3 vDirection;
${noiseGLSL}
void main(){vec3 d=normalize(vDirection);float y=max(d.y,0.);vec3 color=mix(hazeColor,skyColor,pow(y,.2));float sun=max(dot(d,sunDirection),0.);color+=vec3(1.,.84,.59)*pow(sun,120.)*.38+vec3(1.,.93,.72)*pow(sun,1800.)*3.;vec2 cp=d.xz/(max(d.y,.045)+.35);float cloud=fbm(vec3(cp*2.1,.35));float veil=smoothstep(.52,.73,cloud)*smoothstep(.04,.25,d.y);color=mix(color,vec3(.93,.94,.90),veil*.75);gl_FragColor=vec4(color,1.);
#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`;
export const waterVertex = `
uniform float time;uniform float waveHeight;uniform mat4 reflectionMatrix;varying vec3 vWorld;varying vec4 vReflect;
float wave(vec2 p){return sin(dot(p,vec2(.62,.32))*1.55+time*1.1)*.43+sin(dot(p,vec2(-.4,.8))*.83+time*.82)*.35+sin(dot(p,vec2(.12,.94))*3.2+time*1.65)*.13+sin(dot(p,vec2(.85,-.2))*5.4+time*2.1)*.06;}
void main(){vec4 world=modelMatrix*vec4(position,1.);world.y+=wave(world.xz)*waveHeight;vWorld=world.xyz;vReflect=reflectionMatrix*world;gl_Position=projectionMatrix*viewMatrix*world;}`;
export const waterFragment = `
uniform float time;uniform float waveHeight;uniform vec3 waterColor;uniform vec3 deepColor;uniform vec3 hazeColor;uniform vec3 sunDirection;uniform sampler2D reflectionTexture;uniform float hasReflection;uniform vec3 splashCenter;uniform float splashPower;uniform float shoreType;varying vec3 vWorld;varying vec4 vReflect;
${noiseGLSL}
float surface(vec2 p){return sin(dot(p,vec2(.62,.32))*1.55+time*1.1)*.43+sin(dot(p,vec2(-.4,.8))*.83+time*.82)*.35+sin(dot(p,vec2(.12,.94))*3.2+time*1.65)*.13+sin(dot(p,vec2(.85,-.2))*5.4+time*2.1)*.06;}
void main(){
 vec2 p=vWorld.xz;float e=.035;float dx=(surface(p+vec2(e,0))-surface(p-vec2(e,0)))/(2.*e);float dz=(surface(p+vec2(0,e))-surface(p-vec2(0,e)))/(2.*e);
 float rip=noise3(vec3(p*5.3+time*.2,time*.17));float rip2=noise3(vec3(p.yx*9.7-time*.13,time*.21));
 // Fine directional capillary waves perturb reflection without the old broad smears.
 float capillaryFade=1.-smoothstep(.12,.55,length(fwidth(p)));
 vec2 capillary=vec2(cos(dot(p,vec2(9.,13.))+time*2.6),sin(dot(p,vec2(-15.,7.))-time*3.2))*.032*capillaryFade;
 vec3 n=normalize(vec3(-dx*waveHeight+(rip-.5)*.06+capillary.x,1.,-dz*waveHeight+(rip2-.5)*.06+capillary.y));
 vec3 viewDir=normalize(cameraPosition-vWorld);float fresnel=.025+.975*pow(1.-max(dot(n,viewDir),0.),5.);float distanceToEye=length(cameraPosition-vWorld);
 vec3 color=mix(waterColor*.85,deepColor,smoothstep(3.,42.,distanceToEye));
 float caustic=pow(1.-abs(sin(p.x*3.1+sin(p.y*2.7+time*.6)+rip*2.)),18.);color+=vec3(.035,.075,.05)*caustic*exp(-distanceToEye*.18);
 vec3 reflected=mix(hazeColor,vec3(.29,.49,.63),clamp(reflect(-viewDir,n).y,0.,1.));
 if(hasReflection>.5){vec2 uv=vReflect.xy/vReflect.w;uv+=n.xz*.009;reflected=texture2D(reflectionTexture,clamp(uv,.002,.998)).rgb;}
 color=mix(color,reflected,clamp(fresnel*.91+.06,0.,.96));
 vec3 halfDir=normalize(sunDirection+viewDir);float glint=pow(max(dot(n,halfDir),0.),260.);color+=vec3(1.,.89,.72)*glint*2.5;
 float crest=smoothstep(.6,.8,surface(p))*smoothstep(.45,.7,rip)*.08;
 float wakeDistance=length(p-splashCenter.xz);float ripple=pow(max(0.,sin(wakeDistance*10.-time*9.)),10.)*exp(-wakeDistance*.8)*splashPower;
 float edge=5.6+sin(p.y*.17)*1.6+sin(p.y*.047)*2.2+max(0.,-p.y-10.)*.20;
 float breaker=.5+.5*sin(time*1.3+p.y*.63);float lace=smoothstep(.35,.70,noise3(vec3(p*11.,time*.35)));
 float coast=shoreType>.5&&shoreType<1.5?exp(-abs(abs(p.x)-edge+breaker*.16)*3.8)*(.12+.25*breaker)*lace:shoreType>1.5?exp(-abs(p.y-.7-breaker*.45)*2.)*breaker*lace*.7:0.;
 // Fine whitecaps are geometric wave crests, not a scrolling background texture.
 color=mix(color,vec3(.81,.91,.86),clamp(crest+ripple*.8+coast,0.,.8));
 float fog=1.-exp(-distanceToEye*.0045);color=mix(color,hazeColor,fog);
 gl_FragColor=vec4(color,.91);
#include <tonemapping_fragment>\n#include <colorspace_fragment>\n
}`;

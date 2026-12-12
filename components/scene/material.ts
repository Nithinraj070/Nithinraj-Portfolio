// Weathering is sampled in object space to keep the grain aligned across fractures.
export const vertex = `
varying vec3 pos;
varying vec3 n;
varying vec3 viewN;
void main(){
 pos=position;n=normal;viewN=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
export const fragment = `
varying vec3 pos;
varying vec3 n;
varying vec3 viewN;
uniform sampler2D stone;
uniform float center;
uniform float h;
uniform float index;
float stroke(float x,float w){
 float aa=max(fwidth(x)*.7,.001);
 return 1.-smoothstep(w-aa,w+aa,abs(x));
}
void main(){
 float y=pos.y+center;
 bool side=abs(n.x)>.5;
 float x=side?pos.z:pos.x;
 vec2 uv=vec2(x*.38+.5,y*.192+.5);
 vec3 raw=texture2D(stone,uv).rgb;
 float grain=raw.r;
 float detail=(texture2D(stone,uv*2.7).r-.35);
 float rim=pow(1.-abs(viewN.z),3.);
 float shade=smoothstep(-1.5,2.9,y);
 float sky=smoothstep(-.65,1.15,x+.25*y);
 float light=side?.036+.14*sky*shade:.09+.39*shade+.46*sky*shade;
 light+=.26*max(0.,viewN.y)+.14*rim;
 vec3 col=vec3(.94,.98,1.04)*(pow(grain,1.78)*light+detail*.06+.012);
 float w=side?.62:1.04;
 float edge=min(w-abs(x),h*.5-abs(pos.y));
 col+=vec3(.52,.55,.58)*stroke(edge,.004)*(.15+shade*.7);
 float panel=abs(x-w*.68);
 float fine=stroke(panel,.006)+stroke(panel-.04,.002)+stroke(x+w*.80,.004);
 col*=1.-min(1.,fine)*.78;
 col+=.11*stroke(panel-.009,.003)*shade;
 float t=mod(y+.17,.135);
 col+=stroke(t-.067,.005)*step(.02,panel)*step(panel,.058)*.18;
 float fracture=min(index>0.?pos.y+h*.5:6.,index<3.?h*.5-pos.y:6.);
 float lane=side?10.:abs(x+.59);
 vec3 fire=vec3(1.,.205,.035);
 float beam=stroke(lane,.017);
 float heat=exp(-fracture*12.)*.41+exp(-fracture*2.8)*.09;
 heat+=exp(-lane*18.)*.61+exp(-lane*3.)*.12;
 col+=fire*heat*(.3+grain*1.7);
 col+=fire*(beam*1.35+stroke(fracture,.012)*1.5);
 col+=vec3(.75,.58,.29)*(stroke(lane,.007)+stroke(fracture,.005));
 if(abs(n.y)>.5){
   bool hot=n.y>0.?index<3.:index>0.;
   col=hot?mix(vec3(.98,.22,.025),vec3(1.,.83,.48),smoothstep(0.,.16,min(1.04-abs(pos.x),.62-abs(pos.z)))):raw*.055;
 }
 gl_FragColor=vec4(col,1.);
}`;

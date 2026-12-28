const vertex = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in uint id;
uniform highp usampler2D pts;
uniform vec3 R,U,Eye,V;
uniform vec2 origin, screen;
uniform float px,cutoff;
flat out vec3 coeff;
flat out vec4 color;
void main(){
    ivec2 at=ivec2(int(id&1023u)*2,int(id>>10));
    uvec4 pos=texelFetch(pts,at,0);
    vec3 p=uintBitsToFloat(pos.xyz);
    vec3 rel=p-Eye;
    float depth=-dot(rel,V);
    vec2 slope=vec2(dot(R,rel),dot(U,rel))/depth;
    vec2 ctr=(slope-origin)*px;
    color=vec4((uvec4(pos.w)>>uvec4(0,8,16,24))&255u)/255.;
    if(any(greaterThan(abs(ctr),screen*.52+px*.068))||color.a<.002){
        gl_Position=vec4(2,2,0,1);gl_PointSize=1.;return;
    }
    uvec3 cov=texelFetch(pts,at+ivec2(1,0),0).xyz;
    vec2 a=unpackHalf2x16(cov.x),b=unpackHalf2x16(cov.y),c=unpackHalf2x16(cov.z);
    mat3 M=mat3(a.x,a.y,b.x,a.y,b.y,c.x,b.x,c.x,c.y)*(px*px/2048.);
    vec3 jr=(R+slope.x*V)/depth, ju=(U+slope.y*V)/depth;
    vec3 mr=M*jr,mu=M*ju;
    float xx=dot(mr,jr),xy=dot(mr,ju),yy=dot(mu,ju);
    float aa=cutoff > 3.0 ? .127 : .088;
    xx+=aa;yy+=aa;
    float radius=cutoff*sqrt(max(xx,yy));
    float diam=clamp(ceil(radius*2.),1.,128.);
    gl_Position=vec4(2.*ctr/screen,0.,1.);
    gl_PointSize=diam;
    coeff=vec3(yy,2.*xy,xx)*(-.72134752*diam*diam/max(.001,xx*yy-xy*xy));
}`;
var fragment = `#version 300 es
precision highp float;
flat in vec3 coeff;
flat in vec4 color;
out vec4 frag;
void main(){
    vec2 d=gl_PointCoord-.5;
    float power=dot(vec3(d.x*d.x,d.x*d.y,d.y*d.y),coeff);
    float alpha=min(.997,color.a*exp2(power));
    frag=vec4(color.rgb*alpha,alpha);
}`;
var fullVertex = `#version 300 es
out vec2 uv;
void main(){
    uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
var maskFragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform float aspect;
out vec4 frag;
float hash(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y)-.5;
}
void main(){
    vec2 p=(uv-.5)*vec2(1.,aspect);
    vec2 q=abs(p)-vec2(.45,aspect*.466);
    float rnd=.115+.028*sin(p.x*4.+p.y*3.)+.027*noise(uv*9.);
    vec2 b=q+rnd;
    float d=rnd-length(max(b,0.))-min(max(b.x,b.y),0.);
    vec2 warp=vec2(noise(p*24.+6.),noise(p*19.))+vec2(noise(p*73.),noise(p*81.+7.))*.37;
    vec2 f=p+.003*warp+.018*vec2(sin(6.*p.y+p.x),sin(5.*p.x-p.y));
    float side=smoothstep(-.045,.045,q.x-q.y+.01*noise(f*11.));

    float br=mix(noise(f.yx*vec2(740.,19.)),noise(f*vec2(800.,17.)),side);
    float striation=mix(noise(f.yx*vec2(320.,11.)),noise(f*vec2(370.,14.)),side);
    float grain=hash(floor(p*1450.))-.5;
    float texture1=noise(f*8.+11.)*.031+noise(f*23.)*.014+noise(f*70.)*.012+noise(f*160.)*.006;
    float erode=texture1+striation*.021+br*.014+grain*.005;
    float m=d+erode;
    float wash=smoothstep(-.041,.059,d+texture1*.87);
    float veil=smoothstep(-.021,.03,m);
    float core=smoothstep(-.008,.013,m);
    float dry=smoothstep(-.002,.003,m+br*.021+grain*.01);
    float alpha=(.235*wash+.265*veil+.36*core+.14*dry)*smoothstep(.0001,.015,min(.5-abs(p.x),aspect*.5-abs(p.y)));
    float bleed=1.-smoothstep(-.009,.101,d+.73*erode);
    frag=vec4(alpha,bleed,clamp(.5+warp*.69+br*.3+grain*.38,0.,1.));
}`;
var postFragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D picture, paint;
uniform float lod;
out vec4 frag;
void main(){
    vec4 mask=texture(paint,uv);
    if(mask.r<.001){frag=vec4(0);return;}
    float e=mask.g;
    vec2 v=uv+e*e*(mask.ba-.5)*vec2(.025,.017);
    vec3 sharp=textureLod(picture,v,0.).rgb;
    vec3 near=textureLod(picture,v,lod).rgb;
    vec3 wide=textureLod(picture,v,lod+2.25).rgb;
    vec3 soft=textureLod(picture,v,lod+3.8).rgb;
    vec3 haze=mix(near,wide,.48);
    vec3 pigment=mix(haze,soft,.17);
    vec3 col=mix(sharp,pigment,.87*e);
    col+=(mask.b-.5)*.012*e;
    col=clamp(col,0.,1.);
    frag=vec4(col*mask.r,mask.r);
}`;

// Animación de Nala (WebGL) del prototipo, sin cambios de lógica. Ver docs/prototipo/js/mascota-animada.js.
// Se mantiene en JavaScript minificado: es código heredado y se ignora en ESLint y Prettier.
/* Nala: una sola foto deformada en tiempo real (WebGL). Coordenadas en píxeles de /img/nala.webp (980×1300). */
export function crearNala(cv,listo){
  var gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});if(!gl)return null;
  var VS='#version 300 es\nin vec2 a;out vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  var FS=['#version 300 es','precision highp float;in vec2 v;out vec4 o;uniform sampler2D N,L;',
  'uniform vec4 M;/*margen: x0,y0,ancho,alto*/uniform vec2 look,ojo;uniform float giro,sube,oreI,oreD,boca,leng,lado,risa,ceja,nariz,resp,baja;',
  'const vec2 PV=vec2(515.,705.);const vec2 E1=vec2(364.,315.),E2=vec2(664.,327.);',
  'float g(vec2 p,vec2 c,vec2 s){vec2 d=(p-c)/s;return exp(-dot(d,d));}',
  'vec4 T(vec2 p){vec2 u=p/vec2(980.,1300.);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec4(0.);vec4 c=texture(N,u);return vec4(c.rgb*c.a,c.a);}',
  /* labio superior de la boca */
  'float yb(float x){float d=(x-515.)/80.;return 533.-risa*5.*d*d;}',
  'float hueco(float x){float d=(x-515.)/78.;return boca*pow(max(0.,1.-d*d),.8);}',
  /* párpado: devuelve de dónde leer y cuánto oscurecer */
  'vec3 parpado(vec2 q,vec2 c,float b,float ab){vec2 r=vec2(54.,42.);float dx=(q.x-c.x)/r.x;if(abs(dx)>1.||(b<.004&&ab<.004))return vec3(q,1.);',
  ' float k=sqrt(1.-dx*dx),yt=c.y-r.y*k,yo=c.y+r.y*.92*k,A=c.y-112.,Z=c.y+104.,som=1.;float e=mix(yt,yo+1.,b),f=mix(yo,yt+4.,ab);',
  ' if(q.y>A&&q.y<e){som=1.-.62*b*exp(-(e-q.y)/5.)-.10*b*smoothstep(A,e,q.y);q.y=A+(q.y-A)*(yt-A)/(e-A);}',
  ' else if(q.y<Z&&q.y>f){som=1.-.3*ab*exp(-(q.y-f)/6.);q.y=Z-(Z-q.y)*(Z-yo)/(Z-f);}',
  ' return vec3(q,som);}',
  'vec4 lengua(vec2 q,float esc){float ang=lado*.5;float y0=yb(q.x)-4.,Lt=188.;float t=q.y-y0;float x=q.x-515.-ang*max(t,0.)*max(t,0.)/190.;float vv=(t+Lt*(1.-leng))/Lt;float W=128.*(1.+.05*leng);',
  ' vec2 u=vec2(x/W+.5,vv);if(t<0.||u.x<0.||u.x>1.||u.y>1.||leng<.02)return vec4(0.);vec4 c=texture(L,u);float a=c.a*smoothstep(0.,5.,t);float z=mix(.38,1.,smoothstep(0.,34.,t));',
  ' z*=1.+.10*sin(u.x*3.1416)*smoothstep(.3,.9,vv);return vec4(c.rgb*z*a,a);}',
  'void main(){vec2 p=M.xy+v*M.zw;',
  /* respiración */
  ' float pe=smoothstep(760.,1050.,p.y);p.x=515.+(p.x-515.)/(1.+resp*.012*pe);p.y+=resp*3.*(1.-pe*.6);',
  /* cabeza: giro sobre el cuello, con las orejas incluidas */
  ' float ax=abs(p.x-515.);float lim=690.+95.*smoothstep(170.,330.,ax);float w=1.-smoothstep(lim-70.,lim+75.,p.y);',
  ' float an=giro*w,s=sin(an),c=cos(an);vec2 q=p-PV;q=vec2(c*q.x+s*q.y,-s*q.x+c*q.y)+PV;q.y-=sube*w;q.y-=baja*w;',
  /* profundidad: el hocico se mueve más que la nuca */
  ' float pr=g(q,vec2(515.,470.),vec2(150.,140.))*30.+g(q,vec2(515.,400.),vec2(330.,300.))*20.;q-=look*vec2(1.,.8)*pr;',
  ' q.x-=look.x*-9.*smoothstep(200.,340.,abs(q.x-515.))*w;',
  /* orejas */
  ' float oi=smoothstep(215.,330.,515.-q.x)*smoothstep(260.,720.,q.y)*w,od=smoothstep(215.,330.,q.x-515.)*smoothstep(260.,720.,q.y)*w;',
  ' q.x+=oreI*oi*60.-oreD*od*60.;q.y+=abs(oreI)*oi*26.+abs(oreD)*od*26.;',
  /* cejas y nariz */
  ' q.y+=ceja*(g(q,E1+vec2(18.,-74.),vec2(70.,30.))+g(q,E2+vec2(-18.,-74.),vec2(70.,30.)))*16.;q.y+=nariz*g(q,vec2(515.,430.),vec2(80.,52.))*9.;',
  /* sonrisa: suben las comisuras y las mejillas */
  ' q.y+=risa*(g(q,vec2(415.,560.),vec2(62.,60.))+g(q,vec2(615.,560.),vec2(62.,60.)))*17.;',
  ' vec2 h=q;float hu=hueco(q.x),y0=yb(q.x),t=q.y-y0;vec4 col;float som=1.;bool den=false;',
  ' if(t>0.){if(t<hu){den=true;}else{float cx=exp(-pow((q.x-515.)/150.,2.));float gg=max(hu,boca*cx*.72);float f=1.-smoothstep(0.,1.,(t-hu)/(215.));q.y-=gg*f;if(q.y<y0)q.y=y0+1.;}}',
  ' if(den){float z=t/max(hu,1.);vec3 m=mix(vec3(.10,.03,.045),vec3(.36,.12,.15),smoothstep(.2,1.,z));m*=.65+.35*(1.-pow(abs(q.x-515.)/78.,2.));col=vec4(m,1.);',
  '  float br=smoothstep(0.,3.,t)*smoothstep(0.,3.,hu-t);col=mix(T(vec2(q.x,y0-1.)),col,br);}',
  ' else{vec3 a=parpado(q,E1,ojo.x,risa*.16);vec3 b=parpado(a.xy,E2,ojo.y,risa*.16);som=a.z*b.z;col=T(b.xy);col.rgb*=som;}',
  /* sombra y lengua */
  ' if(leng>.02){float sh=0.;for(int i=0;i<6;i++){float r=float(i)*1.047;sh+=lengua(h-vec2(5.+cos(r)*7.,9.+sin(r)*7.),1.).a;}col.rgb*=1.-.40*sh/6.;vec4 l=lengua(h,1.);col=l+col*(1.-l.a);}',
  ' o=col;}'].join('\n');
  function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
  var P=gl.createProgram();
  try{gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P)}catch(e){console.warn(e.message);return null}
  gl.useProgram(P);var bf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);var la=gl.getAttribLocation(P,'a');gl.enableVertexAttribArray(la);gl.vertexAttribPointer(la,2,gl.FLOAT,false,0,0);
  var U={};['N','L','M','look','ojo','giro','sube','oreI','oreD','boca','leng','lado','risa','ceja','nariz','resp','baja'].forEach(function(k){U[k]=gl.getUniformLocation(P,k)});
  function tex(i,src,cb){var im=new Image();im.onload=function(){var t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);cb()};im.src=src}
  var n=0,ok=false;function ya(){if(++n===2){ok=true;listo&&listo()}}
  tex(0,'/img/nala.webp',ya);tex(1,'/img/lengua.webp',ya);gl.uniform1i(U.N,0);gl.uniform1i(U.L,1);
  /* estado: cada valor persigue a su meta con un resorte */
  var K=['lx','ly','giro','sube','baja','oreI','oreD','boca','leng','lado','risa','ceja','nariz','cierre'],RI={lx:60,ly:60,giro:55,sube:80,baja:70,oreI:48,oreD:48,boca:150,leng:95,lado:40,risa:80,ceja:120,nariz:240,cierre:200},S={},V={},M={};K.forEach(function(k){S[k]=V[k]=M[k]=0});
  var AM=[-110,-70,1200,1370],G={n:'calma',t:0,fin:0},mira={x:0,y:0,t:-9},par={t:2,d:0,g:0},t0=0,ult=0;
  /* expresiones */
  var EX={
   calma:function(){return {}},
   curiosa:function(t){return {giro:.17,ceja:.8,oreI:.12,oreD:-.05,ly:-.1}},
   curiosa2:function(t){return {giro:-.17,ceja:.7,oreD:.12}},
   jadea:function(t){var j=Math.sin(t*15);return {boca:44+j*7,leng:.86+j*.07,risa:1,ceja:.25,baja:j*2.4,lado:.12*Math.sin(t*1.3),oreI:.03*j,oreD:.03*j}},
   feliz:function(t){var j=Math.sin(t*13);return {boca:40+j*6,leng:.72+j*.06,risa:1,cierre:.8,giro:.11*Math.sin(t*3.2),baja:j*3}},
   lame:function(t){var k=t%1;return {boca:16,leng:k<.55?.50:.06,lado:k<.55?(-.9+k*3.3):0,nariz:-1,cierre:.35}},
   bano:function(t){return {cierre:1,baja:-3+Math.sin(t*5)*2,giro:.07*Math.sin(t*2.2),risa:.75,oreI:.05,oreD:.05}},
   guino:function(t){return {giro:-.09,risa:.9,boca:14,leng:.34,uno:1}},
   caricia:function(t){return {cierre:.93,baja:9+Math.sin(t*6)*2,risa:.9,oreI:-.10,oreD:-.10,giro:.05*Math.sin(t*2.6)}},
   huele:function(t){return {nariz:Math.sin(t*22),ly:-.35,ceja:.4,baja:-5}},
   sacude:function(t){var s=Math.sin(t*26)*Math.exp(-t*.9);return {giro:.20*s,oreI:.55*s,oreD:-.55*s,cierre:1,boca:10}},
   preocupada:function(t){return {ceja:1.25,baja:10,oreI:-.10,oreD:-.10,giro:.05,ly:.2}}
  };
  function gesto(n,seg){G={n:n,t:t0,fin:t0+(seg||2.4)}}
  function paso(dt,t){var e=EX[G.n](t-G.t);if(t>G.fin&&G.n!=='calma'){G={n:'calma',t:t,fin:0};e={}}
    K.forEach(function(k){M[k]=e[k]||0});
    var a=t-mira.t<3.5?1:0;M.lx+=a?mira.x:.35*Math.sin(t*.43)+.2*Math.sin(t*1.1);M.ly+=a?mira.y:.18*Math.sin(t*.57);M.giro+=M.lx*-.035+.018*Math.sin(t*.8);
    M.oreI+=.02*Math.sin(t*1.7);M.oreD+=.02*Math.sin(t*1.7+1);
    K.forEach(function(k){var r=RI[k],am=2*Math.sqrt(r)*(k.slice(0,3)==='ore'?.34:k==='giro'?.7:.95);for(var i=0;i<2;i++){V[k]+=((M[k]-S[k])*r-V[k]*am)*dt/2;S[k]+=V[k]*dt/2}});
    /* las orejas siguen el giro con retraso */
    V.oreI+=V.giro*dt*9;V.oreD-=V.giro*dt*9;
    if(t>par.t){par.d=t;par.t=t+(Math.random()<.22?.32:2.2+Math.random()*3)}
  }
  function pinta(t){var x=t-par.d,b=x<.24?Math.sin(Math.min(1,x/.24)*Math.PI):0;var c=Math.max(0,Math.min(1,S.cierre));var o1=Math.max(b,c),o2=o1;if(EX[G.n]===EX.guino)o2=Math.max(o2,Math.min(1,(t-G.t)*7,Math.max(0,(G.fin-t)*7)));
    gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(U.M,AM[0],AM[1],AM[2],AM[3]);gl.uniform2f(U.look,S.lx,S.ly);gl.uniform2f(U.ojo,o1,o2);gl.uniform1f(U.resp,Math.sin(t*2.1));
    gl.uniform1f(U.boca,Math.max(0,S.boca));gl.uniform1f(U.leng,Math.max(0,Math.min(1,S.leng)));gl.uniform1f(U.risa,Math.max(0,S.risa));
    ['giro','sube','baja','oreI','oreD','lado','ceja','nariz'].forEach(function(k){gl.uniform1f(U[k],S[k])});gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  var vis=true,raf=0;
  function mide(){var r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.75);var w=Math.min(1400,Math.round(r.width*d)),h=Math.round(w*AM[3]/AM[2]);if(w>0&&(cv.width!==w||cv.height!==h)){cv.width=w;cv.height=h}}
  function bucle(ms){raf=0;if(!vis)return;var t=ms/1000,dt=Math.min(.04,t-ult||.016);ult=t;t0=t;if(ok){mide();paso(dt,t);pinta(t);A.alCuadro&&A.alCuadro(S)}raf=requestAnimationFrame(bucle)}
  var A={gesto:gesto,mirar:function(x,y){mira={x:Math.max(-1,Math.min(1,x)),y:Math.max(-1,Math.min(1,y)),t:t0}},estado:S,ver:function(x){vis=x;if(x&&!raf)raf=requestAnimationFrame(bucle)},actual:function(){return G.n},
    foto:function(n,seg){/* prueba: avanza el reloj a mano */ok&&mide();G={n:n,t:0,fin:99};par.t=99;par.d=-9;mira.t=-9;t0=0;for(var i=0,T=0;i<seg*60;i++){T+=1/60;t0=T;paso(1/60,T)}pinta(T)}};
  A.ver(true);return A;
}

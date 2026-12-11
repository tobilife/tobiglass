// 굴절 셰이더 (WebGL2, GLSL ES 3.00). 크로뮴의 SVG 필터와 같은 그림을 낸다:
// 테두리 단면의 스넬 굴절 곡선으로 뒤 그림을 끌어오고(채널별 분산), 흐림·채도·밝기, 틴트, 테두리 빛 순서로 겹친다.
// 변위 맵을 그림으로 만들지 않는다: 둥근 사각형까지 거리와 법선을 화소마다 셰이더가 바로 구한다.

/** 곡선 표본 수 (셰이더의 uniform 배열 길이). */
export const CURVE_SAMPLES = 64

export const VERTEX = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}`

// 좌표는 모두 CSS px, 위쪽이 0이다.
// uGlass: 유리의 테두리 상자 (뷰포트 기준 x, y, 너비, 높이), uZoom: 화면에 보이는 크기 / 레이아웃 크기 (transform scale)
// uOrigin: 캔버스(안쪽 상자)가 테두리 상자에서 떨어진 거리, uSize: 출력 화소 수, uScale: CSS px 하나의 화소 수
// uPage: 찍어 둔 페이지 그림, uPageRect: 그 그림이 덮는 뷰포트 영역
export const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uPage;
uniform vec4 uPageRect,uGlass,uRadii,uTint;
uniform vec2 uZoom,uOrigin,uSize,uLight;
uniform float uScale,uBevel,uDisp,uLod,uSat,uBright,uSpec,uLine;
uniform float uCurve[${CURVE_SAMPLES}];
out vec4 outColor;
float curve(float t){float x=clamp(t,0.,1.)*${CURVE_SAMPLES - 1}.;int i=min(${CURVE_SAMPLES - 2},int(x));return mix(uCurve[i],uCurve[i+1],x-float(i));}
vec4 tap(vec2 p){return textureLod(uPage,(uGlass.xy+p*uZoom-uPageRect.xy)/uPageRect.zw,uLod);}
void main(){
  vec2 px=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y)/uScale+uOrigin;
  vec2 h=uGlass.zw*.5;
  vec2 p=px-h;
  vec2 s=vec2(p.x<0.?-1.:1.,p.y<0.?-1.:1.);
  float r=p.x<0.?(p.y<0.?uRadii.x:uRadii.w):(p.y<0.?uRadii.y:uRadii.z);
  vec2 q=abs(p)-(h-r);
  float inside;vec2 n;
  if(q.x>0.&&q.y>0.){float l=length(q);inside=r-l;n=l>1e-6?-s*q/l:vec2(0);}
  else if(q.x>q.y){inside=r-q.x;n=vec2(-s.x,0);}
  else{inside=r-q.y;n=vec2(0,-s.y);}
  vec2 d=n*((inside>0.&&inside<uBevel)?curve(inside/uBevel):0.);
  vec3 c=uDisp>0.?vec3(tap(px+d*(1.+uDisp)).r,tap(px+d).g,tap(px+d*(1.-uDisp)).b):tap(px+d).rgb;
  c=clamp(mix(vec3(dot(c,vec3(.213,.715,.072))),c,uSat)*uBright,0.,1.);
  c=mix(c,uTint.rgb,uTint.a);
  float aa=.75/uScale;
  float enter=smoothstep(-aa,aa,inside);
  float band=max(enter*(1.-smoothstep(uLine-aa,uLine+aa,inside)),.22*(1.-smoothstep(uLine,uLine*5.,inside))*enter);
  float f=-dot(n,uLight);
  c=mix(c,vec3(1),clamp(uSpec*(.12+.88*(f>0.?f*f:.45*f*f))*band,0.,1.));
  outColor=vec4(c*enter,enter);
}`

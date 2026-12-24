/* Duyungnya: gelembung kaca berisi foto Eli, memakai ekor. Satu sisik satu show teater Eli, semuanya sejak 2018.
   Bentuk ekornya dihitung kartu grafis dari 104 titik tulang, jadi bisa berenang. Foto Eli hanya dipotong bulat, isinya tidak diubah.
   Satuan di sini: tinggi layar = 10. Skala grupnya yang mengubahnya ke sentimeter. */
import {
  BufferAttribute, BufferGeometry, DataTexture, DoubleSide, FloatType, FrontSide, Group, InstancedBufferAttribute,
  InstancedBufferGeometry, LinearMipmapLinearFilter, Mesh, NearestFilter, PlaneGeometry, RGBAFormat, ShaderMaterial,
  SphereGeometry, Texture, Vector3, Vector4,
} from 'three';
import { AIR, cahayaDari, KAUS, LANGIT, LATAR } from './air.js';
import { acakan, kembangSepatu, taruh } from './bentuk.js';
import { DUYUNG_Y } from './tetapan.js';

const TAU = Math.PI * 2;
const NS = 104; // titik tulang
const SU = 1.95; // sampai mana tulangnya, dengan 1 = ujung sisik
const SA = 1.5; // sampai mana arah di lima ruas berlaku
const PUTAR = 12.5; // sisik per satu putaran
const HW = 1.27 * Math.PI / PUTAR;
const NM = 28; // mutiara di pinggang
const rad = d => d * Math.PI / 180;
const camp = (a, b, t) => a + (b - a) * t;
const halus = x => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
/** Tebal ekor di titik s (0 pinggang, 1 pangkal sirip). Rumus yang sama ada di TULANG. */
const jari = s => .27 + .73 * Math.pow(Math.max(0, Math.cos(Math.max(0, Math.min(1, s)) * Math.PI / 2)), 1.25);
const kurva = (a, x) => {
  const n = a.length - 1;
  const y = Math.max(0, Math.min(1, x)) * n;
  const i = Math.min(n - 1, Math.floor(y));
  const f = y - i;
  const [p, q, r, s] = [a[Math.max(0, i - 1)], a[i], a[i + 1], a[Math.min(n, i + 2)]];
  return q + .5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)));
};

const TULANG = /* glsl */`uniform highp sampler2D uTulang; uniform float uW, uPj, uT; varying vec3 vP, vN, vD;
  void kerangka(float S, out vec3 P, out vec3 M, out vec3 K) { float x = clamp(S/${SU}, 0., 1.)*${NS - 1}., i = min(floor(x), ${NS - 2}.), f = x-i; ivec2 a = ivec2(int(i), 0), b = a+ivec2(1, 0); P = mix(texelFetch(uTulang, a, 0).xyz, texelFetch(uTulang, b, 0).xyz, f); a.y = b.y = 1; M = normalize(mix(texelFetch(uTulang, a, 0).xyz, texelFetch(uTulang, b, 0).xyz, f)); a.y = b.y = 2; K = normalize(mix(texelFetch(uTulang, a, 0).xyz, texelFetch(uTulang, b, 0).xyz, f)); }
  float jari(float s) { return .27+.73*pow(max(cos(clamp(s, 0., 1.)*1.5707963), 0.), 1.25); }
  void tempat(vec3 a) { vP = a; vD = (modelMatrix*vec4(a, 1.)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(a, 1.); }`;
/* Cahaya dihitung dengan nilai linier, lalu dilengkungkan sekali di akhir oleh layar(). */
const BAHAN = /* glsl */`uniform vec3 uKam, uAtas, uTengah, uDasar, uSurya, uL; uniform float uT, uPirus, uRedup; varying vec3 vP, vN, vD; ${KAUS}
  vec3 air(vec3 d) { vec3 c = mix(uDasar*.7, uTengah, smoothstep(-.75, .1, d.y)); c = mix(c, uAtas, smoothstep(.05, .8, d.y)); float w = smoothstep(.58, .82, d.y+.07*sin(d.x*8.+uT*.8)+.05*sin(d.z*10.-uT)); return c+uSurya*w*1.5; }
  vec3 putihkan(vec3 c, float k) { return mix(c, vec3(dot(c, vec3(.40, .35, .25))), k); }
  vec3 langitD() { return mix(uAtas, vec3(.26, 1.02, .98)*dot(uAtas, vec3(.3, .45, .25))*1.25, uPirus); }
  vec3 pantul(vec3 d) { return air(d)*mix(vec3(1.), vec3(.50, 1.25, 1.35), uPirus*.8); }
  vec3 pelangi(float x) { return .5+.5*cos(6.28318*(x+vec3(0., .33, .67))); }
  vec3 layar(vec3 c) { c = max(c, 0.); return c/(c+.155)*1.019; }`;

const LETAK_SISIK = /* glsl */`attribute vec4 aI, aS, aK; uniform vec4 uKawanan[2]; uniform float uIsi;
  vec3 diKulit(vec2 q) {
    vec3 P, M, K; float bs = aK.w > 1.5 ? max(uIsi, .01) : 1., th = aI.y+bs*q.x*${HW.toFixed(5)}, s = aI.x+(q.y-.3)*2.15*aI.z*bs, r, h; kerangka(s, P, M, K); r = uW*jari(s);
    float riak = .05*pow(max(0., sin(aI.x*15.-uT*1.6+aS.x)), 3.)+.03*(aS.y-.5); h = r*(.03+(.125+riak+.5*aK.y)*q.y+.05*(1.-q.x*q.x)*sin(3.1416*min(1., q.y*1.08)));
    return P+M*cos(th)*(r*.82+h)+K*sin(th)*(r+h);
  }
  vec3 pusat(float t) { float a = 6.28318*(aS.x*.62+aS.w*.04)+t*(.13+.03*aS.y); return uKawanan[0].xyz+vec3(cos(a)*uKawanan[1].x*(.8+.4*aS.z), sin(a)*uKawanan[1].y+(aS.y-.5)*uKawanan[0].w+.3*sin(t*.6+aS.w*20.), sin(a+.9)*uKawanan[1].z*(.7+.6*aS.w)); }
  vec3 bebas(vec2 q) {
    vec3 c = pusat(uT), v = normalize(pusat(uT+.15)-c), a = normalize(cross(v, vec3(.1, 1., .2))), b = cross(a, v); float g = sin(uT*(1.3+aS.z)+aS.x*40.)*1.1+aS.w*6.28; vec3 k = a*cos(g)+b*sin(g), n = cross(k, v); float r = uW*jari(aI.x), l = 2.15*aI.z*uPj, w = r*${HW.toFixed(5)}*uKawanan[1].w;
    return c+k*q.x*w+v*(q.y-.5)*l*uKawanan[1].w+n*(1.-q.x*q.x)*w*.35*sin(3.1416*q.y);
  }
  vec3 letak(vec2 q) { float e = aK.x*aK.x*(3.-2.*aK.x); if (e >= 1.) return diKulit(q); vec3 b = bebas(q); if (e <= 0.) return b; vec3 k = diKulit(q); return mix(b, k, e)+vec3(sin(aS.x*50.), cos(aS.y*50.), .8)*sin(3.1416*e)*(1.-e)*.9; }`;

/** Sisiknya. aK: lekat, sorot, warna (2 ke atas: show tahun ini), istimewa (1 mutiara, 2 show berikutnya: pucat, tepinya berdenyut, dan baru tumbuh waktu ekornya lengkap). */
const sisikV = /* glsl */`${TULANG} ${LETAK_SISIK} varying vec3 vX, vY, vQ; flat varying vec4 vS, vI; varying vec4 vK;
  void main() { vec3 a = letak(position.xy), b = letak(position.xy+vec2(.05, 0.)), c = letak(position.xy+vec2(0., .035)); vX = normalize(b-a); vY = normalize(c-a); vN = normalize(cross(b-a, c-a)); vQ = position; vS = aS; vI = aI; vK = aK; tempat(a); }`;
const sisikF = /* glsl */`${BAHAN} varying vec3 vX, vY, vQ; flat varying vec4 vS, vI; varying vec4 vK;
  void main() {
    vec3 N = normalize(vN), V = normalize(uKam-vP); if (!gl_FrontFacing) N = -N; float blk = gl_FrontFacing ? 0. : 1.;
    vec2 q = vec2(vQ.x*.8, (vQ.y-.10)*1.35); float rho = length(q)+1e-4, ph = atan(q.x, q.y+.08), w = fwidth(rho*74.), jl = smoothstep(2.6, .5, w); vec2 g = q/rho; vec3 N0 = N;
    float gel = cos(rho*74.+vS.x*6.+1.5*sin(ph*3.))*.06+cos(rho*17.+vS.y*9.)*.07; N = normalize(N+jl*gel*(vX*g.x+vY*g.y)+jl*.07*cos(ph*30.)*smoothstep(.85, .2, rho)*(vX*g.y-vY*g.x)+(vX*(vS.z-.5)+vY*(vS.w-.5))*.20);
    float kos = step(1.5, vK.w), mut = vK.w*(1.-kos), baru = step(1.5, vK.z), nada = vK.z-2.*baru, tepi = max(smoothstep(.80, 1., abs(vQ.z))*smoothstep(.15, .45, vQ.y), smoothstep(.90, 1., vQ.y)), nv = max(dot(N, V), 0.), gl0 = smoothstep(.10, .70, vQ.y), ao = mix(1., mix(.07, 1., gl0*gl0)*mix(1., .55, smoothstep(.45, 1., abs(vQ.x))*(1.-smoothstep(.45, .95, vQ.y))), vK.x);
    vec3 alb = mix(vec3(.002, .10, .125), vec3(.010, .40, .375), smoothstep(.15, .9, vQ.y)); alb = mix(alb, vec3(.008, .23, .42), nada*.8); alb = mix(alb, mix(vec3(.30, .018, .14), vec3(.92, .13, .36), smoothstep(.1, .85, vQ.y)), baru); alb *= .72+.62*vS.x; alb = mix(alb, mix(vec3(.30, .95, .80), vec3(1.2, .62, .74), baru), tepi*.32); alb = mix(alb, vec3(.95, .74, .58), mut*.9); alb = mix(alb, mix(vec3(.30, .05, .13), vec3(.86, .27, .43), smoothstep(.05, .8, vQ.y)), kos);
    vec3 pl = pelangi(nv*1.45+vS.x*.30+vI.x*1.1+rho*.40+uT*.02), f0 = mix(mix(vec3(.05, .24, .23), vec3(.30, .10, .17), baru), pl*vec3(.85, .72, .85), .55); f0 = mix(f0, vec3(.85, .74, .62)*mix(vec3(1.), pl, .4), mut*.8); f0 = mix(f0, vec3(.62, .24, .36)*mix(vec3(1.), pl, .3), kos*.7);
    vec3 L = normalize(uL), Hh = normalize(L+V), R = reflect(-V, N), ch = uSurya*.42, sek = putihkan(langitD(), baru*.75); float ks = .52+.55*kaus(vD), nl = dot(N, L), nh = max(dot(N, Hh), 0.), a2 = .010, D = a2/(3.1416*pow(nh*nh*(a2-1.)+1., 2.)), F = pow(1.-nv, 5.);
    vec3 amb = mix(putihkan(uDasar, baru*.75)*1.3, sek*.62, smoothstep(-.95, 1., N.y))*mix(.55, 1., smoothstep(0., .8, dot(N0, V))), c = alb*(amb*ao+ch*ks*ao*(max(nl, 0.)*1.5+.35*max(-nl, 0.)*tepi)); vec3 sp = f0+(1.-f0)*F*.8;
    c += pantul(R)*sp*ao*.80+ch*ks*sp*min(D*.30, 14.)*smoothstep(-.1, .5, nl)*ao; c += mix(mix(langitD(), vec3(.2, .9, .8), .5), vec3(1., .45, .62), baru*.7)*pow(1.-max(dot(N0, V), 0.), 3.5)*.40*ao; c = mix(c, c*vec3(.30, .45, .5), blk*.7*vK.x);
    c += (1.-vK.x)*(alb*langitD()*(1.1+.9*vQ.y)+langitD()*(.05+.35*tepi)+pl*pantul(R)*.26); c += vK.y*(mix(vec3(.45, 1.15, .98), vec3(1.25, .55, .8), baru)*(.22+.9*tepi)+pl*.25); c += kos*vec3(1., .50, .66)*(tepi*(.42+.30*sin(uT*2.1))+(.05+.05*sin(uT*2.1))*vQ.y); c *= mix(1., .25, uRedup*(1.-min(1., vK.y*2.6))); gl_FragColor = vec4(layar(c), 1.);
  }`;

/** Badan kaca di bawah sisik: ekornya sudah berbentuk sebelum sisiknya lengkap. uv.x: putaran. */
const badanV = /* glsl */`${TULANG} varying vec3 vQ; vec3 k(vec2 q) { vec3 P, M, K; kerangka(q.x, P, M, K); float r = uW*jari(q.x); return P+M*cos(q.y)*r*.82+K*sin(q.y)*r; }
  void main() { vec3 a = k(position.xy); vN = normalize(cross(k(position.xy+vec2(0., .03))-a, k(position.xy+vec2(.01, 0.))-a)); vQ = position; tempat(a); }`;
const badanF = /* glsl */`${BAHAN} varying vec3 vQ; uniform float uKaca, uJumlah;
  float lebar(float y) { return mix(.72, 1., smoothstep(0., .42, y))*(y > .42 ? sqrt(max(0., 1.-pow((y-.42)/.58, 2.3))) : 1.); }
  void main() {
    float garis = 0., putar = vQ.y/6.28318, tr = vQ.z, atas = -1.; for (int k = -1; k < 3; k++) { float i0 = ${PUTAR}*(putar+floor(tr-putar)-float(k)), i = floor(i0+.5), x = (i0-i)*1.5748, y = (tr-i/${PUTAR})/2.15+.3, l = lebar(clamp(y, 0., 1.)); if (i < -.5 || i > uJumlah || y < .1 || y > 1. || abs(x) > l || y < atas) continue; atas = y; float d = min(l-abs(x), (1.-y)*1.2); garis = smoothstep(.16, .02, d)*smoothstep(.45, .7, y); }
    vec3 N = normalize(vN), V = normalize(uKam-vP); float f = pow(1.-abs(dot(N, V)), 2.2), a = clamp(.13+.62*f+garis*.34, 0., .95)*uKaca*smoothstep(0., .02, vQ.x); vec3 c = air(reflect(-V, N))*(.22+.9*f)+uSurya*kaus(vD)*.06+uAtas*(.06+.75*garis); gl_FragColor = vec4(layar(c)*a, a);
  }`;

const kainF = /* glsl */`${BAHAN} varying vec2 vQ; uniform float uIsi;
  float h11(float p) { p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
  float n1(float x) { float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h11(i), h11(i+1.), f); }
  void main() {
    vec3 N = normalize(vN), V = normalize(uKam-vP); if (dot(N, V) < 0.) N = -N; float v = vQ.y, u = vQ.x;
    float ujung = 1.-.045*n1(u*5.+3.)-.012*n1(u*17.+.5), potong = smoothstep(ujung, ujung-max(2.2*fwidth(v), .012), v); if (potong <= 0.) discard;
    float w1 = max(fwidth(u*17.), .02), j1 = smoothstep(.30+w1, .10, abs(fract(u*17.)-.5)), j2 = smoothstep(.24+w1, .08, abs(fract(u*17.+.5)-.5))*smoothstep(.22, .5, v), j3 = smoothstep(.22+w1*2., .06, abs(fract(u*34.+.25)-.5))*smoothstep(.55, .8, v)*.7, jr = max(j1, max(j2, j3))*(1.-.45*v), hl = pow(.5+.5*sin(u*150.), 4.)*.22*smoothstep(.1, .5, v)*smoothstep(.09, .03, w1);
    vec3 L = normalize(uL); float nl = dot(N, L), nv = max(dot(N, V), 0.), ks = .55+.50*kaus(vD), F = pow(1.-nv, 3.);
    vec3 warna = mix(vec3(.01, .34, .36), vec3(.03, .72, .66), smoothstep(0., .45, v)); warna = mix(warna, vec3(.42, .50, .92), smoothstep(.40, .80, v)*.55); warna = mix(warna, vec3(1.75, .34, .62), smoothstep(.55, .92, v)*.97); vec3 pl = pelangi(nv*.9+v*.8+u*.3+uT*.02);
    float pk = smoothstep(.45, .95, v)*.85; vec3 c = warna*(putihkan(mix(uDasar, langitD(), .5+.5*N.y), pk)*.60+uSurya*.62*ks*(max(nl, 0.)*.8+max(-nl, 0.)*1.05+.16)); c *= 1.-.45*jr*(1.-.5*v); c += warna*hl; vec3 R = reflect(-V, N); c += pantul(R)*(mix(vec3(.10), pl*.45, .6)*(.35+F))*.8+uSurya*ks*pow(max(dot(N, normalize(L+V)), 0.), 60.)*pl*.9;
    float a = mix(.92, .52, smoothstep(.05, .75, v)); a = mix(a, .68, smoothstep(.55, .95, v)); a = clamp(a+jr*.32+F*.28+hl*.3, 0., .97); a *= mix(1., .58, smoothstep(.62, ujung, v)); // makin ke ujung makin tembus, seperti sutra
    vec3 kc = pantul(R)*(.2+.8*F)+langitD()*(.14+.45*jr); float ka = .15+.55*F+.24*jr*(1.-.4*v)+.30*smoothstep(ujung-.09, ujung, v), isi = smoothstep(0., .25, uIsi*1.25-v); c = mix(kc, c, isi); a = mix(ka, a, isi)*potong; c *= mix(1., .3, uRedup); gl_FragColor = vec4(layar(c)*min(1., a*(1.+.45*smoothstep(.55, .9, v)*isi)), a);
  }`;
const LETAK_SIRIP = /* glsl */`attribute vec4 aT; uniform float uBuka, uFase, uBesar;
  vec3 kSirip(vec2 uv, vec2 b, vec2 t) {
    vec2 p = mix(t, b, uBuka)*uBesar; vec3 P, M, K; kerangka(1.+p.y/uPj*.92, P, M, K); float v = uv.y;
    float g = v*v*(.42*sin(3.1*v-uFase*1.1+uv.x*1.5)+.17*sin(uv.x*6.+v*4.2-uFase*1.5))+.060*v*sin(uv.x*27.+v*2.)*(.3+.7*v)+.07*v*v*v*sin(uv.x*41.-v*6.+uFase*1.9);
    return P+K*p.x*(1.-.10*g)+M*(g*uBesar*.55+.02);
  }`;
const siripV = /* glsl */`${TULANG} ${LETAK_SIRIP} varying vec2 vQ;
  void main() { vec3 a = kSirip(uv, position.xy, aT.xy), b = kSirip(uv+vec2(.02, 0.), position.xy+vec2(.02, 0.)*aT.z, aT.xy+vec2(.006, 0.)), c = kSirip(uv+vec2(0., .02), position.xy+vec2(position.x*.02, .02*aT.w), aT.xy+vec2(0., .02)); vN = normalize(cross(b-a, c-a)+vec3(0., 0., 1e-5)); vQ = uv; tempat(a); }`;
/** Rumbai tipis di pinggang. */
const rumbaiV = /* glsl */`${TULANG} uniform float uFase; varying vec2 vQ;
  vec3 k(vec2 q) { vec3 P, M, K; kerangka(0., P, M, K); float v = q.y, a = q.x*3.14159, g = v*(.13*sin(a*8.+uFase*.7)+.07*v*sin(a*19.-uFase*.9)+.05*sin(a*2.+uFase*.8)), r = uW*(1.02+.02*v+.46*v*v+g); return P-cross(M, K)*uW*(.70*v-.12*v*v+.10*v*sin(a*3.+1.)+g*.3)+M*cos(a)*r*.88+K*sin(a)*r; }
  void main() { vec3 a = k(position.xy), b = k(position.xy+vec2(.01, 0.)), c = k(position.xy+vec2(0., .02)); vN = normalize(cross(b-a, c-a)); vQ = position.xy; tempat(a); }`;
const mutiaraV = /* glsl */`${TULANG} attribute float aA; varying vec3 vR; void main() { vec3 P, M, K; kerangka(.004, P, M, K); vec3 k = M*cos(aA)*.91+K*sin(aA)*1.03; vR = normalize(k); vN = position; tempat(P+k*uW*1.04+position*uW*.116); }`;
const mutiaraF = /* glsl */`${BAHAN} varying vec3 vR;
  void main() { vec3 N = normalize(vN), V = normalize(uKam-vP), L = normalize(uL), R = reflect(-V, N); float nv = max(dot(N, V), 0.), F = pow(1.-nv, 4.), ao = .35+.65*smoothstep(-.6, .5, dot(N, vR)); vec3 pl = pelangi(nv*1.1+N.y*.35+.1);
    vec3 c = mix(vec3(.80, .70, .70), pl, .22)*(putihkan(mix(uDasar*1.5, uAtas*.85, smoothstep(-1., .9, N.y)), .6)+uSurya*.42*(max(dot(N, L), 0.)*1.1+.10))*ao; c += air(R)*(.05+.55*F)*ao+uSurya*pow(max(dot(N, normalize(L+V)), 0.), 160.)*1.4+uSurya*pow(max(dot(N, normalize(L+V)), 0.), 14.)*.10; c *= mix(1., .4, uRedup); gl_FragColor = vec4(layar(c), 1.); }`;

/** Gelembungnya bidang datar yang menghadap kamera; bulatnya, pantulannya, dan kaca di tepinya dihitung di sini. */
const gelembungV = /* glsl */`uniform vec4 uG; varying vec2 vL; varying vec4 vC; void main() { vL = position.xy*(uG.w*1.06+.05); vC = projectionMatrix*modelViewMatrix*vec4(uG.xyz+vec3(vL, 0.), 1.); gl_Position = vC; }`;
const gelembungF = /* glsl */`${BAHAN.replace('varying vec3 vP, vN, vD;', '')} ${LANGIT} varying vec2 vL; varying vec4 vC; uniform vec4 uG; uniform vec3 uFk, uFk2, uGanti; uniform float uAda, uGoyang; uniform sampler2D uFoto, uFoto2;
  vec3 isi(sampler2D f, vec2 uv) { vec3 c = texture2D(f, uv, -.6).rgb; return .155*c/(1.019-min(c, .985)); }
  vec3 kaca(vec2 q) { vec3 c = min(langit(q), .985); return .155*c/(1.019-c); }
  void main() {
    float R = uG.w, a0 = atan(vL.y, vL.x), gy = 1.+uGoyang*(.010*sin(2.*a0+uT*1.1)+.007*sin(3.*a0-uT*1.5)+.004*sin(5.*a0+uT*2.3)); vec2 p = vL*gy; float r = length(p), d = r-R, aa = fwidth(r)*1.1, tutup = smoothstep(aa, -aa, d); if (tutup <= 0.) discard;
    vec2 gr = p/(r+1e-5); float e = .42*R, t = clamp(-d/e, 0., 1.), nr = 1.-t; nr = nr*nr*(1.-.35*t); float nz = sqrt(max(0., 1.-nr*nr)); vec3 n = vec3(gr*nr, nz);
    vec2 q = (p*(1.-.10*nr*nr)-gr*nr*nr*nr*e*.34)/R; vec3 ft; float ombak = 0.;
    if (uGanti.z > 0.) { vec2 k = p/R-uGanti.xy; float g = length(k), x = uGanti.z*2.5-.2-g+.035*sin(atan(k.y, k.x)*5.+uT*4.); ombak = exp(-x*x*150.); vec2 s = k/(g+1e-4)*ombak*.06; ft = mix(isi(uFoto, uFk.xy+(q+s)*uFk.z), isi(uFoto2, uFk2.xy+(q-s)*uFk2.z), smoothstep(-.03, .05, x)); }
    else ft = isi(uFoto, uFk.xy+q*uFk.z);
    vec2 su = vC.xy/vC.w-gr*vec2(1./uRasio, 1.)*nr*nr*.22; float w = smoothstep(.0, .20, t)*uAda;
    vec3 Rf = reflect(vec3(0., 0., -1.), n), pl = pelangi(1.5*nz+.35*n.y+.2*n.x+uT*.03); float F = pow(1.-nz, 2.2);
    vec3 c = mix(kaca(su)*vec3(.80, .97, 1.)*.92, ft, w); c *= 1.-.22*smoothstep(.75, .97, nr)*(1.-smoothstep(.97, 1., nr)); c += air(Rf)*F*.85+pl*(uAtas*.5+.15)*smoothstep(.25, .95, nr)*(1.-smoothstep(.96, 1., nr)*.4)*.42; c += (uSurya*.5+pelangi(.5*p.x/R+.4*p.y/R+uT*.2)*.5)*ombak*.24;
    vec3 h1 = normalize(vec3(-.60, .64, .48)); vec2 k1 = vec2(dot(n, normalize(vec3(.7, .66, -.02))), dot(n, h1)); float s1 = smoothstep(.965, .99, k1.y)*smoothstep(.21, .16, abs(k1.x)), s2 = smoothstep(.93, .985, dot(n, normalize(vec3(.66, -.62, .42))))*.35, s3 = smoothstep(.80, .98, nr)*smoothstep(.2, .95, dot(gr, normalize(vec2(.45, -.9))))*.8, s4 = smoothstep(.88, .985, nr)*smoothstep(.35, 1., dot(gr, normalize(vec2(-.4, .92))));
    c += uSurya*(s1*1.5+s4*1.3)+mix(uAtas, uSurya, .4)*(s2+s3)*.8; gl_FragColor = vec4(layar(c)*tutup, tutup);
  }`;

const jaring = (nx, ny) => {
  const t = [];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      t.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
    }
  }
  return t;
};
const kisi = (nx, ny, f, G = BufferGeometry) => {
  const g = new G();
  const p = [];
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      p.push(...f(i / nx, j / ny));
    }
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(jaring(nx, ny));
  return g;
};

/** Tempat n + 1 sisik: [sepanjang ekor, sudut, panjang, nomor], melingkar dari pinggang ke pangkal sirip. */
function susunSisik(n) {
  const M = 4000;
  const v = [0];
  for (let i = 1; i <= M; i++) {
    v[i] = v[i - 1] + 1 / jari((i - .5) / M) / M;
  }
  const jml = n + 1.2;
  const letak = [];
  for (let i = 0, k = 0; i <= n; i++) {
    const x = (i + .35) / jml * v[M];
    while (v[k + 1] < x && k < M - 1) {
      k++;
    }
    const s = (k + (x - v[k]) / (v[k + 1] - v[k])) / M;
    letak.push([s, i * TAU / PUTAR, PUTAR / jml * v[M] * jari(s), i]);
  }
  const putaranDi = s => {
    const x = Math.min(1, s) * M;
    const k = Math.min(M - 1, Math.floor(x));
    return ((v[k] + (v[k + 1] - v[k]) * (x - k)) / v[M] * jml - .35) / PUTAR;
  };
  return { letak, putaranDi };
}

/** Dua daun sirip: bentuk terbuka [x, y, panjang] di kipas u (-1..1), v (0 pangkal, 1 ujung). */
const daunSirip = (u, v) => {
  const a = Math.abs(u);
  const pj = 1.25 + 2.55 * Math.pow(Math.sin(Math.min(1, a * 1.28) * Math.PI / 2), 1.8) * (1 - .30 * Math.pow(Math.max(0, a - .66) / .34, 1.5));
  let x = u * .27;
  let y = 0;
  const n = 18;
  for (let i = 0; i < n; i++) {
    const w = (i + .5) / n * v;
    const f = Math.sign(u) * Math.pow(a, .86) * rad(20 + 66 * Math.pow(w, .8));
    x += Math.sin(f) * pj * v / n;
    y += Math.cos(f) * pj * v / n;
  }
  return [x, y, pj];
};

/**
 * Letak duyungnya. g: gelembung [x, y, jari-jari]; e: ekor [z, panjang, tebal, arah di 5 ruas (derajat), maju mundur di 5 ruas, putaran];
 * pakai: di sisi mana gelembungnya memakai ekor itu [derajat, jarak dalam jari-jari]; bunga: [derajat, besar]; kecil: derajat gelembung kecilnya.
 */
export const POSE = {
  pc: { g: [0, 0, 2.7], e: [-.36, 5.77, .92, [-114, -36, 12, 62, 98], [0, 4, 4, 0, 0], 0], pakai: [-119, 1.1], bunga: [138, .5], kecil: 9 },
  hp: { g: [0, 0, 2.7], e: [-.36, 5.9, .92, [-114, -34, 14, 76, 112], [0, 4, 4, 0, 0], 0], pakai: [-119, 1.1], bunga: [138, .5], kecil: 19 }
};
/** Satu satuan di sini = 1,7 cm di dunia Wrapped. */
export const SKALA = 1.7;
/** Seberapa lebar fotonya kelihatan di gelembung: .58 sampai ke tepinya, untuk foto yang diguntingnya pas. 'laut' dan 'gaya' digunting lebih longgar. */
const LEBAR = .5 / 1.06;
const LEBAR_PAS = .575;
/** Kacanya menampilkan sampai .86 dari lebar itu. */
const KACA = .86;

/**
 * show: semua show teater Eli [{ no, tgl, setlist }], lagi: ada show berikutnya (tempat sisiknya sudah ada, masih bening).
 * tahun: '2026', sisik tahun itu merah muda. cat: bahan bercat untuk bunga di gelembungnya.
 */
export function buatDuyung({ show, lagi, tahun, cat, tenang }) {
  const N = show.length;
  const akar = new Group();
  akar.position.y = DUYUNG_Y;
  akar.scale.setScalar(SKALA);
  const data = new Float32Array(NS * 3 * 4);
  const tulang = new DataTexture(data, NS, 3, RGBAFormat, FloatType);
  tulang.minFilter = tulang.magFilter = NearestFilter;
  const U = {
    uTulang: { value: tulang },
    uW: { value: 1 },
    uPj: { value: 4 },
    uT: { value: 0 },
    uKam: { value: new Vector3(0, 0, 18) },
    uAtas: { value: new Vector3() },
    uTengah: { value: new Vector3() },
    uDasar: { value: new Vector3() },
    uSurya: { value: new Vector3() },
    uL: { value: new Vector3() },
    uPirus: { value: 0 },
    uRedup: { value: 0 },
    uFase: { value: 0 },
    uIsi: { value: 1 },
    uBuka: { value: 1 },
    uBesar: { value: 1 },
    uKawanan: { value: [new Vector4(.6, .6, -2.5, 3.2), new Vector4(7.5, 3.0, 4.5, 1.05)] }
  };
  const bahan = (vertexShader, fragmentShader, o = {}, u = {}) => new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...AIR, ...U, ...u }, ...o });
  const kaca = { transparent: true, premultipliedAlpha: true, depthWrite: false };
  const tambah = (g, m, urut) => {
    const x = new Mesh(g, m);
    x.frustumCulled = false;
    x.renderOrder = urut;
    akar.add(x);
    return x;
  };

  // ---------- sisik
  const n1 = lagi ? N + 1 : N;
  const { letak: tempat, putaranDi } = susunSisik(n1 - 1);
  const letak = tempat.reverse(); // show pertama dekat sirip, yang terbaru di pinggang
  const lekat = new Float32Array(n1 * 4);
  const setlist = [...new Set(show.map(s => s.setlist))];
  const NADA = [0, .9, .35, .7, .2, .55, .8, .1, .45, .6, 1];
  show.forEach((s, i) => {
    lekat[i * 4 + 2] = NADA[setlist.indexOf(s.setlist) % NADA.length] * .98 + (s.tgl.startsWith(tahun) ? 2 : 0);
    lekat[i * 4 + 3] = s.no === 1 || s.no % 100 === 0 ? 1 : 0;
  });
  if (lagi) {
    lekat[N * 4] = 1;
    lekat[N * 4 + 2] = 2;
    lekat[N * 4 + 3] = 2;
  }
  const lebar = y => {
    const a = Math.min(1, Math.max(0, y / .42));
    return (.72 + .28 * a * a * (3 - 2 * a)) * (y > .42 ? Math.sqrt(Math.max(0, 1 - Math.pow((y - .42) / .58, 2.3))) : 1);
  };
  const gS = kisi(8, 12, (a, b) => {
    const y = 1 - Math.pow(1 - b, 1.25);
    const u = a * 2 - 1;
    return [u * lebar(y), y, u];
  }, InstancedBufferGeometry);
  gS.instanceCount = n1;
  const acak = acakan(7);
  const ket = new InstancedBufferAttribute(lekat, 4);
  gS.setAttribute('aI', new InstancedBufferAttribute(new Float32Array(letak.slice(0, n1).flat()), 4));
  gS.setAttribute('aS', new InstancedBufferAttribute(Float32Array.from({ length: n1 * 4 }, acak), 4));
  gS.setAttribute('aK', ket);
  tambah(gS, bahan(sisikV, sisikF, { side: DoubleSide }), 1);

  // ---------- badan kaca, sirip, rumbai, mutiara
  const badan = tambah(kisi(56, 36, (a, b) => [a * 1.02, b * TAU, putaranDi(a * 1.02)]), bahan(badanV, badanF, { ...kaca, side: FrontSide }, { uKaca: { value: 1 }, uJumlah: { value: n1 - .5 } }), 2);
  const gF = kisi(120, 40, (a, v) => [...daunSirip(a * 2 - 1, v).slice(0, 2), 0]);
  {
    const uv = [];
    const t = [];
    for (let j = 0; j <= 40; j++) {
      for (let i = 0; i <= 120; i++) {
        const u = i / 60 - 1;
        const v = j / 40;
        const [x,, pj] = daunSirip(u, v);
        uv.push(u, v);
        t.push(u * (.27 + .16 * v), v * (1.15 + .5 * Math.abs(u)), Math.max(.3, (daunSirip(Math.min(1, u + .02), v)[0] - x) / .02), pj);
      }
    }
    gF.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    gF.setAttribute('aT', new BufferAttribute(new Float32Array(t), 4));
  }
  tambah(gF, bahan(siripV, kainF, { ...kaca, side: DoubleSide }), 3);
  tambah(kisi(150, 12, (a, b) => [a * 2 - 1, b, 0]), bahan(rumbaiV, kainF, { ...kaca, side: DoubleSide, forceSinglePass: false }, { uIsi: { value: 1 } }), 4);
  const bola = new SphereGeometry(1, 16, 12);
  const gM = new InstancedBufferGeometry();
  gM.setIndex(bola.index);
  gM.setAttribute('position', bola.attributes.position);
  gM.setAttribute('aA', new InstancedBufferAttribute(Float32Array.from({ length: NM }, (_, i) => i / NM * TAU), 1));
  gM.instanceCount = NM;
  tambah(gM, bahan(mutiaraV, mutiaraF), 1);

  // ---------- gelembung berisi foto Eli
  const kosong = new Texture();
  const buatUniform = () => ({ uG: { value: new Vector4(0, 0, 1.1, 1) }, uFk: { value: new Vector3(.5, .5, LEBAR) }, uFk2: { value: new Vector3(.5, .5, LEBAR) }, uFoto: { value: kosong }, uFoto2: { value: kosong }, uGanti: { value: new Vector3() }, uAda: { value: 0 }, uGoyang: { value: tenang ? 0 : 1 }, ...LATAR });
  const uGl = buatUniform();
  tambah(new PlaneGeometry(2, 2), bahan(gelembungV, gelembungF, { ...kaca, side: DoubleSide }, uGl), 6);
  // gelembung kecil yang menempel di kanannya, isinya foto berikutnya
  const uKc = buatUniform();
  const kecil = tambah(new PlaneGeometry(2, 2), bahan(gelembungV, gelembungF, { ...kaca, side: DoubleSide }, uKc), 7);
  kecil.visible = false;

  // ---------- kembang sepatu dan tiga mutiara di tepi gelembung
  const hias = new Group();
  {
    const b = new Mesh(kembangSepatu(), cat);
    b.applyMatrix4(taruh(0, 0, 0, 1.18, .5, .35, .92));
    hias.add(b);
    akar.add(hias);
  }

  // hitung: sisik yang sudah menempel; tendang: kibasan ekor; putar: ekornya diputar; goyang: gelembungnya disentuh
  // ditunjuk, sorot: gelembung kecilnya ditunjuk pengunjung; sepi: tanpa gelembung kecil
  const K = { jam: 0, fase: 0, tendang: 0, putar: 0, hitung: 0, redup: 0, goyang: 0, ditunjuk: false, sorot: 0, sepi: false };
  const foto = {};
  let kini = ''; // foto di gelembung besar
  let nanti = ''; // foto di gelembung kecil
  const KC = { x: 0, v: 0, nama: '' }; // besarnya gelembung kecil, 0 sampai 1, dan foto yang sedang ditunjukkannya
  const tempatKecil = new Vector4(); // letaknya kalau sudah tumbuh penuh
  const bingkai = (u, nama) => (foto[nama] ? u.copy(foto[nama].bingkai) : u);
  /** Gelembung kecilnya di tepi gelembung besar. px: piksel per satuan, supaya tidak pernah lebih kecil dari ujung jari. */
  const tempelKecil = ({ g: [gx, gy, R] }, dy, px, arah) => {
    const penuh = Math.max(.2 * R, 25 / px);
    const taruh = (T, jarak, r) => T.set(gx + Math.cos(rad(arah)) * jarak, gy + dy + Math.sin(rad(arah)) * jarak, 1.15, r);
    taruh(tempatKecil, R + penuh * .72, penuh);
    const f = foto[KC.nama];
    kecil.visible = !!f && KC.x > .01 && !K.sepi;
    if (kecil.visible) {
      taruh(uKc.uG.value, R + penuh * (.72 - .9 * (1 - Math.min(1, KC.x))), penuh * KC.x * (1 + .07 * K.sorot));
      uKc.uFoto.value = f.T;
      uKc.uFk.value.copy(f.dekat);
      uKc.uAda.value = 1;
      uKc.uGoyang.value = tenang ? 0 : 1 + 2 * K.goyang + 2 * K.sorot;
    }
  };
  const selesaiGanti = () => {
    uGl.uFoto.value = foto[kini]?.T ?? kosong;
    uGl.uAda.value = foto[kini] ? 1 : 0;
    bingkai(uGl.uFk.value, kini);
    uGl.uGanti.value.z = 0;
  };

  /** Pose: { g: gelembung [x, y, jari-jari], e: [z, panjang, tebal, arah di 5 ruas (derajat), maju mundur di 5 ruas, putaran], pakai: [arah pinggangnya dari tengah gelembung, jarak dalam jari-jari], bunga: [arah, besar] } */
  function susunTulang({ g, e, pakai }, dy) {
    const [z, pj,, arah, maju, putar] = e;
    const ds = SU / (NS - 1);
    const t = rad(pakai[0]);
    const P = [g[0] + g[2] * pakai[1] * Math.cos(t), g[1] + dy + g[2] * pakai[1] * Math.sin(t), z];
    const T = [0, 0, 0];
    const a1 = .085 + .16 * K.tendang;
    const a2 = .16 + .22 * K.tendang;
    for (let i = 0; i < NS; i++) {
      const s = i * ds;
      const u = Math.pow(s / SA, 1.35) * SA;
      const f = rad(kurva(arah, s / SA)) + a1 * u * Math.sin(4.1 * s - K.fase);
      const h = rad(kurva(maju, s / SA)) + a2 * u * Math.sin(4.3 * s - K.fase + .8);
      if (i) {
        for (let k = 0; k < 3; k++) {
          P[k] += T[k] * pj * ds;
        }
      }
      T[0] = Math.cos(h) * Math.cos(f);
      T[1] = Math.cos(h) * Math.sin(f);
      T[2] = Math.sin(h);
      const l = Math.sqrt(1 - T[2] * T[2]);
      const M = [-T[2] * T[0] / l, -T[2] * T[1] / l, (1 - T[2] * T[2]) / l];
      const k = [T[1] * M[2] - T[2] * M[1], T[2] * M[0] - T[0] * M[2], T[0] * M[1] - T[1] * M[0]];
      const w = putar + K.putar * (1 - Math.min(1, s / SA) * .5) + .16 * Math.sin(K.fase * .37 - s * 2);
      const c = Math.cos(w);
      const n = Math.sin(w);
      for (let j = 0; j < 3; j++) {
        data[i * 4 + j] = P[j];
        data[(NS + i) * 4 + j] = M[j] * c + k[j] * n;
        data[(2 * NS + i) * 4 + j] = k[j] * c - M[j] * n;
      }
    }
    tulang.needsUpdate = true;
  }

  /** Titik di kulit ekor pada sisik i: [letak, arah keluar, tebal]. */
  function titikKulit(i, y = .72) {
    const [s0, th, jr] = letak[i];
    const s = s0 + (y - .3) * 2.15 * jr;
    const x = Math.max(0, Math.min(1, s / SU)) * (NS - 1);
    const a = Math.min(NS - 2, Math.floor(x));
    const f = x - a;
    const v = (b, k) => camp(data[(b * NS + a) * 4 + k], data[(b * NS + a + 1) * 4 + k], f);
    const r = U.uW.value * jari(s);
    const c = Math.cos(th);
    const n = Math.sin(th);
    const h = r * .17;
    return [
      [0, 1, 2].map(k => v(0, k) + v(1, k) * c * (r * .82 + h) + v(2, k) * n * (r + h)),
      [0, 1, 2].map(k => v(1, k) * c + v(2, k) * n),
      r
    ];
  }

  return {
    akar,
    K,
    N,
    jumlah: n1,
    /** Cahaya dari laut di sekelilingnya. warna: [atas, tengah, dasar, matahari]; pirus: seberapa toska pantulannya; surya: arah mataharinya. */
    cahaya({ warna, pirus, surya }) {
      [U.uAtas, U.uTengah, U.uDasar, U.uSurya].forEach((u, i) => u.value.fromArray(cahayaDari(warna[i])));
      U.uPirus.value = pirus;
      U.uL.value.set(surya[0] * 1.1, 1.05, .42);
    },
    /** Foto Eli untuk gelembungnya, persegi. pas: diguntingnya pas selebar gelembung. muka: letak wajahnya, dari kiri atas, untuk gelembung kecil. */
    muat(nama, gambar, { pas = false, muka: [mx, my] = [.5, .5] } = {}) {
      const T = new Texture(gambar);
      T.anisotropy = 8;
      T.minFilter = LinearMipmapLinearFilter;
      T.needsUpdate = true;
      const z = pas ? LEBAR_PAS : LEBAR;
      foto[nama] = {
        T,
        bingkai: new Vector3(.5, .5, z),
        dekat: new Vector3(mx, 1 - my, Math.min(z * .52, z - Math.hypot(mx - .5, my - .5) / KACA))
      };
      return T;
    },
    buang(nama) {
      foto[nama]?.T.dispose();
      delete foto[nama];
    },
    /** Memasang foto tanpa ombak. */
    pasang(nama) {
      if (nama !== kini || !uGl.uAda.value) {
        kini = nama;
        selesaiGanti();
      }
    },
    /** Mengganti fotonya: yang baru datang bersama ombak dari titik (x, y), dalam jari-jari dari tengah gelembung. */
    ganti(nama, x = .95, y = .2) {
      if (nama === kini || !foto[nama]) {
        return;
      }
      selesaiGanti();
      kini = nama;
      if (tenang || !uGl.uAda.value) {
        selesaiGanti();
        return;
      }
      uGl.uFoto2.value = foto[nama].T;
      bingkai(uGl.uFk2.value, nama);
      uGl.uGanti.value.set(x, y, 1e-3);
      K.goyang = 1;
      nanti = '';
    },
    /** Foto berikutnya, untuk gelembung kecil. Kosong: gelembung kecilnya masuk ke gelembung besar. */
    berikut(nama = '') {
      nanti = nama;
    },
    /** Semua sisiknya langsung menempel, dan fotonya selesai berganti. */
    lengkap() {
      selesaiGanti();
      K.hitung = N;
      for (let i = 0; i < N; i++) {
        lekat[i * 4] = 1;
      }
      ket.needsUpdate = true;
    },
    /**
     * nyala(i): seberapa terang sisik ke-i menyala (0..1). redup: seberapa gelap yang tidak menyala.
     * jalan: sisiknya boleh mulai menempel. irama: ketukan musiknya; satu kibasan ekor dibuat pas satu bar.
     */
    langkah(dt, nyala, redup, jalan = true, irama = null) {
      if (!tenang) {
        K.jam += dt;
        if (irama) {
          const tuju = irama.ketuk / irama.bar * Math.PI * 2;
          K.fase += dt * (irama.laju / irama.bar * Math.PI * 2 + 1.6 * Math.sin(tuju - K.fase) + 3 * K.tendang);
        } else {
          K.fase += dt * (1.25 + 4.2 * Math.min(1, .25 + K.tendang));
        }
      }
      K.tendang *= Math.exp(-dt * 1.6);
      K.goyang *= Math.exp(-dt * 2.4);
      const ombak = uGl.uGanti.value;
      if (ombak.z && (ombak.z += dt / 1.05) >= 1) {
        selesaiGanti();
      }
      // gelembung kecilnya masuk dulu sebelum menunjukkan foto lain, lalu tumbuh lagi dengan sedikit lenting
      const tuju = nanti && KC.nama === nanti && K.hitung > N * .98 ? 1 : 0;
      if (tenang) {
        KC.nama = nanti;
        KC.x = nanti ? 1 : 0;
      } else {
        for (let i = 0; i < 4; i++) {
          KC.v += ((tuju - KC.x) * (tuju ? 90 : 260) - KC.v * (tuju ? 10 : 30)) * dt / 4;
          KC.x += KC.v * dt / 4;
        }
        if (!tuju && KC.x < .02) {
          KC.x = KC.v = 0;
          KC.nama = nanti;
        }
      }
      K.sorot += ((K.ditunjuk ? 1 : 0) - K.sorot) * (tenang ? 1 : 1 - Math.exp(-dt * 14));
      const d = N - K.hitung;
      if (d > 0 && jalan) {
        K.hitung = Math.min(N, K.hitung + Math.max(60, d * 2.6) * dt);
      }
      let ubah = false;
      const cepat = 1 - Math.exp(-dt * 14);
      for (let i = 0; i < n1; i++) {
        const k = i * 4;
        const x = lekat[k];
        const y = lekat[k + 1];
        if (i < N && i < K.hitung && x < 1) {
          lekat[k] = tenang ? 1 : Math.min(1, x + dt / 1.05);
        }
        const s = nyala(i);
        lekat[k + 1] += (s - y) * (tenang || s > y ? 1 : cepat);
        if (lekat[k + 1] < .003) {
          lekat[k + 1] = 0;
        }
        ubah ||= x !== lekat[k] || Math.abs(y - lekat[k + 1]) > 1e-4;
      }
      if (ubah) {
        ket.needsUpdate = true;
      }
      K.redup += (redup - K.redup) * (tenang ? 1 : 1 - Math.exp(-dt * 9));
      return ubah;
    },
    /** px: piksel per satuan. arahKecil: derajat gelembung kecilnya, kalau tidak menurut posenya. */
    terapkan(pose, kamera, px = 40, arahKecil = pose.kecil) {
      const penuh = K.hitung / N;
      const dy = tenang ? 0 : .07 * Math.sin(K.jam * .8);
      K.pose = pose;
      U.uT.value = K.jam;
      U.uFase.value = K.fase;
      U.uW.value = pose.e[2];
      U.uPj.value = pose.e[1];
      U.uRedup.value = K.redup;
      U.uBuka.value = .62 + .38 * halus(penuh * 1.1 - .1);
      U.uBesar.value = pose.e[2] * (.86 + .22 * halus(penuh)) * (pose.sirip ?? 1);
      U.uIsi.value = Math.pow(penuh, 2.2);
      badan.visible = penuh < 1 || lekat[(N - 1) * 4] < 1;
      susunTulang(pose, dy);
      uGl.uG.value.set(pose.g[0], pose.g[1] + dy, 1.1, pose.g[2]);
      uGl.uGoyang.value = tenang ? 0 : 1 + K.goyang * 4;
      tempelKecil(pose, dy, px, arahKecil);
      const [arah, besar] = pose.bunga;
      hias.position.set(pose.g[0] + Math.cos(rad(arah)) * pose.g[2] * .93, pose.g[1] + dy + Math.sin(rad(arah)) * pose.g[2] * .93, 1.25);
      hias.scale.setScalar(besar);
      hias.rotation.z = .05 * Math.sin(K.jam * .9) + K.goyang * .3 * Math.sin(K.jam * 14);
      akar.updateMatrixWorld();
      akar.worldToLocal(U.uKam.value.copy(kamera.position));
    },
    /** Letak sisik ke-i di dunia; mengembalikan false kalau membelakangi kamera. */
    titik(i, v) {
      const [P, M] = titikKulit(i);
      const k = U.uKam.value;
      const h = (k.x - P[0]) * M[0] + (k.y - P[1]) * M[1] + (k.z - P[2]) * M[2];
      akar.localToWorld(v.fromArray(P));
      return h > Math.hypot(k.x - P[0], k.y - P[1], k.z - P[2]) * Math.hypot(...M) * .16;
    },
    /** Ekornya diputar sampai sisik ke-i menghadap ke depan. */
    hadapkan(i, { e }) {
      const [s, th] = letak[i];
      const a = -th - e[5];
      K.putar = Math.atan2(Math.sin(a), Math.cos(a)) / (1 - Math.min(1, s / SA) * .5);
    },
    /** Di sepanjang ekor, sisik ke-i ada di mana: 0 pinggang, 1 pangkal sirip. */
    sepanjang: i => letak[i][0],
    gelembung: uGl.uG.value,
    /** Tempat gelembung kecilnya. */
    kecil: tempatKecil,
    bereskan() {
      for (const { T } of Object.values(foto)) {
        T.dispose();
      }
      tulang.dispose();
    }
  };
}

// A lightweight track jacket tied by the sleeves, made in the same
// millimetre frame as the other waist pieces. Rebuild via bake-signature-gear.
import { waistBlock } from "../src/signature-gear-fit.js";
import { V, tau, shift, clamp } from "./signature-shapes.mjs";
const { sin, cos, PI, abs, exp } = Math;

// The jacket, contrasting racing panels and piped edges use three separate
// dye ramps. Hand-placed construction lines follow the cut of each panel.
export function jacketPrint(tile) {
  const shape = (d,c) => '<path d="'+d+'" fill="@'+c+'"/>';
  const line = (d,c,w,dash="none") => '<path d="'+d+'" fill="none" stroke="@'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>';
  const pair = code => code+'<g transform="translate(1000 0) scale(-1 1)">'+code+'</g>';
  const repeat = (n, f) => Array.from({length:n}, (_,i)=>f(i)).join("");
  const edge = (x,y,w,h,c) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="@'+c+'"/>';
  tile("shell", 12, 56, 1000, 588, 4,
    pair(shape("M0 0 H500 V145 Q306 103 212 162 L0 297Z",3)+
      shape("M0 0 H125 L212 148 L88 429 L0 530Z",12)+
      shape("M0 474 L95 337 L229 137 L255 150 L121 361 L0 511Z",20)+
      shape("M0 501 L89 392 L121 370 L0 531Z",12)+
      line("M0 535L125 373 L261 146",1,3)+line("M3 541L129 377 L265 150",5,1.6,"6 4")+
      shape("M64 581L299 87L330 25 L340 43L283 173Z",3)+
      line("M70 564Q197 355 305 150",2,3)+line("M77 562Q200 358 308 155",5,1.6,"6 4")+
      line("M221 123 Q335 79 500 151",1,5)+line("M226 133 Q338 92 500 161",5,2,"8 4")+
      shape("M375 97L500 147V206Z",12)+
      shape("M226 114Q328 100 500 175V196Q370 130 226 114Z",20)+
      shape("M7 240L111 177L115 202L0 285Z",2)+
      line("M33 236L133 164",1,16)+line("M33 234L133 162",5,6)+
      edge(1,0,22,588,1)+edge(15,0,11,588,6)+line("M11 0V588",21,5,"5 3")+
      line("M32 0V580",1,2,"6 4"))+
    // A small compass badge with split wings on the back yoke.
    pair(shape("M371 253L461 265L488 294L420 281Z",20)+shape("M407 292L472 304L486 333L439 312Z",12)+
      shape("M451 320L482 339L489 363Z",13))+
    shape("M500 238L513 291L502 377L486 295Z",20)+shape("M500 248L501 352L491 291Z",22)+
    edge(0,537,1000,51,3)+edge(0,537,1000,5,1)+edge(0,542,1000,3,5)+
    repeat(166,i=>edge(i*6,545,2,43,2))+edge(0,555,1000,6,12)+edge(0,566,1000,3,20)+
    line("M0 580H1000",5,2,"4 4"));
  const trim = (x,h) => edge(x,0,9,h,20)+edge(x+13,0,21,h,12)+line("M"+(x+39)+" 0v"+h,2,2,"4 3");
  tile("sleeve", 12, 662, 452, 340, 4,
    shape("M20 0L224 0L83 140L52 272Z",3)+shape("M452 34L374 161L404 273L452 309Z",3)+
    trim(123,340)+line("M15 0V340M439 0V340",2,3)+
    line("M22 0V340M431 0V340",5,2,"5 3")+
    shape("M214 257L246 235L288 249L280 284L247 304L214 284Z",2)+
    shape("M228 262L270 251L257 268L270 266L244 292L248 275Z",20));
  tile("cuff", 480, 662, 522, 138, 3,
    repeat(74,i=>edge(i*7,0,3,138,2))+edge(0,3,522,8,1)+edge(0,13,522,4,5)+
    edge(0,60,522,26,12)+edge(0,94,522,10,20)+line("M0 125H522",5,3,"6 4"));
  tile("tie",480,818,522,185,4,edge(0,23,522,29,12)+edge(0,59,522,9,20)+
    line("M0 80H522M0 163H522",2,2,"6 4")+
    shape("M0 179Q184 89 351 115L0 190Z",3));
}

export function jacket(g) {
  const wrap = (x,y,d) => {
    const [w,depth,z] = waistBlock(g.male,y);
    return V((w+d)*sin(x/140), y, z+(depth+d)*cos(x/140));
  };
  // Leave the front open. The cloth sweeps out from the tied sleeves and
  // folds into a curved ribbed hem. No dark baked-in wrinkle maps.
  function shell(u,v,d) {
    const s=2*u-1, t=1-v;
    const spread=363-77*t+17*sin(PI*t);
    const x=PI*140+s*spread + sin(3*PI*s+0.5)*9*t;
    const y=925-t*(310-102*s*s)+9*sin(2*PI*s-0.8)*t+7*cos(PI*s)-9*s*s;
    const folds=sin(5*PI*s+t)*7+cos(8*PI*s-t*2)*3.5+sin(3*PI*s-2*t)*4;
    const drape=6+24*t+7*sin(PI*t)+folds*(0.32+0.68*t);
    return wrap(x,y,d+drape);
  }
  g.tape(shell,60,21,4,"shell",2,3);
  // A rolled collar and a raised seam separate the doubled-over back
  // from the long sleeve that runs over it.
  g.tape((u,v,d)=>shell(.12+.76*u,.865+.136*v,4+d+6*sin(PI*v)),44,5,3,3,2,2);
  g.cord(Array.from({length:47},(_,i)=>shell(.12+.76*i/46,.868,8)),1.8,12);

  for (const side of [-1,1]) {
    const over=side===1;
    // A softly gathered sleeve around each hip. The two ends overlap
    // through the knot. Separate contours give the fabric a turned edge.
    g.tape((u,v,d)=>{
      const t=over?u:1-u;
      const x=side*(221*t-7)-7;
      const fall=sin(t*PI);
      const centre=894+side*6*(1-t)-fall*4+6*t;
      const width=35+40*fall+8*t+23*sin(PI*t*.86);
      const y=centre+width*(v-.5)+4*sin(PI*v)*fall;
      const rise=(over?18:8)*(1-t)**3 - 24*t**12;
      return wrap(x,y,13+rise+12*sin(PI*v)+3*sin(v*PI*3+t*3)+d);
    },25,10,5,"tie",2,2);
    // Each cuff has an actual return with an inset dark lining. The cuff
    // and the sleeve share a tangent so the trim follows the bent fabric.
    const tail=(u,t,inset=0)=>{
      const a=(u-.5)*tau;
      const spread=1-(1-t)**2;
      const mid=-7+side*(9+(over?41:32)*spread+6*sin(t*PI))+9*t;
      const y=888-t*(over?213:178)+6*cos(a+.5)*t;
      const rib=clamp((t-.72)/.09);
      const width=21+6*sin(t*PI)-rib*4;
      const x=mid+(width-inset)*sin(a);
      const bend=(7*sin(PI*t)+3*sin(2*PI*t))*sin(a+1.3);
      const d=26+24*spread+(over?6:0)+bend+(14+4*sin(PI*t)-rib*3-inset)*cos(a);
      return wrap(x,y,d);
    };
    g.patch(18,18,(u,v)=>tail(u,.80*(1-v)),"sleeve");
    g.patch(18,5,(u,v)=>tail(u,1-.213*v,-1.2),"cuff");
    g.patch(18,2,(u,v)=>tail(u,1-.17*v,3),1,false,false,true);
    g.patch(18,1,(u,v)=>tail(u,1,3-4.2*v),2);
    g.patch(18,1,(u,v)=>tail(u,.787,-1.2+2*v),2);
    g.patch(18,1,(u,v)=>tail(u,.83,3+7*v),1);
    const tab=(x,y,z)=>wrap(129*side+x,917+y,28+z);
    g.pad(tab,0,0,0,15,25,3.6,3,2);
    g.stud(tab,0,5,4,2.6,20);
  }
  // Tucked, asymmetric knot with a narrow fold wrapping over the top.
  for(const over of [false,true]){
    const pose=shift(wrap,-7,893,over?49:36,over?-.68:.79);
    g.tape((u,v,d)=>{
      const x=(u-.5)*86,y=(v-.5)*55;
      const edge=(2*u-1)**2;
      return pose(x,y*(1-.44*edge),d+13*sin(v*PI)-35*edge+2*cos(v*PI*3+u));
    },12,8,6,over?"tie":3,2,2);
  }
}

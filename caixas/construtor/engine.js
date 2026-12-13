(function(root){
'use strict';
const LIB={
 body:[{id:'cart-left',name:'Cartucho · 4 painéis',desc:'Estrutura X / Z / X / Z sem aba de colagem',kind:'body'}],
 top:[{id:'tuck-set',name:'Tampa com encaixe',desc:'Tampa, aba de segurança e abas de pó espelhadas',group:true,kind:'top'},{id:'tuck',name:'Tampa individual',desc:'Aba de segurança com trava configurável',kind:'top'},{id:'dust',name:'Aba de pó',desc:'Chanfrada, com espelhamento',kind:'top'},{id:'flat',name:'Aba reta',desc:'Fechamento ou reforço',kind:'top'},{id:'lock',name:'Lingueta de trava',desc:'Cabeça com ombros',kind:'top'}],
 bottom:[{id:'crash',name:'Fundo automático',desc:'2 pares com recortes e vincos diagonais',group:true,kind:'bottom'},{id:'semi-am',name:'Fundo semiautomático',desc:'Fundo americano Grampel: ganchos, aba com recorte e lingueta em V',group:true,kind:'bottom',family:'Fundos de encaixe manual'},{id:'123',name:'Fundo de encaixe 1–2–3',desc:'Lingueta, receptor e duas laterais',group:true,kind:'bottom'},{id:'base-tuck-set',name:'Fundo com encaixe',desc:'Conjunto de tampa inferior e abas de pó',group:true,kind:'bottom'},{id:'base-tuck',name:'Fundo com lingueta',desc:'Tampa individual de encaixe',kind:'bottom'},{id:'base-dust',name:'Aba lateral inferior',desc:'Aba de pó espelhável',kind:'bottom'},{id:'base-flat',name:'Aba inferior reta',desc:'Retangular',kind:'bottom'}],
 seam:[{id:'glue-chamfer',name:'Colagem chanfrada',desc:'Chanfros nas extremidades',kind:'seam'},{id:'glue-straight',name:'Colagem reta',desc:'Aba de colagem retangular',kind:'seam'},{id:'glue-round',name:'Colagem arredondada',desc:'Extremidades com raio',kind:'seam'}]
};
// Famílias funcionais; desenhos próprios e parametrizados, não arquivos de fornecedores.
const add=(kind,id,name,desc,family,defaults={},group=false)=>LIB[kind].push({id,name,desc,kind,family,defaults,group});
const dusts=[['step','Escalonada','Dois chanfros e degrau na ponta'],['slant','Inclinação simples','Um lado reto e outro inclinado'],['double','Chanfrada dupla','Dois cantos superiores chanfrados'],['rect','Retangular','Bordas paralelas com alívio na base'],['round','Arredondada','Canto livre arredondado'],['trapezoid','Trapezoidal','Convergência dos dois lados'],['curve','Curva lateral','Transição suave de um lado'],['hook','Com entalhe','Recorte lateral para encaixe'],['short','Curta chanfrada','Menor profundidade de fechamento']];
const tops=[['step','Tampa · orelha escalonada','Tampa com recorte e dois degraus espelhados',{dustStyle:'step',shape:'redondo'}],['slant','Tampa · orelha inclinada','Fechamento com duas abas inclinadas',{dustStyle:'slant',shape:'redondo'}],['trapezoid','Tampa · orelha trapezoidal','Abas com dois lados convergentes',{dustStyle:'trapezoid',shape:'chanfro'}],['round','Tampa · orelha curva','Abas com canto livre arredondado',{dustStyle:'round',shape:'redondo'}],['slit','Tampa · entalhe lateral','Recorte lateral e lingueta vinculada',{dustStyle:'hook',shape:'redondo',lock:'friccao'}],['lock','Tampa · gancho em L','Cortes em L e orelhas escalonadas',{dustStyle:'step',shape:'chanfro',lock:'gancho'}],['simple','Tampa · sem trava','Lingueta de inserção e orelhas retas',{dustStyle:'rect',shape:'reta',lock:'nenhuma',ear:null}],['overlap','Tampa com aba de cobertura','Painel oposto cobre parte da abertura',{dustStyle:'step',shape:'redondo',cover:true}]];
const flaps=[['straight','Aba retangular','Fechamento ou reforço'],['chamfer','Aba com cantos chanfrados','Dois chanfros superiores'],['rounded','Aba com cantos curvos','Cantos superiores arredondados'],['taper','Aba trapezoidal','Laterais inclinadas'],['finger','Aba com recorte de dedo','Entalhe semicircular central']];
for(const side of ['top','bottom']){
 const prefix=side==='bottom'?'base-':'',title=side==='bottom'?'Fundo':'Tampa';
 for(const [style,name,desc,defaults] of tops)add(side,prefix+'tuck-set-'+style,side==='bottom'?name.replace('Tampa','Fundo'):name,desc,'Fechamentos com encaixe',defaults,true);
 for(const [suffix,name,shape,lock] of [['round','Lingueta arredondada','redondo','friccao'],['bevel','Lingueta chanfrada','chanfro','friccao'],['straight','Lingueta reta','reta','nenhuma'],['hook','Lingueta com gancho','chanfro','gancho']])add(side,prefix+'tuck-'+suffix,name,'Tampa individual, sem orelhas','Tampas individuais',{shape,lock});
 for(const [style,name,desc] of dusts)add(side,prefix+'dust-'+style,'Orelha '+name.toLowerCase(),desc,'Abas laterais / orelhas',{dustStyle:style,ear:style==='hook'||style==='step'?7:null});
 for(const [style,name,desc] of flaps)add(side,prefix+'flat-'+style,name,desc,'Abas simples',{flatStyle:style});
 for(const [style,name,desc] of [['half','Quatro abas · meia cobertura','Abas opostas encontram-se no meio'],['full','Quatro abas · sobreposição','Abas principais com profundidade integral'],['short','Quatro abas · reduzidas','Fechamento com abas mais curtas']])add(side,prefix+'four-'+style,name,desc,'Fechamentos de quatro abas',{fourStyle:style},true);
}
add('bottom','crash-compact','Automático compacto','Abas principais de menor profundidade','Fundos automáticos',{crashVariant:'compact'},true);
add('bottom','crash-deep','Automático profundo','Aumento de cobertura e profundidade','Fundos automáticos',{crashVariant:'deep'},true);
add('bottom','crash-cover','Automático com cobertura','Protótipo: painel maior de cobertura','Fundos automáticos',{crashVariant:'cover'},true);
add('bottom','123-wide','1–2–3 · lingueta larga','Trava manual com receptor mais largo','Fundos de encaixe manual',{lockWidth:.48},true);
add('bottom','123-round','1–2–3 · lingueta arredondada','Trava manual de cantos curvos','Fundos de encaixe manual',{lockWidth:.34,lockRound:true},true);
for(const [id,name,desc,defaults] of [['glue-top','Colagem · chanfro superior','Inferior reto',{angleTop:60,angleBottom:90}],['glue-bottom','Colagem · chanfro inferior','Superior reto',{angleTop:90,angleBottom:45}],['glue-double','Colagem · chanfro duplo','Ângulos iguais nas extremidades',{angleTop:45,angleBottom:45}],['glue-relief','Colagem · alívio central','Rebaixo longitudinal no bordo livre',{glueStyle:'relief'}]])add('seam',id,name,desc,'Abas de colagem',defaults);
const templates=[
 ['template-ste','Cartucho · tampas alinhadas','Tampas no mesmo painel','tuck-set-step','base-tuck-set-step',0],
 ['template-rte','Cartucho · tampas invertidas','Tampas em painéis opostos','tuck-set-step','base-tuck-set-step',2],
 ['template-auto','Cartucho · fundo automático','Tampa escalonada com fundo automático','tuck-set-step','crash',0],
 ['template-semi','Cartucho · fundo semiautomático','Tampa de encaixe e fundo americano Grampel','tuck-set-step','semi-am',0],
 ['template-123','Cartucho · fundo 1–2–3','Tampa de encaixe e trava manual','tuck-set-step','123',0],
 ['template-four','Caixa · quatro abas','Fechamento de abas de meia cobertura','four-half','base-four-half',0],
 ['template-overlap','Caixa · sobreposição','Fechamento com abas de cobertura integral','four-full','base-four-full',0]
];
for(const [id,name,desc,top,bottom,panel] of templates)LIB.body.push({id,name,desc,kind:'body',family:'Modelos completos',template:{top,bottom,panel}});
for(const d of Object.values(LIB).flat()){
 d.family=d.family||(d.kind==='body'?'Estruturas sem fechamento':d.kind==='seam'?'Abas de colagem':d.id.startsWith('crash')?'Fundos automáticos':(d.id==='123'||d.id==='semi-am')?'Fundos de encaixe manual':d.id.includes('tuck-set')?'Fechamentos com encaixe':d.id.includes('tuck')?'Tampas individuais':d.id.includes('dust')?'Abas laterais / orelhas':'Abas simples');
}
const all=Object.values(LIB).flat(), def=(id)=>all.find(x=>x.id===id);
const isCrash=id=>id.startsWith('crash'),isManual=id=>id==='123'||id.startsWith('123-'),isTuckSet=id=>id.includes('tuck-set');

const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)), num=(v,d)=>Number.isFinite(Number(v))&&v!==''&&v!==null?Number(v):d;
const clone=o=>JSON.parse(JSON.stringify(o));
function blank(){return {version:4,name:'Cartucho sem título',body:null,parts:[]}}
function sample(){return {...blank(),body:{type:'cart-left',x:200,z:100,y:120,material:.4,gap:.9,bottomGap:.4,discount:0}}}
function normalized(s){
 const b=s?.body;if(!b||!['cart-left','cart-right'].includes(b.type))throw Error('Estrutura inválida.');
 const body={type:b.type,x:clamp(num(b.x,200),15,1200),z:clamp(num(b.z,100),15,1200),y:clamp(num(b.y,120),15,1200),material:clamp(num(b.material,.4),0,5),gap:clamp(num(b.gap,.9),0,8),bottomGap:clamp(num(b.bottomGap,b.material??.4),0,8),discount:clamp(num(b.discount,0),0,Math.min(10,b.z/4||10))};
 const parts=Array.isArray(s.parts)?s.parts.filter(p=>def(p.id)&&def(p.id).kind===p.side&&['top','bottom','seam'].includes(p.side)&&Number.isInteger(p.panel)&&p.panel>=0&&p.panel<4).slice(0,9).map(p=>({uid:String(p.uid||Math.random()),id:p.id,side:p.side,panel:p.side==='seam'?(p.panel===3?3:0):p.panel,align:['start','center','end'].includes(p.align)?p.align:'center',width:p.width==null?null:clamp(num(p.width,15),2,1200),depth:p.depth==null?null:clamp(num(p.depth,20),2,1200),tab:clamp(num(p.tab,12),3,100),shape:['chanfro','redondo','reta'].includes(p.shape)?p.shape:'chanfro',lock:['nenhuma','friccao','gancho'].includes(p.lock)?p.lock:'friccao',mirror:!!p.mirror,angleTop:p.angleTop==null?null:clamp(num(p.angleTop,75),15,90),angleBottom:p.angleBottom==null?null:clamp(num(p.angleBottom,45),15,90),dustDepth:p.dustDepth==null?null:clamp(num(p.dustDepth,20),2,1200),ear:p.ear==null?null:clamp(num(p.ear,7),0,100),lockGap:clamp(num(p.lockGap,2),0,10),lidGap:p.lidGap==null?null:clamp(num(p.lidGap,1.5),-5,20),wingDepth:p.wingDepth==null?null:clamp(num(p.wingDepth,20),2,1200),notch:p.notch==null?null:clamp(num(p.notch,2),.3,30),dustStyle:dusts.some(t=>t[0]===p.dustStyle)?p.dustStyle:(def(p.id).defaults?.dustStyle||null),flatStyle:flaps.some(t=>t[0]===p.flatStyle)?p.flatStyle:(def(p.id).defaults?.flatStyle||null),fourStyle:['half','full','short'].includes(p.fourStyle)?p.fourStyle:(def(p.id).defaults?.fourStyle||null),crashVariant:['compact','deep','cover'].includes(p.crashVariant)?p.crashVariant:(def(p.id).defaults?.crashVariant||null),cover:!!(p.cover??def(p.id).defaults?.cover),lockWidth:clamp(num(p.lockWidth,def(p.id).defaults?.lockWidth??.32),.2,.6),lockRound:!!(p.lockRound??def(p.id).defaults?.lockRound),glueStyle:p.glueStyle==='relief'||def(p.id).defaults?.glueStyle==='relief'?'relief':null,bevel:p.bevel==null?null:clamp(num(p.bevel,10),0,1200),radius:p.radius==null?null:clamp(num(p.radius,4),0,300),stepHeight:p.stepHeight==null?null:clamp(num(p.stepHeight,5),0,1200)})):[];
 // Migrar a colagem que era implícita na versão 1, sem perder desenhos do usuário.
 if((s.version===1||s.version==null)&&b.glue>0&&!parts.some(p=>p.side==='seam'))parts.push({uid:'legacy-glue',id:'glue-chamfer',side:'seam',panel:b.type==='cart-right'?3:0,align:'center',width:clamp(num(b.glue,15),2,60),depth:null,tab:12,shape:'chanfro',lock:'friccao',mirror:false});
 return {version:4,name:String(s.name||'Cartucho sem título').slice(0,120),body,parts};
}
function panels(b){let start=0;return [b.x,b.z,b.x,b.z-(b.discount||0)].map((w,i)=>{let p={i,w,x:start,other:i%2?b.x:b.z,name:['Frente','Lateral A','Verso','Lateral B'][i]};start+=w;return p})}
const slots=p=>def(p.id).group?[0,1,2,3]:[p.panel];
function addPart(state,p){const s=clone(state);let hit=slots(p);s.parts=s.parts.filter(q=>q.side!==p.side||(p.side!=='seam'&&!slots(q).some(i=>hit.includes(i))));s.parts.push(p);return normalized(s)}
function expandir(poly){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const p=poly[i],r=p[2];
  if(!r||i===0||i===poly.length-1){out.push([p[0],p[1]]);continue;}
  const a=poly[i-1],b=poly[i+1];
  let ux=a[0]-p[0],uy=a[1]-p[1],vx=b[0]-p[0],vy=b[1]-p[1];
  const lu=Math.hypot(ux,uy),lv=Math.hypot(vx,vy);
  if(lu<1e-6||lv<1e-6){out.push([p[0],p[1]]);continue;}
  ux/=lu;uy/=lu;vx/=lv;vy/=lv;
  const th=Math.acos(clamp(ux*vx+uy*vy,-1,1));
  if(th<1e-3||Math.abs(th-Math.PI)<1e-3){out.push([p[0],p[1]]);continue;}
  let d=r/Math.tan(th/2);const dm=Math.min(lu,lv)*0.98;let rr=r;
  if(d>dm){d=dm;rr=d*Math.tan(th/2);}
  const t1=[p[0]+ux*d,p[1]+uy*d],t2=[p[0]+vx*d,p[1]+vy*d];
  let bx=ux+vx,by=uy+vy;const lb=Math.hypot(bx,by);bx/=lb;by/=lb;
  const h=rr/Math.sin(th/2),c=[p[0]+bx*h,p[1]+by*h];
  let a0=Math.atan2(t1[1]-c[1],t1[0]-c[0]),a1=Math.atan2(t2[1]-c[1],t2[0]-c[0]);
  let da=a1-a0;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
  const n=Math.max(4,Math.ceil(Math.abs(da)/(Math.PI/24)));
  for(let k=0;k<=n;k++){const an=a0+da*k/n;out.push([c[0]+rr*Math.cos(an),c[1]+rr*Math.sin(an)]);}
 }
 return out;
}

function mirrorProfile(pr,w){const m=p=>p.map(q=>[w-q[0],q[1]]).reverse();return {pts:m(pr.pts),creases:pr.creases.map(m),cuts:(pr.cuts||[]).map(m)}}
// Componentes da tampa baseados na geometria do gerador MANHUB anterior.
function profile(kind,w,h,tab,gap,options={}){
 const inset=Math.min(gap,w*.10), c=Math.min(w*.14,h*.23,8), w2=w-inset, a=inset;
 let pts,creases=[],cuts=[];
 if(kind==='tuck'){
  const f=options.shape||'chanfro', lock=options.lock||'friccao',gancho=lock==='gancho',l=gancho?0:Math.min(options.material??gap,w*.1),r=w-l,t=tab;
  const chamfer=Math.min(t,(r-l)*.45),radius=Math.min(t*.9,(r-l)*.45);
  let aba;
  if(f==='redondo')aba=expandir([[l,h],[l,h+t,radius],[r,h+t,radius],[r,h]]);
  else if(f==='reta')aba=[[l,h],[l+Math.min(1,chamfer),h+t],[r-Math.min(1,chamfer),h+t],[r,h]];
  else aba=[[l,h],[l+chamfer,h+t],[r-chamfer,h+t],[r,h]];
  pts=[[0,0],[0,h],...aba,[w,h],[w,0]];
  if(gancho){const sl=Math.min(clamp(w*.09,3,8),w*.22,h*.6),gp=sl*.2;
   cuts.push(expandir([[0,h],[sl,h,sl*.2],[sl,h-sl]]),expandir([[w,h],[w-sl,h,sl*.2],[w-sl,h-sl]]));
   creases.push([[sl+gp,h],[w-sl-gp,h]]);
  }else{const lk=lock==='friccao'?Math.min(options.ear==null?3:options.ear+(options.lockGap??2),(r-l)*.45):0;if(lk)cuts.push([[l,h],[l+lk,h]],[[r-lk,h],[r,h]]);creases.push([[l+lk,h],[r-lk,h]])}
 }else if(kind==='dust'){
  // Lado da tampa à esquerda: dois chanfros não simétricos. O oposto é refletido.
  const f=Math.min(gap+.5,w*.12,h*.32),k=Math.min((options.nominalZ??w)/3,h*.62,(w-2*f)*.78);
  const dy=Math.max(h-k,0);
  const style=options.dustStyle;
  if(style){
   const c=clamp(options.bevel??Math.min(w*.23,h*.55),0,w*.43),yy=clamp(options.stepHeight??options.ear??h*.23,0,h*.72),rr=clamp(options.radius??Math.min(w*.14,h*.24),0,Math.min(w,h)*.44),l=Math.min(gap*.6,w*.06),right=w-l;
   switch(style){
   case 'step':pts=[[0,0],[l,yy*.12],[l,h],[right-c,h],[right-c*.61,h*.50+yy*.06],[w,yy],[w,0]];break;
   case 'slant':pts=[[0,0],[l,h],[right-c,h],[w,0]];break;
   case 'double':pts=[[0,0],[l,h-c*.65],[l+c*.65,h],[right-c,h],[right,h-c],[w,0]];break;
   case 'rect':pts=[[0,0],[l,h],[right,h],[w,0]];break;
   case 'round':pts=expandir([[0,0],[l,h],[right-c*.3,h,rr],[right,yy,rr*.5],[w,0]]);break;
   case 'trapezoid':pts=[[0,0],[c*.8,h],[w-c,h],[w,0]];break;
   case 'curve':pts=expandir([[0,0],[l,h,rr*.4],[right-c*.4,h,rr],[right-c*.1,h*.36,rr],[w,0]]);break;
   case 'hook':{const n=Math.min(c*.65,w*.18),q=Math.max(yy,h*.22);pts=[[0,0],[l,h],[right-c,h],[right,h*.58],[right-n,h*.58],[right-n,q],[right,q],[w,0]];break;}
   case 'short':pts=[[0,0],[l,h],[right-c,h],[w,h*.25],[w,0]];break;
   }
  }else if(options.ear==null)pts=[[0,0],[f,f],[f,h],[w-f-k,h],[w-f,dy],[w,dy],[w,0]];
  else{
   const e=Math.min(options.ear,h*.65),step=Math.min(Math.max(.5,gap),w*.09),taper=Math.min(w*.27,h*.3);
   pts=[[0,0],[step,e],[step,h],[w-step-taper,h],[w-step,e],[w,e],[w,0]];
  }
 }else if(kind==='lock'){
  let neck=w*.18;pts=[[0,0],[neck,h*.40],[neck*.45,h*.55],[neck*.45,h*.85],[neck*.65,h],[w-neck*.65,h],[w-neck*.45,h*.85],[w-neck*.45,h*.55],[w-neck,h*.40],[w,0]];
 }else if(kind==='am-hook'){
  // gancho: diagonal saindo do canto, recorte arredondado e aba reta; profundidade = metade da medida que ela cobre
  const O=options.nominalZ??h*2,hd=h,s=Math.min(w,O)/100,f=Math.min(1.5,w*.04),dx=w/2,dy=hd*.66,cx=dx-6.76*s,r=Math.min(8.5*s,(hd-dy)/2),cy=(dy+hd)/2;
  const arc=[];for(let k=1;k<14;k++){const a=-Math.PI/2-Math.PI*k/14;arc.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}
  pts=[[0,0],[dx,dy],[cx,dy],...arc,[cx,hd],[dx,hd],[w-f,hd],[w-f,f],[w,0]];
 }else if(kind==='am-notch'){
  // aba reta com recorte central de cantos arredondados (70% da medida que cobre)
  const O=options.nominalZ??h/.7,d=h,s=Math.min(w,O)/100,f=Math.min(1.5,w*.04),n0=.32*w,n1=.68*w,nt=Math.min(d-2,O*.5),r=Math.max(.5,Math.min(10*s,(n1-n0)/3,(d-nt)/1.2));
  const q=(cx,cy,a0,a1)=>{const L=[];for(let k=1;k<12;k++){const a=a0+(a1-a0)*k/12;L.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}return L};
  pts=[[0,0],[f,f],[f,d],[n0-r,d],...q(n0-r,d-r,Math.PI/2,0),[n0,d-r],[n0,nt],[n1,nt],[n1,d-r],...q(n1+r,d-r,Math.PI,Math.PI/2),[n1+r,d],[w-f,d],[w-f,f],[w,0]];
 }else if(kind==='am-v'){
  // aba em V com lingueta de cantos arredondados (50% + 15% da medida que cobre)
  const O=options.nominalZ??h/.65,d=O*.5,lt=h,s=Math.min(w,O)/100,l0=.325*w,l1=.675*w,r=Math.max(.5,Math.min(5.85*s,(l1-l0)/3,(lt-d)/1.5));
  const q=(cx,cy,a0,a1)=>{const L=[];for(let k=1;k<12;k++){const a=a0+(a1-a0)*k/12;L.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}return L};
  pts=[[0,0],[l0,d],[l0,lt-r],...q(l0+r,lt-r,Math.PI,Math.PI/2),[l0+r,lt],[l1-r,lt],...q(l1-r,lt-r,Math.PI/2,0),[l1,lt-r],[l1,d],[w,0]];
 }else if(kind==='123-main'){
  const L=options.nominalZ??h,cc=Math.max(gap,.3),h1=L*.55,h2=Math.max(h1,L-cc),m=Math.min(2,w*.1);
  const k=options.lockWidth??.34;let r=options.lockRound?Math.min(3,w*.08):0;
  pts=expandir([[0,0],[m,h1],[w*(.5-k/2-.06),h1],[w*(.5-k/2),h2,r],[w*(.5+k/2),h2,r],[w*(.5+k/2+.06),h1],[w-m,h1],[w,0]]);
 }else if(kind==='123-receiver'){
  const L=options.nominalZ??h,cc=Math.max(gap,.3),h1=Math.max(2,L*.6-cc),n=Math.min(L*.18,h1*.8),m=Math.min(2,w*.1);
  const k=(options.lockWidth??.32)-.04,r=options.lockRound?Math.min(3,n*.4):0;
  pts=expandir([[0,0],[m,h1],[w*(.5-k/2-.06),h1],[w*(.5-k/2),h1-n,r],[w*(.5+k/2),h1-n,r],[w*(.5+k/2+.06),h1],[w-m,h1],[w,0]]);
 }else if(kind==='123-side'){
  const L=options.nominalZ??h,cc=Math.max(gap,.3),h1=Math.max(2,L*.5-cc),m=Math.min(2+cc,w*.16);
  pts=[[0,0],[m,h1*.6],[w*.3,h1],[w*.7,h1],[w-m,h1*.6],[w,0]];
 }else{
  const style=options.flatStyle,c=Math.min(options.bevel??Math.min(w*.17,h*.3),w*.43,h*.8),r=Math.min(options.radius??Math.min(w*.15,h*.25),w*.45,h*.9);
  if(style==='straight')pts=[[0,0],[0,h],[w,h],[w,0]];
  else if(style==='chamfer')pts=[[0,0],[0,h-c],[c,h],[w-c,h],[w,h-c],[w,0]];
  else if(style==='rounded')pts=expandir([[0,0],[0,h,r],[w,h,r],[w,0]]);
  else if(style==='taper')pts=[[0,0],[c,h],[w-c,h],[w,0]];
  else if(style==='finger'){const rad=Math.min(w*.2,h*.38);pts=[[0,0],[0,h],[w/2-rad,h],...Array.from({length:13},(_,i)=>{let t=Math.PI-i*Math.PI/12;return [w/2+rad*Math.cos(t),h-rad*Math.sin(t)]}),[w/2+rad,h],[w,h],[w,0]]}
  else pts=[[0,0],[a,h],[w2,h],[w,0]];
 }
 if(kind==='dust'&&pts&&pts.length>2){
  // alívio junto à tampa: a orelha nasce no canto do vinco e se afasta da tampa pela folga, como no padrão Grampel
  const G=clamp(options.relief??Math.max(gap,.3),0,w*.12),y1=Math.min(1.8*G,h*.3),p1=pts[1];
  const resto=pts.slice(1).map(([x,y])=>[x<G&&y>0?G:x,y]);
  pts=p1[1]>y1+.05&&G>0?[[0,0],[G,y1],...resto]:[[0,0],...resto];
 }
 const pr={pts,creases,cuts};return options.mirror?mirrorProfile(pr,w):pr;
}
function spec(p,panel,b){
 let delta=(panel.i-p.panel+4)%4,kind=p.id,dep=panel.other,tab=p.tab,mirror=p.mirror,nominal=panel.other;
 const rootOther=p.side==='seam'?b.y:(p.panel%2?b.x:b.z);
 if(isTuckSet(kind)){nominal=rootOther;if(delta===0)kind='tuck';else if(delta%2){kind='dust';dep=Math.max(rootOther*(p.dustStyle==='short'?.44:2/3)-b.gap,4);mirror=(delta===3)!==!!p.mirror}else if(p.cover){kind='flat';dep=rootOther*.78}else kind='none'}
 else if(kind.includes('four-')){kind='flat';dep=panel.other*(p.fourStyle==='full'?(panel.i%2?.5:1):p.fourStyle==='short'?.38:.5)}
 else if(isCrash(kind)){kind=delta%2?'crash-side':'crash-main';dep=rootOther*2/3;nominal=rootOther}
 else if(kind==='semi-am'){const d2=(panel.i-(p.panel-p.panel%2)+4)%4,k=['am-hook','am-notch','am-hook','am-v'][d2];kind=k;mirror=d2===2;dep=k==='am-hook'?panel.other/2:k==='am-notch'?panel.other*.7:panel.other*.65;nominal=panel.other}
 else if(isManual(kind)){kind=delta===0?'123-main':delta===2?'123-receiver':'123-side';dep=rootOther;nominal=rootOther}
 else if(kind.includes('tuck'))kind='tuck';
 else if(kind.includes('dust')){kind='dust';nominal=panel.w;dep=Math.max(panel.w*(p.dustStyle==='short'?.44:2/3)-b.gap,4)}
 else if(kind.includes('flat')){kind='flat';dep=panel.other*.5}
 else if(kind==='lock')dep=Math.min(panel.w*.65,25);
 if(kind==='tuck')dep=Math.max(3,panel.other+(p.lidGap==null?b.material:-p.lidGap));
 let w=def(p.id).group?panel.w:Math.min(panel.w,p.width??panel.w);
 let h=p.depth==null?dep:(def(p.id).group&&delta!==0?p.depth*dep/Math.max(3,rootOther+(p.id.includes('tuck-set')?b.material:0)):p.depth);
 if(kind==='dust'&&p.dustDepth!=null)h=p.dustDepth;
 if(isManual(p.id)&&p.depth!=null)nominal=p.depth;
 return {kind,w,h:Math.max(2,h),tab,mirror,nominal,offset:def(p.id).group?0:p.align==='start'?0:p.align==='end'?panel.w-w:(panel.w-w)/2};
}
// Contorno do fundo automático: reproduz a lógica dos dois pares X/Z do MANHUB antigo.
function crashPair(X,Z,cF,depth=null,wingDepth=null,notch=null){
 const D=depth??2*Z/3,H=wingDepth??(depth==null?Z/2:depth*.75),s=.27,RAIO=.6;
 const st=Math.min(.095*Z,(D-H)*.6),m=X/2-cF,r=Math.max(cF,.3),sh=2*cF,qd=notch??Math.max(1.5,3*cF);
 const Qx=X-r-qd,Qy=sh+r+qd,Ry=Qy+qd*.7,Ex=X+sh-H,far=[X+.25*H,H],far2=[X+Z-H-cF,H];
 // As proporções inválidas ficam visíveis como alerta em vez de produzir um contorno invertido.
 if(!(D>H&&m-st>s*D&&Ex>m&&Ex+D-H<X-r&&Ry<D&&far2[0]>far[0]&&H>0&&X-r>Qx&&X+Z-cF>far2[0]))return null;
 let jy=0,arc=[[X,0]];
 for(let k=0;k<12;k++){
  const ex=expandir([[Qx,Qy],[X,jy,RAIO],far]);arc=ex.slice(1,-1);
  if(!arc.length){arc=[[X,0]];break}
  jy-=Math.min(...arc.map(p=>p[1]));
 }
 let cut=[[0,0],[s*D,D],[m-st,D],[m,D-st],[m,H],[Ex,H],[Ex+D-H,D],[X-r,D],[X-r,Ry],[Qx,Qy],...arc,far,far2,[X+Z-cF,0],[X+Z,0]];
 const ix=cut.reduce((n,p,i)=>Math.hypot(p[0]-X,p[1])<Math.hypot(cut[n][0]-X,cut[n][1])?i:n,0);
 return {cut,creases:[[[0,0],[X,0]],[[X,0],[X+Z-cF,0]],[[Qx,Qy],[Ex,H]]],split:[cut.slice(0,ix+1),cut.slice(ix)],D,H};
}
// Protótipo de cobertura integral: mantém a aba oposta convencional; acrescenta
// painel de cobertura e aba lateral com vinco diagonal. Validar com prova física.
function coverPair(X,Z,g,depth=null,wingDepth=null){
 const D=depth??Z-g,H=wingDepth??Z*.5,c=Math.max(g,.4),m=Math.min(X*.10,Z*.16);
 if(!(X>2*m+2*c&&D>H&&H>c&&H<Z-c&&Z>2*c))return null;
 const A=[[0,0],[c,D-m],[m,D],[X-m,D],[X-c,D-m],[X,0]],B=[[X,0],[X+c,H-m*.35],[X+m,H],[X+Math.min(Z-c,H+m),H],[X+Z,0]];
 const cut=A.concat(B.slice(1)),creases=[[[0,0],[X,0]],[[X,0],[X+Z,0]],[[X+c,0],[X+Math.min(Z-c,H+m),H]]];
 return {cut,creases,split:[A,B],D,H}
}
function generate(state){
 if(!state.body)return {cut:[],cre:[],panels:[],flaps:[],seams:[],bounds:{x:0,y:0,w:1,h:1},warnings:[],invalid:false};
 const s=normalized(state),b=s.body,P=panels(b),cut=[],cre=[],flaps=[],seams=[],warnings=[];let invalid=false;
 const push=(L,p)=>{p=p.filter((q,i)=>!i||Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1])>1e-8);if(p.length>1)L.push(p)};
 let l=P[0].x,r=P[3].x+P[3].w,y=b.y;
 for(let i=1;i<4;i++)push(cre,[[P[i].x,0],[P[i].x,y]]);
 const glue=s.parts.find(p=>p.side==='seam');
 for(const panel of [0,3]){
  let x=panel===0?l:r,sign=panel===0?-1:1;
  if(!glue||glue.panel!==panel){push(cut,[[x,0],[x,y]]);continue}
  const w=Math.min(glue.width??15,1200),h=Math.min(glue.depth??y,y),a=glue.align==='start'?0:glue.align==='end'?y-h:(y-h)/2,c=Math.min(w*.85,h/3),ct=glue.angleTop==null?c:w/Math.tan(glue.angleTop*Math.PI/180),cb=glue.angleBottom==null?c:w/Math.tan(glue.angleBottom*Math.PI/180);
  const ratio=ct+cb>h*.95?h*.95/(ct+cb):1,top=ct*ratio,bottom=cb*ratio;
  if(ratio<1)warnings.push('Ângulos de colagem limitados pela altura disponível.');
  let pr=glue.glueStyle==='relief'?[[0,0],[w,Math.min(top,h*.30)],[w,h*.35],[w*.72,h*.40],[w*.72,h*.60],[w,h*.65],[w,h-Math.min(bottom,h*.30)],[0,h]]:glue.id==='glue-straight'?[[0,0],[w,0],[w,h],[0,h]]:glue.id==='glue-round'?expandir([[0,0],[w,Math.min(c,1.5),w*.7],[w,h-Math.min(c,1.5),w*.7],[0,h]]):[[0,0],[w,top],[w,h-bottom],[0,h]];
  let poly=pr.map(q=>[x+sign*q[0],a+q[1]]);
  push(cut,[[x,0],[x,a]]);push(cut,poly);push(cut,[[x,a+h],[x,y]]);
  push(cre,[[x,a],[x,a+h]]);seams.push({uid:glue.uid,panel,poly,w,depth:h});
 }
 const auto=s.parts.find(p=>isCrash(p.id)&&p.side==='bottom');
 let pair=null;
 if(auto){
  // Duas repetições X/Z, conforme o desenho-base. Não deformar o padrão para proporções não suportadas.
  const makePair=(z,i)=>{
   let ratio=auto.crashVariant==='compact'?.59:auto.crashVariant==='deep'?.82:2/3;
   const depth=(auto.crashVariant==='cover'?null:auto.depth)??(auto.crashVariant?z*ratio:null),wing=auto.wingDepth??(auto.crashVariant?z*(auto.crashVariant==='compact'?.43:.50):null);
   if(auto.crashVariant==='cover'&&i===0)return coverPair(b.x,z,b.bottomGap,auto.depth,auto.wingDepth);
   return crashPair(b.x,z,b.bottomGap,depth,wing,auto.notch);
  };
  const pairs=[makePair(P[1].w,0),makePair(P[3].w,1)];
  pair=pairs.every(Boolean)?pairs[0]:null;
  if(!pair){warnings.push('Fundo automático: proporções/folgas fora da faixa da geometria. Ajuste X, Z ou profundidade.');invalid=true}
  else{
   for(let i=0;i<4;i+=2){
    let pair=pairs[i/2],base=P[i].x,m=q=>[base+q[0],y+q[1]];
    push(cut,pair.cut.map(m));pair.creases.forEach(v=>push(cre,v.map(m)));
    for(let j=0;j<2;j++){let p=P[i+j],pp=pair.split[j].map(m);flaps.push({uid:auto.uid,panel:i+j,side:'bottom',kind:'crash',poly:[[p.x,y],...pp,[p.x+p.w,y]],local:[[0,0],...pp.map(q=>[q[0]-p.x,q[1]-y]),[p.w,0]],depth:pair.D,w:p.w,creases:[]})}
   }
  }
 }
 for(const side of ['top','bottom'])for(const p of P){
  let part=s.parts.find(c=>c.side===side&&slots(c).includes(p.i)),yy=side==='top'?0:y,sign=side==='top'?-1:1;
  if(side==='bottom'&&auto&&pair)continue;
  if(!part||isCrash(part.id)){push(cut,[[p.x,yy],[p.x+p.w,yy]]);continue}
  let f=spec(part,p,b);
  // A face oposta à tampa permanece aberta, sem a falsa "aba de segurança".
  if(f.kind==='none'){push(cut,[[p.x,yy],[p.x+p.w,yy]]);continue}
  let k=p.x+f.offset,pr=profile(f.kind,f.w,f.h,f.tab,isManual(part.id)?b.bottomGap:b.gap,{mirror:f.mirror,nominalZ:f.nominal,shape:part.shape,lock:part.lock,material:b.material,ear:part.ear,lockGap:part.lockGap,dustStyle:part.dustStyle,flatStyle:part.fourStyle?'slot':part.flatStyle,bevel:part.bevel,radius:part.radius,stepHeight:part.stepHeight,lockWidth:part.lockWidth,lockRound:part.lockRound}),map=q=>[k+q[0],yy+sign*q[1]];
  push(cut,[[p.x,yy],[k,yy]]);push(cut,pr.pts.map(map));push(cut,[[k+f.w,yy],[p.x+p.w,yy]]);
  push(cre,[[k,yy],[k+f.w,yy]]);pr.creases.forEach(v=>push(cre,v.map(map)));(pr.cuts||[]).forEach(v=>push(cut,v.map(map)));
  flaps.push({uid:part.uid,panel:p.i,side,kind:f.kind,poly:pr.pts.map(map),local:pr.pts.map(q=>[q[0]+f.offset,q[1]]),creases:pr.creases.map(v=>v.map(map)),depth:Math.max(...pr.pts.map(q=>q[1]))-(f.kind==='tuck'?f.tab:0),w:f.w});
  if(f.kind==='tuck'&&part.ear!=null&&part.ear+part.lockGap>f.w*.44){warnings.push('Trava da tampa excede a largura disponível. Reduza a trava ou a folga.');invalid=true}
  if(f.kind==='dust'&&part.ear!=null&&part.ear>f.h*.65){warnings.push('Trava da orelha excede a profundidade disponível.');invalid=true}
  if(part.width&&part.width>p.w&&!def(part.id).group)warnings.push('A largura da peça foi limitada ao painel de conexão.');
 }
 if(auto&&pair)warnings.push(auto.crashVariant==='cover'?'Fundo com cobertura experimental: valide fisicamente a cobertura e a colagem.':'Fundo automático: validar colagem e funcionamento em prova física.');
 const ps=cut.flat().concat(cre.flat()),xs=ps.map(q=>q[0]),ys=ps.map(q=>q[1]),minx=Math.min(...xs),miny=Math.min(...ys),maxx=Math.max(...xs),maxy=Math.max(...ys);
 return {cut,cre,panels:P,flaps,seams,bounds:{x:minx,y:miny,w:maxx-minx,h:maxy-miny},warnings:[...new Set(warnings)],invalid}
}
function svg(state){const g=generate(state);if(g.invalid)throw Error(g.warnings[0]);const b=g.bounds,pts=p=>p.map(q=>q.map(n=>Math.round(n*1e5)/1e5).join(',')).join(' ');return '<svg xmlns="http://www.w3.org/2000/svg" width="'+b.w+'mm" height="'+b.h+'mm" viewBox="'+[b.x,b.y,b.w,b.h].join(' ')+'"><g id="CORTE" stroke="#ED1C24" fill="none" stroke-width=".25">'+g.cut.map(p=>'<polyline points="'+pts(p)+'"/>').join('')+'</g><g id="VINCO" stroke="#00A651" fill="none" stroke-width=".25">'+g.cre.map(p=>'<polyline points="'+pts(p)+'"/>').join('')+'</g></svg>'}
function newPart(id,panel,options={}){
 const d=def(id);
 return {id,uid:'part-'+Math.random().toString(36).slice(2),side:d.kind,panel,align:'center',width:d.kind==='seam'?15:null,depth:null,tab:12,shape:'redondo',lock:'friccao',mirror:false,angleTop:d.kind==='seam'?75:null,angleBottom:d.kind==='seam'?45:null,lidGap:id.includes('tuck')?1.5:null,dustDepth:null,ear:id.includes('tuck-set')?7:null,lockGap:2,wingDepth:null,notch:null,...d.defaults,...options}
}
const flipId=id=>{let n=id.startsWith('base-')?id.slice(5):'base-'+id;return def(n)?n:null};
function templateState(id,b){
 const d=def(id),s={...blank(),name:d?.template?d.name:'Cartucho sem título',body:{...b,type:'cart-left'},parts:[]};
 if(!d?.template)return normalized(s);
 let t=addPart(s,newPart('glue-chamfer',0));t=addPart(t,newPart(d.template.top,0));return addPart(t,newPart(d.template.bottom,d.template.panel))
}
const api={newPart,flipId,templateState,isCrash,isManual,isTuckSet,LIB,def,blank,sample,normalized,panels,profile,spec,slots,addPart,generate,svg,clone,crashPair,mirrorProfile};if(typeof module!=='undefined')module.exports=api;else root.ParamEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);

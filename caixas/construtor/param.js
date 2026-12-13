const EDITOR=(document.querySelector('meta[name="editor-caixas"]')||{}).content||'studio/';
/* Confirmações e formulários sem depender de confirm()/prompt()/envio de formulário do navegador:
   em páginas incorporadas (iframe com restrições) eles são bloqueados e o botão parecia "não salvar". */
function uiCaixa(msg,comCampo,valor){return new Promise(res=>{
 const d=document.createElement('dialog');d.className='ui-confirm';
 d.innerHTML='<div class="uic"><p></p>'+(comCampo?'<input type="text" maxlength="120">':'')+'<div class="modal-actions"><button type="button" data-n>Cancelar</button><button type="button" class="primary" data-s>OK</button></div></div>';
 d.querySelector('p').textContent=msg;const inp=d.querySelector('input');if(inp)inp.value=valor||'';
 const fim=v=>{d.close();d.remove();res(v)};
 d.querySelector('[data-n]').onclick=()=>fim(comCampo?null:false);d.querySelector('[data-s]').onclick=()=>fim(comCampo?inp.value:true);
 d.addEventListener('cancel',e=>{e.preventDefault();fim(comCampo?null:false)});
 if(inp)inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();fim(inp.value)}});
 document.body.appendChild(d);d.showModal();(inp||d.querySelector('[data-s]')).focus();if(inp)inp.select();
});}
const uiConfirm=m=>uiCaixa(m,false),uiPrompt=(m,v)=>uiCaixa(m,true,v);
'use strict';
const E=ParamEngine,$=id=>document.getElementById(id),q=(sel)=>document.querySelectorAll(sel);
const KEY='manhub-parametric-preview-v1',TRANSFER='manhub-parametric-transfer-v1',PRESETKEY='manhub-components-v3';
let presets=[];try{presets=JSON.parse(localStorage.getItem(PRESETKEY)||'[]').filter(p=>E.def(p.part?.id)).slice(0,60)}catch{}
let armedPreset=null,placeMirror=false,placePoint=null,placePanel=null,partDraft=null,libFamily='',libQuery='',libLarge=false,placeAlign='center';
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fmt=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2}),uid=()=>crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
const pointString=p=>p.map(v=>v.join(',')).join(' ');
function restore(){try{const v=JSON.parse(localStorage.getItem(KEY));if(v)return v.body?E.normalized(v):E.blank()}catch{}return E.sample()}
let state=restore(),tab='top',armed=null,selected=null,tool='select',mode='2d',showDims=true,showGrid=true,zoom=1,pan={x:0,y:0},g=E.generate(state),view={x:0,y:0,w:1,h:1},toastTimer,history=[JSON.stringify(state)],hp=0,pendingBody='cart-left';
const setStatus=s=>{$('status').textContent=s};
function notify(s){setStatus(s);$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3000)}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch{return false}}
function commit(next,{fit=false,message='Alteração aplicada'}={}){
 state=next.body?E.normalized(next):E.blank();if(JSON.stringify(state)!==history[hp]){history=history.slice(0,hp+1);history.push(JSON.stringify(state));hp=history.length-1;if(history.length>100){history.shift();hp--}}
 if(selected==='__body__'?!state.body:!state.parts.some(p=>p.uid===selected))selected=null;if(fit){zoom=1;pan={x:0,y:0}}persist();renderAll();setStatus(message)
}
function undo(d){let n=hp+d;if(n<0||n>=history.length)return;hp=n;state=JSON.parse(history[hp]);selected=null;armed=null;persist();renderAll();setStatus(d<0?'Alteração desfeita':'Alteração refeita')}
function selectLibrary(id,preset=null){armed=id;armedPreset=preset;placeMirror=!!preset?.part?.mirror;placeAlign=preset?.part?.align||'center';placePoint=null;placePanel=null;selected=null;tool='select';mode='2d';renderAll()}
function setTab(t){tab=t;libFamily='';libQuery='';$('libSearch').value='';armed=null;armedPreset=null;placePoint=null;renderAll()}
function selectedPart(){return state.parts.find(p=>p.uid===selected)}
function choosePart(id){selected=id;armed=null;tool='select';renderAll()}
function setMode(v){mode=v;armed=null;zoom=1;pan={x:0,y:0};renderAll()}
const thumbCache=new Map();
function drawThumb(d,large=false){
 const key=d.id+(d.preset||'')+(large?'large':'small')+(large?JSON.stringify(state.body):'');
 if(thumbCache.has(key))return thumbCache.get(key);
 const stroke='#f28791',fold='#2f7df6',sample=E.sample();Object.assign(sample.body,large&&state.body?state.body:{x:100,z:65,y:100,discount:0});
 let gg=E.generate(sample),C=gg.cut,V=gg.cre;
 if(d.kind==='body'&&d.template){gg=E.generate(E.templateState(d.id,sample.body));C=gg.cut;V=gg.cre}
 else if(d.kind!=='body'){
  const p=E.newPart(d.id,0,{uid:'thumb',...(d.preset?presets.find(p=>p.id===d.preset)?.part:{}),id:d.id,side:d.kind,panel:0,uid:'thumb'});
  const st=E.addPart(sample,p),candidate=E.generate(st),diff=diffGeometry(gg,candidate);
  C=diff.cut;V=diff.cre;
  if(!C.length){C=candidate.cut;V=candidate.cre}
 }
 const points=C.concat(V).flat(),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
 const W=large?280:120,H=large?100:72,scale=Math.min((W-12)/Math.max(1,w),(H-14)/Math.max(1,h)),ox=W/2-(x+w/2)*scale,oy=H/2-(y+h/2)*scale,m=p=>p.map(q=>[q[0]*scale+ox,q[1]*scale+oy]);
 const line=(p,col,dash)=>'<polyline points="'+pointString(m(p))+'" stroke="'+col+'" fill="none" stroke-linejoin="round" '+(dash?'stroke-dasharray="3 2"':'')+'/>';
 const svg='<svg viewBox="0 0 '+W+' '+H+'" aria-hidden="true" stroke-width="'+(large?1.4:1.7)+'">'+C.map(p=>line(p,stroke,false)).join('')+V.map(p=>line(p,fold,true)).join('')+'</svg>';
 if(thumbCache.size>400)thumbCache.clear();thumbCache.set(key,svg);return svg;
}
function renderSidebar(){
 q('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
 const cards=tab==='custom'?presets.map(p=>({...E.def(p.part.id),name:p.name,desc:'Parâmetros personalizados',preset:p.id,family:'Meus componentes'})):E.LIB[tab];
 const families=[...new Set(cards.map(d=>d.family))];
 $('familyFilter').innerHTML='<option value="">Todas as famílias</option>'+families.map(f=>'<option value="'+esc(f)+'">'+esc(f)+'</option>').join('');$('familyFilter').value=libFamily;
 const normalize=t=>String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
 const filtered=cards.filter(d=>(!libFamily||d.family===libFamily)&&(!libQuery||normalize(d.name+' '+d.desc+' '+d.family).includes(normalize(libQuery))));
 $('libCount').textContent=filtered.length+' / '+cards.length;
 const scroll=$('libCards').scrollTop;
 const card=d=>(d.preset?'<div class="custom-card">':'')+'<button draggable="true" title="'+esc(d.name+' · '+d.desc)+'" class="libCard '+(armed===d.id&&(!d.preset||armedPreset?.id===d.preset)?'selected':'')+'" data-component="'+d.id+'" '+(d.preset?'data-preset="'+esc(d.preset)+'"':'')+'>'+drawThumb(d)+'<strong>'+esc(d.name)+'</strong></button>'+(d.preset?'<button class="preset-del" data-delete-preset="'+esc(d.preset)+'">Remover</button></div>':'');
 $('libCards').classList.toggle('large',libLarge);
 $('libCards').innerHTML=(libFamily?filtered.map(card).join(''):families.map(f=>{const sub=filtered.filter(d=>d.family===f);return sub.length?'<div class="catalog-group">'+esc(f)+'</div>'+sub.map(card).join(''):''}).join(''))||'<div class="small-note">'+(tab==='custom'?'Salve os parâmetros de uma peça em sua biblioteca.':'Nenhum componente encontrado.')+'</div>';
 $('libCards').scrollTop=scroll;
 const active=E.def(armed)||E.def(selectedPart()?.id);
 $('libInspect').hidden=!active;
 if(active){$('previewName').textContent=armedPreset?.name||active.name;$('libPreview').innerHTML=drawThumb(armedPreset?{...active,preset:armedPreset.id}:active,true);$('previewDesc').textContent=active.desc+(active.id==='crash-cover'?' · protótipo experimental.':'')}
 let d=E.def(armed);$('activeHint').textContent=d?d.kind==='body'?'Clique na prancheta para definir as medidas do corpo.':!state.body?'Crie uma estrutura antes de conectar a peça.':d.kind==='seam'?'Clique na extremidade esquerda ou direita da estrutura.':E.isCrash(d.id)?'Conecte o fundo automático a um dos painéis X.':d.group?'Clique em uma conexão '+(d.kind==='top'?'superior':'inferior')+' para encaixar o conjunto.':'Clique no painel desejado; ajuste largura e referência nas propriedades.':tab==='body'?'Escolha uma estrutura e clique na prancheta.':tab==='top'?'Escolha uma tampa e clique no ponto de conexão superior.':tab==='seam'?'Escolha o tipo de colagem e conecte a uma extremidade.':tab==='custom'?'Selecione um componente salvo para inseri-lo novamente.':'Escolha um fundo e clique no ponto de conexão inferior.';
 for(let k of ['x','z','y','material','gap','bottomGap','discount']){let el=$(k);el.disabled=!state.body;if(document.activeElement!==el)el.value=state.body?.[k]??''}
 $('removeBody').disabled=!state.body;
 $('placementTools').hidden=!(d&&d.kind!=='body'&&state.body&&mode==='2d');
 $('flipHorizontal').disabled=!d||d.kind==='seam'||E.isCrash(d.id);
 $('flipHorizontal').classList.toggle('on',placeMirror);$('placeAlignField').hidden=!!d?.group||d?.kind==='body';$('placeAlign').value=placeAlign;
 $('flipVertical').disabled=!d||!E.flipId(d.id);
 if(!placePoint)$('magnetStatus').textContent='Aproxime da borda para encaixar';
 let p=selectedPart(),bodySel=selected==='__body__'&&!!state.body;$('partEmpty').hidden=!!p;$('partFields').hidden=!p;$('removePart').disabled=!p&&!bodySel;
 $('partEmpty').textContent=bodySel?'Estrutura principal selecionada. Ajuste as dimensões ou exclua a estrutura e suas peças.':'Clique em uma peça para alterar seus parâmetros, ou escolha um componente da biblioteca.';
 if(p){let d=E.def(p.id),group=d.group,seam=p.side==='seam',tuck=p.id.includes('tuck'),dust=p.id.includes('dust');
 $('partTitle').textContent=d.name+' · '+(seam?(p.panel===0?'Esquerda':'Direita'):g.panels[p.panel]?.name);
 $('align').value=p.align;$('align').disabled=!!group;
 if(document.activeElement!==$('partWidth'))$('partWidth').value=p.width??(seam?15:'');$('partWidth').disabled=!!group;
 if(document.activeElement!==$('partDepth'))$('partDepth').value=p.depth??'';
 if(document.activeElement!==$('partTab'))$('partTab').value=p.tab;
 $('widthLabel').textContent=seam?'Largura da cola (mm)':'Largura (mm)';
 $('depthLabel').textContent=seam?'Altura da cola (mm)':'Profundidade (mm)';
 $('tabField').hidden=!tuck;$('shapeField').hidden=!tuck;$('lockField').hidden=!tuck;$('mirrorField').hidden=!dust;
 $('partShape').value=p.shape;$('partLock').value=p.lock;$('partMirror').checked=p.mirror;
 let f=seam?g.seams.find(f=>f.uid===p.uid):g.flaps.find(f=>f.uid===p.uid&&f.panel===p.panel);
 $('partNote').textContent=(E.isTuckSet(p.id)?'Abas de pó espelhadas automaticamente. ':E.isCrash(p.id)?'Geometria de dois pares X/Z. ':group?'Conjunto paramétrico. ':seam?'Peça independente da estrutura. ':'Peça ancorada ao painel. ')+(f?'Medida atual: '+fmt(f.w)+' × '+fmt(f.depth)+' mm.':'')+(E.isCrash(p.id)?' Valide a colagem e interferências.':'')
 }
 $('partCount').textContent=state.parts.length+' conectados';
 $('partList').innerHTML=(state.body?'<button class="part-line '+(bodySel?'on':'')+'" data-select="__body__"><span class="dot"></span><span>Estrutura principal</span><small>4 painéis</small></button>':'')+(state.parts.length?state.parts.map(p=>'<button class="part-line '+(selected===p.uid?'on':'')+'" data-select="'+esc(p.uid)+'"><span class="dot"></span><span>'+E.def(p.id).name+'</span><small>'+(p.side==='seam'?(p.panel===0?'Esq.':'Dir.'):(p.side==='top'?'Sup.':'Inf.')+' · '+g.panels[p.panel]?.name)+'</small></button>').join(''):'<div class="small-note" style="padding-top:9px">Nenhum componente conectado.</div>');
 $('docName').textContent=state.name;$('undo').disabled=hp===0;$('redo').disabled=hp===history.length-1;
 $('view2d').classList.toggle('on',mode==='2d');$('view3d').classList.toggle('on',mode==='3d');$('foldControls').hidden=mode!=='3d'||!state.body;
 $('sendEditor').disabled=!state.body||g.invalid;$('exportSvg').disabled=!state.body||g.invalid;$('geomWarning').hidden=!g.invalid;$('geomWarning').textContent=g.invalid?g.warnings.join(' '):'';$('exportJson').disabled=!state.body;$('saveProject').disabled=!state.body;
 q('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===tool));
 $('dims').classList.toggle('active',showDims);$('grid').classList.toggle('active',showGrid);
 $('canvas').classList.toggle('pan',tool==='pan');$('canvas').classList.toggle('placing',!!armed&&tool==='select');
 $('blankOverlay').hidden=!!state.body||!!armed;
 $('instruction').innerHTML=d?'<b>'+esc(d.name)+'</b> · '+(d.kind==='body'?'clique na prancheta para inserir.':!state.body?'crie a estrutura primeiro.':d.kind==='seam'?'clique na extremidade esquerda ou direita.':'clique na conexão '+(d.kind==='top'?'superior.':'inferior.')):mode==='3d'?'<b>Prévia 3D</b> · corpo montado e ângulo de abas.':bodySel?'<b>Estrutura principal</b> · Excluir ou editar dimensões.':p?'<b>'+esc(E.def(p.id).name)+'</b> · ajuste os parâmetros no painel.':'<b>Selecione um componente</b> na biblioteca e clique na borda desejada.';
 $('sizeInfo').textContent=state.body?fmt(g.bounds.w)+' × '+fmt(g.bounds.h)+' mm':'Sem estrutura';$('zoomInfo').textContent=zoom===1?'Ajustado':Math.round(zoom*100)+'%';
}
function geometryBounds(rect){
 let w=$('drawing').clientWidth||800,h=$('drawing').clientHeight||550,ratio=w/h;
 let bw=Math.max(rect.w,80),bh=Math.max(rect.h,80),m=Math.max(bw,bh)*.10+13;bw+=m*2;bh+=m*2;
 if(bw/bh<ratio)bw=bh*ratio;else bh=bw/ratio;
 return{x:rect.x+rect.w/2-bw/(2*zoom)+pan.x,y:rect.y+rect.h/2-bh/(2*zoom)+pan.y,w:bw/zoom,h:bh/zoom}
}
const poly=(p,cls,more='')=>'<polyline class="dieline '+cls+'" points="'+pointString(p)+'" '+more+'/>';
function render2d(){
 let b=g.bounds,body=state.body,s=$('drawing');
 if(!body){view=geometryBounds({x:0,y:0,w:500,h:350});s.setAttribute('viewBox',[view.x,view.y,view.w,view.h].join(' '));s.innerHTML='<defs><pattern id="blankgrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#d9e0ea" stroke-width=".6"/></pattern></defs><rect x="'+view.x+'" y="'+view.y+'" width="'+view.w+'" height="'+view.h+'" fill="url(#blankgrid)"/>';return}
 let fitRect=b;
 let dd=E.def(armed);
 if(dd&&dd.kind!=='body'){
  try{const c=E.generate(E.addPart(state,draftFor(0))),bb=c.bounds;fitRect={x:Math.min(b.x,bb.x),y:Math.min(b.y,bb.y),w:Math.max(b.x+b.w,bb.x+bb.w)-Math.min(b.x,bb.x),h:Math.max(b.y+b.h,bb.y+bb.h)-Math.min(b.y,bb.y)}}catch{}
 }
 view=geometryBounds(fitRect);s.setAttribute('viewBox',[view.x,view.y,view.w,view.h].join(' '));
 let scale=(s.clientWidth||800)/view.w,unit=1/scale,fs=12*unit,dim=10*unit,margin=Math.max(23*unit,Math.max(b.w,b.h)*.046);
 let x=fitRect.x-margin*1.9,y=fitRect.y-margin*1.9,w=fitRect.w+margin*3.8,h=fitRect.h+margin*3.8;
 let d=E.def(armed),sel=selectedPart();
 let htm='<defs><pattern id="gridP" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#e6ebee" stroke-width=".45" vector-effect="non-scaling-stroke"/></pattern><pattern id="gridB" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#d5dfe4" stroke-width=".6" vector-effect="non-scaling-stroke"/></pattern></defs><rect class="drawing-paper" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="0.3"/>';
 if(showGrid)htm+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="url(#gridP)"/><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="url(#gridB)"/>';
 for(const p of g.panels)htm+='<rect class="panel-fill body-hit" data-body="1" tabindex="0" role="button" aria-label="Selecionar estrutura" x="'+p.x+'" y="0" width="'+p.w+'" height="'+body.y+'" '+(selected==='__body__'?'style="fill:#2f7df6;fill-opacity:.18"':'fill-opacity=".44"')+'/>';
 for(const f of [...g.flaps,...g.seams.map(f=>({...f,kind:"colagem"}))])htm+='<polygon class="part-hit" data-part="'+esc(f.uid)+'" points="'+pointString(f.poly)+'" fill="'+(selected===f.uid?'#2f7df6':'#dbe8eb')+'" fill-opacity="'+(selected===f.uid?.26:.22)+'" stroke="none" tabindex="0" role="button" aria-label="Editar '+esc(f.kind)+'"/>';
 htm+=g.cut.map(p=>poly(p,'cut','pointer-events="none"')).join('')+g.cre.map(p=>poly(p,'crease','pointer-events="none"')).join('');
 if(showDims){
  const tx=(x,y,t,sz=fs)=>'<text x="'+x+'" y="'+y+'" font-size="'+sz+'" class="caption-dim" text-anchor="middle" pointer-events="none">'+esc(t)+'</text>';
  const hdim=(a,c,y,t)=>'<path class="measurement" d="M'+a+' '+(y-4*unit)+'v'+8*unit+'M'+c+' '+(y-4*unit)+'v'+8*unit+'M'+a+' '+y+'H'+c+'"/>'+tx((a+c)/2,y-5*unit,t,dim);
  const yy=b.y-margin*.72;htm+=hdim(b.x,b.x+b.w,yy,fmt(b.w)+' mm');
  const xx=b.x+b.w+margin*.85;
  htm+='<path class="measurement" d="M'+(xx-4*unit)+' '+b.y+'h'+8*unit+'M'+(xx-4*unit)+' '+(b.y+b.h)+'h'+8*unit+'M'+xx+' '+b.y+'V'+(b.y+b.h)+'"/><text transform="translate('+(xx+7*unit)+' '+(b.y+b.h/2)+') rotate(90)" class="caption-dim" font-size="'+dim+'" dominant-baseline="middle" text-anchor="middle">'+fmt(b.h)+' mm</text>';
  for(const p of g.panels){htm+=tx(p.x+p.w/2,body.y*.52,p.name.toUpperCase(),Math.min(fs,p.w*.13,body.y*.13));htm+=tx(p.x+p.w/2,body.y*.52+fs*1.2,fmt(p.w)+' mm',Math.min(dim,p.w*.13));if(p.i===0)htm+=tx(p.x+p.w/2,body.y*.77,'Y · '+fmt(body.y)+' mm',Math.min(dim,p.w*.12))}
 }
 // Each panel border is a stable insertion reference; never modify the SVG to derive geometry.
 if(d&&d.kind!=='body'&&tool==='select'){
  if(d.kind==='seam'){
   for(let i of [0,3]){let p=g.panels[i],x=i===0?p.x:p.x+p.w,cy=body.y/2,r=6*unit;htm+='<g class="anchor" data-anchor="'+i+'" tabindex="0" role="button" aria-label="Conectar colagem '+(i===0?'esquerda':'direita')+'"><path d="M'+x+' 0V'+body.y+'" stroke="transparent" stroke-width="'+20*unit+'" fill="none"/><line x1="'+x+'" y1="0" x2="'+x+'" y2="'+body.y+'" vector-effect="non-scaling-stroke"/><circle cx="'+x+'" cy="'+cy+'" r="'+r+'" vector-effect="non-scaling-stroke"/><path d="M'+(x-r*.5)+' '+cy+'H'+(x+r*.5)+'M'+x+' '+(cy-r*.5)+'V'+(cy+r*.5)+'" stroke="#1f4fd8" fill="none" stroke-width="'+unit+'" pointer-events="none"/></g>'}
  }else{
   let sy=d.kind==='top'?0:body.y;
   for(let p of g.panels){if(E.isCrash(d.id)&&p.i%2)continue;let cx=p.x+p.w/2,r=Math.min(5.8*unit,p.w*.20),a=p.x+unit*3,c=p.x+p.w-unit*3;htm+='<g class="anchor" data-anchor="'+p.i+'" tabindex="0" role="button" aria-label="Conectar em '+esc(p.name)+' '+(d.kind==='top'?'superior':'inferior')+'"><path d="M'+p.x+' '+sy+'H'+(p.x+p.w)+'" stroke="transparent" stroke-width="'+Math.max(20*unit,1)+'" fill="none"/><line x1="'+a+'" y1="'+sy+'" x2="'+c+'" y2="'+sy+'" vector-effect="non-scaling-stroke"/><circle cx="'+cx+'" cy="'+sy+'" r="'+r+'" vector-effect="non-scaling-stroke"/><path d="M'+(cx-r*.5)+' '+sy+'H'+(cx+r*.5)+'M'+cx+' '+(sy-r*.5)+'V'+(sy+r*.5)+'" stroke="#1f4fd8" fill="none" stroke-width="'+unit+'" pointer-events="none"/></g>'}
  }
 }else if(!armed&&!state.parts.length){for(let p of g.panels)for(const sy of [0,body.y])htm+='<circle cx="'+(p.x+p.w/2)+'" cy="'+sy+'" r="'+Math.min(3.1*unit,p.w*.12)+'" fill="#fff" stroke="#1f4fd8" stroke-width="'+unit+'" pointer-events="none"/>'}
 htm+='<text x="'+(x+8*unit)+'" y="'+(y+12*unit)+'" font-size="'+10*unit+'" class="sheet-text">PRANCHETA · mm</text>';
 if(d&&d.kind!=='body'&&d.kind!=='seam'){
  const sy=d.kind==='top'?0:body.y,r=3.3*unit;
  for(const p of g.panels)if(!E.isCrash(d.id)||p.i%2===0)for(const xx of [p.x,p.x+p.w])htm+='<circle cx="'+xx+'" cy="'+sy+'" r="'+r+'" fill="#fff" stroke="#1f4fd8" vector-effect="non-scaling-stroke" pointer-events="none"/>';
 }
 s.innerHTML=htm+'<g id="placementGhost" pointer-events="none"></g>';if(armed&&placePoint)drawGhost();
}
function render3d(){
 if(!state.body){render2d();return}
 let b=state.body,s=$('drawing'),ang=Number($('foldAngle').value)*Math.PI/180,theta=Number($('rotation').value)*Math.PI/180;
 const corners=[[0,0],[b.x,0],[b.x,b.z],[0,b.z]],colors=['#b7c5c5','#92aaa9','#b0c4c0','#7f9c9a'],faces=[];
 function pos(i,u,h,d=0){let a=corners[i],c=corners[(i+1)%4],w=g.panels[i].w,dx=(c[0]-a[0])/w,dz=(c[1]-a[1])/w;return [a[0]+u*dx-dz*d,h,a[1]+u*dz+dx*d]}
 function project(p){let x=p[0]-b.x/2,z=p[2]-b.z/2,y=p[1]-b.y/2,rx=x*Math.cos(theta)+z*Math.sin(theta),rz=-x*Math.sin(theta)+z*Math.cos(theta);return [rx,-y*.91+rz*.43,rz+y*.15]}
 const add=(v,color,lines=[])=>{let pts=v.map(project);faces.push({points:pts.map(p=>p.slice(0,2)),z:pts.reduce((n,p)=>n+p[2],0)/pts.length,color,lines:lines.map(p=>p.map(v=>project(v).slice(0,2)))})};
 for(let i=0;i<4;i++){let w=g.panels[i].w;add([pos(i,0,0),pos(i,w,0),pos(i,w,b.y),pos(i,0,b.y)],colors[i])}
 for(const f of g.flaps){const yy=f.side==='top'?b.y:0,sign=f.side==='top'?1:-1,m=q=>pos(f.panel,q[0],yy+sign*q[1]*Math.cos(ang),q[1]*Math.sin(ang));let v=f.local.map(m);add(v,f.side==='top'?'#e1d0ac':'#b9ab90')}
 faces.sort((a,b)=>a.z-b.z);let pts=faces.flatMap(f=>f.points),xx=pts.map(p=>p[0]),yy=pts.map(p=>p[1]),rect={x:Math.min(...xx),y:Math.min(...yy),w:Math.max(...xx)-Math.min(...xx),h:Math.max(...yy)-Math.min(...yy)};
 view=geometryBounds(rect);s.setAttribute('viewBox',[view.x,view.y,view.w,view.h].join(' '));
 const fs=view.w/(s.clientWidth||800);
 s.innerHTML='<rect x="'+view.x+'" y="'+view.y+'" width="'+view.w+'" height="'+view.h+'" fill="#eef2f8"/>'+faces.map(f=>'<polygon points="'+pointString(f.points)+'" fill="'+f.color+'" fill-opacity=".92" stroke="#5a6475" stroke-width="1.1" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>').join('')+'<text x="'+(view.x+13*fs)+'" y="'+(view.y+22*fs)+'" font-family="Segoe UI,Arial" font-size="'+13*fs+'" fill="#5a6475">Prévia geométrica · não simula travamento nem colisões</text>';
}
function renderDrawing(){mode==='3d'?render3d():render2d();$('zoomInfo').textContent=zoom===1?'Ajustado':Math.round(zoom*100)+'%'}
function renderAll(){g=E.generate(state);renderSidebar();renderDrawing()}
function setZoom(n){zoom=Math.max(.35,Math.min(8,n));renderDrawing()}
function newBody(id){pendingBody=id;let d=E.def(id),b=state.body||E.sample().body;$('bodyModalTitle').textContent=d?.template?d.name:'Inserir estrutura';$('bodyModalHint').textContent=d?.template?'O conjunto será montado com os fechamentos e a colagem selecionados.':'Defina as dimensões internas da caixa em milímetros.';$('createBodyBtn').textContent=d?.template?'Montar embalagem':'Criar estrutura';$('bx').value=b.x;$('bz').value=b.z;$('by').value=b.y;$('bm').value=b.material;$('bd').value=b.discount||b.material;showComp();$('bodyDialog').showModal()}
function showComp(){$('bComp').textContent=fmt(Math.max(0,+$('bz').value-(+$('bd').value)))+' mm'}
for(const k of ['bz','bd'])$(k).oninput=showComp;
function draftFor(i){
 const d=E.def(armed);
 const params=armedPreset?E.clone(armedPreset.part):{};
 return E.newPart(d.id,i,{...params,id:d.id,side:d.kind,panel:i,uid:'preview-part',mirror:placeMirror,align:placeAlign});
}
function anchorAt(p){
 const d=E.def(armed);if(!d||d.kind==='body'||!state.body)return null;
 const tolerance=view.w/($('drawing').clientWidth||800)*22;
 let candidates=d.kind==='seam'?[g.panels[0],g.panels[3]]:g.panels.filter(p=>!E.isCrash(d.id)||p.i%2===0);
 let best=null,dist=Infinity;
 for(const a of candidates){
  let xx=d.kind==='seam'?(a.i===0?a.x:a.x+a.w):Math.max(a.x,Math.min(a.x+a.w,p.x)), yy=d.kind==='seam'?Math.max(0,Math.min(state.body.y,p.y)):d.kind==='top'?0:state.body.y;
  let dd=Math.hypot(p.x-xx,p.y-yy);if(dd<dist){best=a.i;dist=dd}
 }
 return dist<=tolerance?best:null
}
function localPoint(e){const svg=$('drawing'),p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
function diffGeometry(original,candidate){
 const filter=(a,b)=>{const keys=new Set(a.map(pointString));return b.filter(p=>!keys.has(pointString(p)))};
 return {cut:filter(original.cut,candidate.cut),cre:filter(original.cre,candidate.cre)}
}
function drawGhost(){
 let el=$('placementGhost'),d=E.def(armed);if(!el||!d||d.kind==='body'||!placePoint||!state.body)return;
 placePanel=anchorAt(placePoint);
 const snapped=placePanel!==null,i=snapped?placePanel:(d.kind==='seam'?0:E.isCrash(d.id)?0:Math.min(3,g.panels.reduce((best,a)=>Math.abs(a.x+a.w/2-placePoint.x)<Math.abs(g.panels[best].x+g.panels[best].w/2-placePoint.x)?a.i:best,0)));
 const p=draftFor(i),st=E.addPart(state,p),gg=E.generate(st),without=E.clone(state);without.parts=without.parts.filter(q=>q.side!==p.side||(p.side!=='seam'&&!E.slots(q).some(j=>E.slots(p).includes(j))));const diff=diffGeometry(E.generate(without),gg),a=g.panels[i];
 let dx=snapped?0:placePoint.x-(d.kind==='seam'?(i===0?a.x:a.x+a.w):a.x+a.w/2),dy=snapped?0:placePoint.y-(d.kind==='seam'?state.body.y/2:d.kind==='top'?0:state.body.y);
 el.innerHTML='<g transform="translate('+dx+' '+dy+')" class="'+(snapped?'':'ghost-floating')+'">'+diff.cut.map(p=>poly(p,'ghost-line')).join('')+diff.cre.map(p=>poly(p,'ghost-line ghost-fold')).join('')+'</g>';
 q('.anchor').forEach(n=>n.classList.toggle('snapped',snapped&&+n.dataset.anchor===i));
 $('magnetStatus').textContent=snapped?(gg.invalid?'Encaixe com medida inválida — ajuste os parâmetros':'Encaixe encontrado · '+(d.kind==='seam'?(i===0?'Esquerda':'Direita'):a.name)+' · clique para confirmar'):'Aproxime da borda para encaixar';
}
async function attach(i){
 let d=E.def(armed);if(!d||d.kind==='body'||!state.body)return;let p=draftFor(i);p.uid=uid();
 const affected=state.parts.filter(q=>q.side===p.side&&(p.side==='seam'||E.slots(q).some(j=>E.slots(p).includes(j))));
 if(affected.length&&!await uiConfirm('Substituir '+affected.map(q=>E.def(q.id).name).join(', ')+' nesta conexão? A alteração só será aplicada após confirmar os parâmetros.'))return;
 openParams(p,false);
}
$('placeAlign').onchange=e=>{placeAlign=e.target.value;drawGhost()};
$('flipHorizontal').onclick=()=>{placeMirror=!placeMirror;$('flipHorizontal').classList.toggle('on',placeMirror);drawGhost()};
$('flipVertical').onclick=()=>{const id=E.flipId(armed);if(!id)return;armed=id;if(armedPreset)armedPreset={...armedPreset,part:{...armedPreset.part,id,side:E.def(id).kind}};if(tab!=='custom'){tab=E.def(id).kind;libFamily='';libQuery='';$('libSearch').value=''}placePanel=null;renderAll()};
$('cancelPlace').onclick=()=>{armed=null;armedPreset=null;placePoint=null;renderAll()};

$('libCards').addEventListener('click',e=>{
 let del=e.target.closest('[data-delete-preset]');if(del){uiConfirm('Remover este componente da biblioteca personalizada? Os projetos já montados não serão alterados.').then(ok=>{if(ok){presets=presets.filter(p=>p.id!==del.dataset.deletePreset);localStorage.setItem(PRESETKEY,JSON.stringify(presets));setTab('custom')}});return}
 let c=e.target.closest('[data-component]');if(c)selectLibrary(c.dataset.component,presets.find(p=>p.id===c.dataset.preset)||null)
});
$('savePreset').onclick=async()=>{let p=selectedPart();if(!p)return;let name=await uiPrompt('Nome do componente na biblioteca',E.def(p.id).name);if(!name?.trim())return;if(presets.length>=60){notify('A biblioteca comporta até 60 componentes. Remova um para continuar.');return}presets.push({id:uid(),name:name.trim().slice(0,80),part:E.clone(p)});try{localStorage.setItem(PRESETKEY,JSON.stringify(presets));notify('Componente e parâmetros salvos em Meus.')}catch{presets.pop();notify('Não foi possível salvar a biblioteca.')}renderSidebar()};
$('advancedPart').onclick=()=>{if(selectedPart())openParams(E.clone(selectedPart()),true)};

$('familyFilter').onchange=e=>{libFamily=e.target.value;$('libCards').scrollTop=0;renderSidebar()};
$('libSearch').oninput=e=>{libQuery=e.target.value;$('libCards').scrollTop=0;renderSidebar()};
$('librarySize').onclick=()=>{libLarge=!libLarge;renderSidebar()};
let draggingLibrary=false;
$('libCards').addEventListener('dragstart',e=>{let c=e.target.closest('[data-component]');if(!c)return;draggingLibrary=true;armed=c.dataset.component;armedPreset=presets.find(p=>p.id===c.dataset.preset)||null;placeMirror=!!armedPreset?.part?.mirror;placeAlign=armedPreset?.part?.align||'center';selected=null;tool='select';mode='2d';e.dataTransfer.setData('text/plain',armed);e.dataTransfer.effectAllowed='copy';renderDrawing();$('instruction').textContent='Arraste para uma borda da estrutura e solte para conectar.'});
$('drawing').addEventListener('dragover',e=>{if(!draggingLibrary)return;e.preventDefault();e.dataTransfer.dropEffect='copy';if(state.body&&E.def(armed)?.kind!=='body'){placePoint=localPoint(e);drawGhost()}});
$('drawing').addEventListener('drop',e=>{if(!draggingLibrary)return;e.preventDefault();draggingLibrary=false;let d=E.def(armed);if(d?.kind==='body'){newBody(armed);return}let i=anchorAt(localPoint(e));if(i!==null)attach(i);else notify('Aproxime de uma borda válida para conectar.');renderSidebar()});
$('libCards').addEventListener('dragend',()=>{draggingLibrary=false;if(!$('partDialog').open&&!$('bodyDialog').open){placePoint=null;renderAll()}});
$('tabs').addEventListener('click',e=>{let c=e.target.closest('[data-tab]');if(c)setTab(c.dataset.tab)});
$('partList').addEventListener('click',e=>{let c=e.target.closest('[data-select]');if(c)choosePart(c.dataset.select)});
function onDrawing(e){if(tool==='pan'||mode==='3d')return;let a=e.target.closest('[data-anchor]');if(a&&armed){attach(+a.dataset.anchor);return}if(armed&&e.type==='click'&&state.body&&E.def(armed)?.kind!=='body'){let i=anchorAt(localPoint(e));if(i!==null)attach(i);return}let d=E.def(armed);if(d?.kind==='body'){newBody(armed);return}let p=e.target.closest('[data-part]');if(p&&!armed){choosePart(p.dataset.part);return}if(!armed){selected=e.target.closest('[data-body]')?'__body__':null;renderAll()}}
$('drawing').addEventListener('click',onDrawing);$('drawing').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onDrawing(e)}});
$('startBody').onclick=()=>{tab='body';selectLibrary('cart-left');newBody('cart-left')};
$('newDoc').onclick=async()=>{if(state.body&&!await uiConfirm('Criar uma nova estrutura? Você poderá desfazer esta ação.'))return;tab='body';libFamily='';libQuery='';$('libSearch').value='';armed='cart-left';selected=null;mode='2d';commit(E.blank(),{fit:true,message:'Escolha a estrutura e clique na prancheta.'})};
$('bodyForm').addEventListener('submit',e=>{e.preventDefault();let b={type:'cart-left',x:+$('bx').value,z:+$('bz').value,y:+$('by').value,material:+$('bm').value,discount:+$('bd').value,gap:state.body?.gap??.9,bottomGap:state.body?.bottomGap??.4},s=E.templateState(pendingBody,b),templ=!!E.def(pendingBody)?.template;armed=null;selected=null;tab=templ?'top':'seam';libFamily='';libQuery='';$('libSearch').value='';$('bodyDialog').close();commit(s,{fit:true,message:templ?'Embalagem montada. Ajuste cada componente.':'Estrutura criada sem colagem. Insira os componentes pela biblioteca.'})});
$('closeDialog').onclick=$('cancelDialog').onclick=()=>$('bodyDialog').close();
for(const k of ['x','z','y','material','gap','bottomGap','discount'])$(k).addEventListener('change',e=>{if(!state.body)return;if(!e.target.checkValidity()||e.target.value===''){e.target.value=state.body[k];notify('Informe uma medida válida.');return}let s=E.clone(state);s.body[k]=+e.target.value;commit(s,{fit:true,message:'Estrutura e componentes recalculados.'})});
function updatePart(key,v){let p=selectedPart();if(!p)return;let s=E.clone(state),a=s.parts.find(a=>a.uid===p.uid);a[key]=v;commit(s,{fit:true,message:'Componente recalculado.'})}
$('align').onchange=e=>updatePart('align',e.target.value);$('partShape').onchange=e=>updatePart('shape',e.target.value);$('partLock').onchange=e=>updatePart('lock',e.target.value);$('partMirror').onchange=e=>updatePart('mirror',e.target.checked);
for(const [id,key] of [['partWidth','width'],['partDepth','depth'],['partTab','tab']])$(id).onchange=e=>{if(!e.target.checkValidity()){renderSidebar();notify('Medida inválida.');return}updatePart(key,e.target.value===''?(key==='tab'?15:null):+e.target.value)};
async function removeBody(){if(!state.body)return;if(!await uiConfirm('Excluir a estrutura e todos os componentes conectados? Você poderá desfazer com Ctrl+Z.'))return;selected=null;armed=null;tab='body';mode='2d';commit(E.blank(),{fit:true,message:'Estrutura excluída. Ctrl+Z para restaurar.'})}
$('removeBody').onclick=removeBody;
$('removePart').onclick=()=>{if(selected==='__body__'){removeBody();return}if(!selected)return;let s=E.clone(state);s.parts=s.parts.filter(p=>p.uid!==selected);selected=null;commit(s,{fit:true,message:'Componente removido.'})};
$('demo').onclick=()=>{let s=E.sample();Object.assign(s.body,{x:100,z:65,y:200,discount:.7});s=E.addPart(s,E.newPart('glue-chamfer',0,{uid:uid()}));s=E.addPart(s,E.newPart('tuck-set-step',0,{uid:uid()}));s=E.addPart(s,E.newPart('crash',0,{uid:uid()}));s.name='Exemplo · Cartucho 100 × 65 × 200';armed=null;selected=null;mode='2d';tab='top';libFamily='';libQuery='';$('libSearch').value='';commit(s,{fit:true,message:'Exemplo montado. Altere X, Z e Y para testar.'});notify('Exemplo montado · tampa com orelhas escalonadas')};
$('undo').onclick=()=>undo(-1);$('redo').onclick=()=>undo(1);$('fit').onclick=()=>{zoom=1;pan={x:0,y:0};renderDrawing()};$('zoomIn').onclick=()=>setZoom(zoom*1.2);$('zoomOut').onclick=()=>setZoom(zoom/1.2);$('dims').onclick=()=>{showDims=!showDims;renderAll()};$('grid').onclick=()=>{showGrid=!showGrid;renderAll()};$('view2d').onclick=()=>setMode('2d');$('view3d').onclick=()=>{if(!state.body){notify('Crie a estrutura primeiro.');return}if(g.invalid){notify('Corrija os avisos de medida antes da prévia 3D.');return}try{sessionStorage.setItem(TRANSFER,JSON.stringify({name:state.name,cut:g.cut,cre:g.cre}));location.href=EDITOR+'?param=3d'}catch{notify('Não foi possível abrir a prévia 3D.')}};$('foldAngle').oninput=()=>{$('angleLabel').textContent=$('foldAngle').value+'°';renderDrawing()};$('rotation').oninput=renderDrawing;
for(const btn of q('[data-tool]'))btn.onclick=()=>{tool=btn.dataset.tool;if(tool==='pan')armed=null;renderAll()};
let drag;
$('drawing').addEventListener('pointerdown',e=>{if(tool!=='pan'&&e.button!==1)return;drag={x:e.clientX,y:e.clientY,p:{...pan},unit:view.w/($('drawing').clientWidth||800)};$('drawing').setPointerCapture(e.pointerId);e.preventDefault()});
$('drawing').addEventListener('pointermove',e=>{if(!drag){if(armed&&state.body&&mode==='2d'&&E.def(armed)?.kind!=='body'&&tool==='select'){placePoint=localPoint(e);drawGhost()}return}pan={x:drag.p.x-(e.clientX-drag.x)*drag.unit,y:drag.p.y-(e.clientY-drag.y)*drag.unit};renderDrawing()});$('drawing').addEventListener('pointerleave',()=>{placePoint=null;placePanel=null;let el=$('placementGhost');if(el)el.innerHTML='';q('.anchor').forEach(n=>n.classList.remove('snapped'));$('magnetStatus').textContent='Aproxime da borda para encaixar'});$('drawing').addEventListener('pointerup',()=>drag=null);$('drawing').addEventListener('pointercancel',()=>drag=null);
$('drawing').addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();setZoom(zoom*(e.deltaY<0?1.12:1/1.12))}},{passive:false});
function download(content,ext,type){let url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=(state.name.replace(/[\\/:*?"<>|]/g,'-')||'faca')+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('exportSvg').onclick=()=>{if(!state.body||g.invalid)return;download(E.svg(state),'svg','image/svg+xml');notify('SVG exportado em milímetros, com corte e vinco.')};
$('exportJson').onclick=()=>{if(!state.body)return;download(JSON.stringify(state,null,2),'json','application/json');notify('Projeto paramétrico exportado.')};
$('saveProject').onclick=async()=>{if(!state.body)return;let name=await uiPrompt('Nome do projeto',state.name);if(name===null)return;let s=E.clone(state);s.name=name.trim()||'Cartucho sem título';commit(s);notify(persist()?'Projeto salvo neste navegador. Exporte JSON para fazer backup.':'Armazenamento indisponível. Exporte JSON para salvar.')};
$('openProject').onclick=()=>$('projectFile').click();$('projectFile').onchange=async e=>{let f=e.target.files[0];e.target.value='';if(!f)return;try{let obj=JSON.parse(await f.text());if(![1,2,3,4].includes(obj.version)||!obj.body)throw Error();let st=E.normalized(obj);armed=null;selected=null;mode='2d';commit(st,{fit:true,message:'Projeto restaurado.'});notify('Projeto paramétrico aberto.')}catch{notify('Arquivo de projeto inválido.')}};
$('sendEditor').onclick=()=>{if(!state.body||g.invalid)return;try{sessionStorage.setItem(TRANSFER,JSON.stringify({name:state.name,cut:g.cut,cre:g.cre}));location.href=EDITOR+'?param=1'}catch{notify('Não foi possível transferir. Use Exportar SVG e importe no editor.')}};
document.addEventListener('keydown',e=>{if(document.activeElement?.matches('input,select,textarea')||$('bodyDialog').open||$('partDialog').open)return;let key=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey;if(ctrl&&key==='z'){e.preventDefault();undo(e.shiftKey?1:-1)}else if(ctrl&&key==='y'){e.preventDefault();undo(1)}else if(ctrl&&key==='0'){e.preventDefault();$('fit').click()}else if(ctrl&&(key==='+'||key==='='||key==='-')){e.preventDefault();setZoom(zoom*(key==='-'?1/1.2:1.2))}else if(ctrl&&key==='s'){e.preventDefault();$('saveProject').click()}else if(key==='delete'&&selected){$('removePart').click()}else if(armed&&key==='h'&&!ctrl&&!$('flipHorizontal').disabled){e.preventDefault();$('flipHorizontal').click()}else if(armed&&key==='v'&&!ctrl&&!$('flipVertical').disabled){e.preventDefault();$('flipVertical').click()}else if(key==='escape'){armed=null;armedPreset=null;placePoint=null;selected=null;renderAll()}});
function openParams(p,editing){
 partDraft=E.clone(p);
 const d=E.def(p.id),seam=d.kind==='seam',tuck=p.id.includes('tuck'),dust=p.id.includes('dust'),crash=E.isCrash(p.id),group=!!d.group;
 $('paramTitle').textContent=d.name;
 $('paramSubtitle').textContent='Conexão: '+(seam?(p.panel===0?'esquerda':'direita'):g.panels[p.panel].name+' · '+(p.side==='top'?'superior':'inferior'))+' · medidas em mm';
 const numField=(key,label,min,max,step=.1,auto='Automático')=>'<label>'+label+'<input data-param="'+key+'" type="number" step="'+step+'" min="'+min+'" max="'+max+'" placeholder="'+esc(auto)+'" '+(p[key]==null?'':'value="'+p[key]+'"')+'></label>';
 const select=(key,label,opts)=>'<label>'+label+'<select data-param="'+key+'">'+opts.map(([value,label])=>'<option value="'+value+'" '+(p[key]===value?'selected':'')+'>'+label+'</option>').join('')+'</select></label>';
 const section=t=>'<div class="param-section">'+t+'</div>';
 const panel=g.panels[p.panel],spec=seam?null:E.spec(p,panel,state.body),previewG=E.generate(E.addPart(state,p)),autoDepth=previewG.flaps.find(f=>f.uid===p.uid)?.depth??state.body.z*2/3;let h=section('Dimensões da peça');
 if(!group)h+=numField('width',seam?'Largura da colagem':'Largura',2,1200)+select('align','Referência',[['start','Canto inicial'],['center','Centro'],['end','Canto final']]);
 h+=numField('depth',seam?'Altura da colagem':crash?'Profundidade principal':'Profundidade',2,1200,.1,'Auto · '+fmt(seam?state.body.y:crash?autoDepth:spec.h)+' mm');
 if(tuck)h+=numField('lidGap','Desconto da tampa',-5,20)+numField('tab','Aba de segurança',3,100)+select('shape','Formato',[['redondo','Cantos arredondados'],['chanfro','Chanfrado'],['reta','Reto']])+select('lock','Tipo de trava',[['friccao','Fricção'],['gancho','Gancho em L'],['nenhuma','Sem trava']]);
 if(E.isTuckSet(p.id)||dust){
  h+=section('Orelhas e encaixe')+select('dustStyle','Perfil da orelha',[[null,'Legado'],['step','Escalonada'],['slant','Inclinação simples'],['double','Chanfrada dupla'],['rect','Retangular'],['round','Arredondada'],['trapezoid','Trapezoidal'],['curve','Curva lateral'],['hook','Com entalhe'],['short','Curta chanfrada']])+numField('bevel','Largura do chanfro',0,1200)+numField('stepHeight','Altura do degrau',0,1200)+numField('radius','Raio do canto',0,300)+numField('dustDepth','Profundidade das orelhas',2,1200)+numField('ear','Comprimento da trava',0,100)+numField('lockGap','Folga do recorte',0,10)+'<label>Recorte calculado<output id="linkedLock"></output></label>';
 }
 if(tuck||dust)h+='<label class="wide"><span>Espelhar horizontalmente</span><input data-param="mirror" type="checkbox" '+(p.mirror?'checked':'')+'></label>';
 if(seam&&!['glue-straight','glue-round'].includes(p.id))h+=section('Ângulos de colagem')+numField('angleTop','Ângulo superior (°)',15,90)+numField('angleBottom','Ângulo inferior (°)',15,90);
 if(p.id.includes('flat'))h+=section('Perfil da aba')+select('flatStyle','Formato',[[null,'Legado'],['straight','Reta'],['chamfer','Chanfrada'],['rounded','Curva'],['taper','Trapezoidal'],['finger','Recorte de dedo']])+numField('bevel','Chanfro',0,1200)+numField('radius','Raio do canto',0,300);
 if(E.isManual(p.id))h+=section('Trava manual')+numField('lockWidth','Proporção da lingueta (0,2–0,6)',.2,.6,.01);
 if(crash)h+=section('Geometria do fundo')+numField('wingDepth','Profundidade lateral',2,1200)+numField('notch','Recorte de junção',.3,30)+'<p class="small-note wide">Vincos diagonais recalculados com o contorno; teste o fechamento físico.</p>';
 $('paramFields').innerHTML=h;
 $('partDialog').showModal();renderParamPreview();
}
function prospective(){if(!partDraft)return state;return E.addPart(state,partDraft)}
function renderParamPreview(){
 if(!partDraft)return;
 const st=prospective(),gg=E.generate(st),d=E.def(partDraft.id),p=partDraft,b=st.body;
 const others=E.clone(state);others.parts=others.parts.filter(q=>q.uid!==p.uid&&(q.side!==p.side||(p.side!=='seam'&&!E.slots(q).some(i=>E.slots(p).includes(i)))));
 const base=E.generate(others),diff=diffGeometry(base,gg),flaps=gg.flaps.filter(f=>f.uid===p.uid),seams=gg.seams.filter(f=>f.uid===p.uid);
 const polys=[...flaps,...seams].map(f=>f.poly),points=polys.flat();
 let xs=points.map(v=>v[0]),ys=points.map(v=>v[1]);
 const pa=gg.panels[p.panel];
 if(!points.length){xs=[pa.x,pa.x+pa.w];ys=[0,b.y]}
 let x=Math.min(...xs),y=Math.min(...ys),w=Math.max(1,Math.max(...xs)-x),h=Math.max(1,Math.max(...ys)-y);
 const m=Math.max(w,h)*.14+6,f=Math.max(w,h)*.034;
 const pv=$('componentDrawing');pv.setAttribute('viewBox',[x-m,y-m,w+2*m,h+2*m].join(' '));
 const line=(p,col,dash='')=>'<polyline points="'+pointString(p)+'" fill="none" stroke="'+col+'" '+dash+' vector-effect="non-scaling-stroke" stroke-width="1.3"/>';
 const cut=diff.cut.length?diff.cut:polys;
 const dimY=y+h+m*.38,dimX=x+w+m*.40;
 pv.innerHTML=cut.map(p=>line(p,'#dc3347')).join('')+diff.cre.map(p=>line(p,'#0d9971','stroke-dasharray="5 3"')).join('')+
 '<path d="M'+x+' '+dimY+'H'+(x+w)+'M'+x+' '+(dimY-f/3)+'v'+f*.66+'M'+(x+w)+' '+(dimY-f/3)+'v'+f*.66+'M'+dimX+' '+y+'V'+(y+h)+'M'+(dimX-f/3)+' '+y+'h'+f*.66+'M'+(dimX-f/3)+' '+(y+h)+'h'+f*.66+'" stroke="#748d90" fill="none" vector-effect="non-scaling-stroke"/><text x="'+(x+w/2)+'" y="'+(dimY+f*1.05)+'" text-anchor="middle" font-size="'+f+'" class="annotation">'+fmt(w)+' mm</text><text transform="translate('+(dimX+f*.8)+' '+(y+h/2)+') rotate(90)" text-anchor="middle" font-size="'+f+'" class="annotation">'+fmt(h)+' mm</text>';
 let linked=$('linkedLock');if(linked)linked.textContent=p.ear==null?'Automático':fmt(p.ear+p.lockGap)+' mm';
 $('componentCalc').textContent=d.kind==='seam'?'Colagem independente · '+fmt(seams[0]?.w||0)+' × '+fmt(seams[0]?.depth||0)+' mm':E.isCrash(p.id)?'Fundo composto por quatro abas · atualização conjunta': 'Painel '+pa.name+' · largura '+fmt(pa.w)+' mm'+(p.lidGap!=null?' · profundidade nominal da tampa '+fmt(pa.other-p.lidGap)+' mm':'');
 $('componentWarning').hidden=!gg.invalid&&p.id!=='crash-cover';$('componentWarning').textContent=gg.invalid?gg.warnings.join(' '):p.id==='crash-cover'?'Protótipo experimental: valide cobertura, dobras e colagem em amostra física.':'';$('applyParam').disabled=gg.invalid;
}
$('paramFields').addEventListener('input',e=>{
 let k=e.target.dataset.param;if(!k||!partDraft)return;
 if(e.target.type==='number'&&!e.target.checkValidity())return;
 partDraft[k]=e.target.type==='checkbox'?e.target.checked:e.target.type==='number'?(e.target.value===''?null:+e.target.value):(e.target.value==='null'?null:e.target.value);
 renderParamPreview()
});
$('closeParam').onclick=$('cancelParam').onclick=()=>$('partDialog').close();
$('partDialog').addEventListener('close',()=>{partDraft=null});
$('partForm').addEventListener('submit',e=>{
 e.preventDefault();if(!partDraft)return;
 const st=prospective();if(E.generate(st).invalid)return;
 selected=partDraft.uid;const name=E.def(partDraft.id).name;
 armed=null;armedPreset=null;placePoint=null;partDraft=null;$('partDialog').close();
 commit(st,{fit:true,message:name+' · parâmetros aplicados.'});notify('Componente atualizado.')
});
new ResizeObserver(renderDrawing).observe($('canvas'));renderAll();

for(const [form,btn] of [['bodyForm','createBodyBtn'],['partForm','applyParam']]){
 const f=$(form),b=$(btn);b.type='button';
 const enviar=()=>{if(b.disabled||!f.reportValidity())return;f.dispatchEvent(new Event('submit',{cancelable:true}))};
 b.addEventListener('click',enviar);
 f.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();enviar()}});
}

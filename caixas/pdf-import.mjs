/* Importação de traços técnicos de PDF. Não renderiza imagem nem executa scripts do documento. */
import {getDocument, GlobalWorkerOptions, OPS, AnnotationMode} from './vendor/pdfjs/pdf.min.mjs';
GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
const MM=25.4/72;
const identity=[1,0,0,1,0,0];
const multiply=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
const apply=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const distanceLine=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy;if(!d)return dist(p,a);const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/d));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t);};
function flatten(a,b,c,d,out,depth=0){
 if(depth>=15||(distanceLine(b,a,d)<=0.02&&distanceLine(c,a,d)<=0.02)){out.push(d);return;}
 const ab=mid(a,b),bc=mid(b,c),cd=mid(c,d),abc=mid(ab,bc),bcd=mid(bc,cd),m=mid(abc,bcd);
 flatten(a,ab,abc,m,out,depth+1);flatten(m,bcd,cd,d,out,depth+1);
}
function pathsFromDrawOps(buf, matrix){
 const paths=[];let current=null, last=null;
 const point=(x,y)=>apply(matrix,x,y);
 const finish=()=>{if(current&&current.length>1&&current.some(p=>dist(p,current[0])>0.0001))paths.push(current);current=null;};
 for(let i=0;i<buf.length;){
  const kind=buf[i++];
  if(kind===0){finish();last=point(buf[i++],buf[i++]);current=[last];}
  else if(kind===1){const p=point(buf[i++],buf[i++]);if(!current)current=last?[last]:[p];current.push(p);last=p;}
  else if(kind===2||kind===3){
   const b=point(buf[i++],buf[i++]);let c=point(buf[i++],buf[i++]),d;
   if(kind===2)d=point(buf[i++],buf[i++]);else{d=c;c=[d[0]+(b[0]-d[0])*2/3,d[1]+(b[1]-d[1])*2/3];}
   if(current&&last){const b2=kind===3?[last[0]+(b[0]-last[0])*2/3,last[1]+(b[1]-last[1])*2/3]:b;flatten(last,b2,c,d,current);}last=d;
  }else if(kind===4){if(current&&current.length){const start=current[0];if(dist(last,start)>0.0001)current.push(start);last=start;finish();}}
  else throw Error('Formato de caminho vetorial não reconhecido nesta versão do leitor.');
 }
 finish();return paths.filter(p=>p.every(q=>q.every(Number.isFinite)));
}
function colorHex(c){return typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)?c.toLowerCase():'#000000';}
function suggestion(hex,dashed,filled){
 const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
 if(Math.min(r,g,b)>230)return 'skip';
 if(filled)return 'skip';
 if(g>r+25&&g>b+15)return 'v';
 if(b>r+35&&g>r+25)return 'm';
 if(r>g+25&&b>g+25)return 's';
 if(r>g+30&&r>b+20)return 'c';
 if(dashed)return 'v';
 return 'c';
}
const strokeOps=new Set([OPS.stroke,OPS.closeStroke,OPS.fillStroke,OPS.eoFillStroke,OPS.closeFillStroke,OPS.closeEOFillStroke]);
const fillOnly=new Set([OPS.fill,OPS.eoFill]);
/** Recebe um operator list do PDF.js fixado na versão 5.6.205. */
export function extractVectors(operatorList,viewport){
 let state={matrix:identity,stroke:'#000000',fill:'#000000',dash:false,alpha:1,fillAlpha:1,pattern:false,fillPattern:false},stack=[];
 const groups=new Map(),fills=new Map(),warnings=new Set();
 let images=0,totalPaths=0,totalPoints=0,annotationDepth=0;
 function record(target,buf,filled){
  if(!buf?.length||annotationDepth||(!filled&&state.alpha<=0)||(filled&&state.fillAlpha<=0))return;
  if(filled?state.fillPattern:state.pattern){warnings.add('Padrões de preenchimento/traço complexos foram ignorados.');return;}
  const color=colorHex(filled?state.fill:state.stroke),dashed=!filled&&state.dash;
  const mat=multiply(viewport.transform,state.matrix).map(v=>v*MM);
  const ps=pathsFromDrawOps(buf,mat);
  totalPaths+=ps.length;for(const p of ps)totalPoints+=p.length;
  if(totalPaths>40000||totalPoints>500000)throw Error('PDF muito complexo. Exporte somente a faca ou uma página mais simples.');
  const key=color+'|'+dashed;
  if(!target.has(key))target.set(key,{color,dashed,filled,operation:suggestion(color,dashed,filled),paths:[]});
  target.get(key).paths.push(...ps);
 }
 const save=()=>stack.push({...state,matrix:[...state.matrix]});
 const restore=()=>{if(stack.length)state=stack.pop();};
 const {fnArray,argsArray}=operatorList;
 for(let i=0;i<fnArray.length;i++){
  const op=fnArray[i],a=argsArray[i]||[];
  if(op===OPS.save||op===OPS.beginGroup)save();
  else if(op===OPS.restore||op===OPS.endGroup)restore();
  else if(op===OPS.paintFormXObjectBegin){save();if(a[0])state.matrix=multiply(state.matrix,a[0]);}
  else if(op===OPS.paintFormXObjectEnd)restore();
  else if(op===OPS.transform)state.matrix=multiply(state.matrix,a);
  else if(op===OPS.setStrokeRGBColor){state.stroke=colorHex(a[0]);state.pattern=false;}
  else if(op===OPS.setFillRGBColor){state.fill=colorHex(a[0]);state.fillPattern=false;}
  else if(op===OPS.setStrokeColorN||op===OPS.setStrokeTransparent)state.pattern=true;
  else if(op===OPS.setFillColorN||op===OPS.setFillTransparent)state.fillPattern=true;
  else if(op===OPS.setDash)state.dash=!!a[0]?.some(x=>x>0);
  else if(op===OPS.setGState){for(const [k,v] of a[0]||[]){if(k==='CA')state.alpha=v;else if(k==='ca')state.fillAlpha=v;else if(k==='D')state.dash=!!v[0]?.some(x=>x>0);}}
  else if(op===OPS.constructPath){const [paint,data]=a;if(strokeOps.has(paint))record(groups,data?.[0],false);else if(fillOnly.has(paint))record(fills,data?.[0],true);}
  else if(op===OPS.clip||op===OPS.eoClip)warnings.add('Máscaras de recorte não são reproduzidas; revise os contornos.');
  else if(op===OPS.beginMarkedContentProps&&a[0]==='OC')warnings.add('Confira as camadas opcionais do PDF; a classificação utiliza a cor do traço.');
  else if(op===OPS.beginAnnotation)annotationDepth++;
  else if(op===OPS.endAnnotation)annotationDepth=Math.max(0,annotationDepth-1);
  else if([OPS.paintImageMaskXObject,OPS.paintImageMaskXObjectGroup,OPS.paintImageXObject,OPS.paintInlineImageXObject,OPS.paintInlineImageXObjectGroup,OPS.paintImageXObjectRepeat,OPS.paintImageMaskXObjectRepeat,OPS.paintSolidColorImageMask].includes(op))images++;
 }
 const nonempty=g=>[...g.values()].filter(v=>v.paths.length);
 const strokes=nonempty(groups),filled=nonempty(fills);
 if(images)warnings.add('Imagens rasterizadas não foram importadas.');
 if(strokes.length&&filled.length)warnings.add('Áreas preenchidas sem contorno foram ignoradas (arte e fundos).');
 if(!strokes.length&&filled.length)warnings.add('Só encontrei formas preenchidas. Selecione conscientemente os contornos que deseja importar.');
 return {groups:strokes.length?strokes:filled,images,warnings:[...warnings],width:viewport.width*MM,height:viewport.height*MM};
}

export async function readPdfVectors(data,choosePage=async()=>1){
 if(data.byteLength>50*1024*1024)throw Error('O limite de importação é 50 MB. Exporte apenas as páginas necessárias.');
 const task=getDocument({data:new Uint8Array(data),isEvalSupported:false,useWasm:false,disableFontFace:true,standardFontDataUrl:new URL('./vendor/pdfjs/standard_fonts/',import.meta.url).href,verbosity:0});
 try{
  const doc=await task.promise;
  const pageNumber=doc.numPages>1?await choosePage(doc.numPages):1;
  if(pageNumber==null)return null;
  if(!Number.isInteger(pageNumber)||pageNumber<1||pageNumber>doc.numPages)throw Error('Número de página inválido.');
  const page=await doc.getPage(pageNumber);
  const result=extractVectors(await page.getOperatorList({annotationMode:AnnotationMode.DISABLE}),page.getViewport({scale:1}));
  return {...result,pageNumber,numPages:doc.numPages};
 }catch(e){
  if(e?.name==='PasswordException')throw Error('O PDF está protegido por senha. Abra e salve uma cópia desbloqueada antes de importar.');
  throw e;
 }finally{await task.destroy().catch(()=>{});}
}

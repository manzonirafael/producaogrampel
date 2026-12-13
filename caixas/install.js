'use strict';
(()=>{
 let promptEvent=null,installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 let status='Preparando arquivos offline…',ready=false,reg=null,cacheSeq=0;
 const link=new URL('./',location.href);link.search='';link.hash='';
 const icon='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></svg>';
 const shareIcon='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 11 6-4M9 13l6 4"/></svg>';
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;update()});
 window.addEventListener('appinstalled',()=>{installed=true;promptEvent=null;update()});
 function update(){
  const b=document.getElementById('betaInstall');if(b){b.innerHTML=icon+'<span>'+(installed?'App instalado':'Instalar aplicativo')+'</span>';b.title=installed?'Informações sobre a instalação':'Instalar aplicativo';b.setAttribute('aria-label',b.title)}
  const el=document.getElementById('betaStatus');if(el){el.dataset.ok=ready?'yes':'no';el.querySelector('span').textContent=status}
  const action=document.getElementById('betaPrompt');if(action){action.hidden=installed;action.disabled=!promptEvent;action.textContent=promptEvent?'Instalar agora':'Instalação automática indisponível'}
 }
 function checkCache(){
  const seq=++cacheSeq;
  const report=(ok,msg)=>{if(seq!==cacheSeq)return;ready=ok;status=msg;update()};
  if(location.protocol==='file:'){report(false,'Versão portátil: abra por HTTP local para instalar e preparar o cache offline.');return}
  if(!window.isSecureContext||!navigator.serviceWorker){report(false,'Modo offline indisponível neste contexto. Abra o endereço diretamente no Chrome ou Edge.');return}
  const timeout=setTimeout(()=>report(false,'Ainda não consegui confirmar os arquivos offline. Reabra com internet e tente novamente.'),6500);
  navigator.serviceWorker.ready.then(r=>{if(seq!==cacheSeq){clearTimeout(timeout);return}reg=r;const worker=r.active;if(!worker){clearTimeout(timeout);report(false,'O serviço offline ainda não está ativo.');return}
   const channel=new MessageChannel();channel.port1.onmessage=e=>{clearTimeout(timeout);channel.port1.close();const ok=e.data?.ok===true;report(ok,ok?'Arquivos offline preparados neste navegador.':'Arquivos ainda não preparados. Mantenha a página aberta com internet.')};
   worker.postMessage({type:'BETACACHE_STATUS'},[channel.port2]);
  }).catch(()=>{clearTimeout(timeout);report(false,'Não foi possível confirmar o cache offline.')})
 }
 async function promptInstall(){
  const p=promptEvent;if(!p||installed){show('install');return}
  promptEvent=null;update();
  try{await p.prompt();const choice=await p.userChoice;status=choice.outcome==='accepted'?'Solicitação de instalação aceita pelo navegador.':'Instalação cancelada. Você pode usar o menu do navegador.';}
  catch{status='O navegador não abriu a instalação. Use o menu do navegador.';}
  show('install');update();
 }
 function instruction(){
  const ua=navigator.userAgent,android=/Android/i.test(ua),ios=/iPhone|iPad|iPod/i.test(ua);
  if(installed)return '<h3>O aplicativo já está aberto no modo instalado.</h3><p>Ele pode ser iniciado pelo ícone do seu dispositivo.</p>';
  if(location.protocol==='file:')return '<h3>Versão portátil do computador</h3><p>Extraia todo o ZIP para uma pasta e abra index.html no Chrome ou Edge. Não é necessário instalar nem acessar a internet.</p>';
  if(android)return '<h3>Android · Chrome</h3><ol><li>Abra o endereço no Chrome, fora do navegador interno de mensagens.</li><li>Toque no menu ⋮.</li><li>Escolha <b>Instalar aplicativo</b> ou <b>Adicionar à tela inicial</b>.</li></ol>';
  if(ios)return '<h3>iPhone / iPad · Safari</h3><ol><li>Abra no Safari.</li><li>Toque em Compartilhar.</li><li>Escolha Adicionar à Tela de Início.</li></ol>';
  return '<h3>Windows / desktop · Chrome ou Edge</h3><ol><li>Abra este endereço no Chrome ou Edge atualizado.</li><li>Use o botão de instalação quando disponível, ou o ícone de instalação na barra de endereços.</li><li>No Chrome, abra ⋮ → Transmitir, salvar e compartilhar → Instalar página como aplicativo (o texto pode variar). No Edge, abra ⋯ → Aplicativos → Instalar este site como aplicativo.</li></ol>';
 }
 let dlg;
 function show(kind){
  if(!dlg){dlg=document.createElement('dialog');dlg.className='beta-dialog';document.body.append(dlg)}
  if(kind==='share'){
   dlg.innerHTML='<h2>Compartilhar versão beta</h2><p>Envie o endereço apenas aos seus testadores. O acesso depende da autorização do proprietário. Cada pessoa salva seus próprios projetos no dispositivo.</p><input id="betaUrl" readonly aria-label="Link do aplicativo"><div class="beta-flex"><button class="beta-install" id="betaCopy">Copiar link</button><button class="beta-share" id="betaNative">Compartilhar</button><button class="beta-share beta-close" id="betaClose">Fechar</button></div><p class="beta-note" id="betaShareMsg" role="status"></p>';
   dlg.querySelector('#betaUrl').value=link.href;dlg.querySelector('#betaClose').onclick=()=>dlg.close();dlg.querySelector('#betaNative').hidden=!navigator.share;dlg.querySelector('#betaNative').onclick=()=>navigator.share({title:'MANHUB VECTOR — Beta',url:link.href}).catch(()=>{});dlg.querySelector('#betaCopy').onclick=async()=>{try{await navigator.clipboard.writeText(link.href);dlg.querySelector('#betaShareMsg').textContent='Link copiado.'}catch{dlg.querySelector('#betaUrl').select();dlg.querySelector('#betaShareMsg').textContent='Selecione e copie o endereço.'}};
  }else{
   dlg.innerHTML='<h2>Instalar MANHUB VECTOR</h2><p>Versão beta · aplicativo web instalável (PWA), sem APK ou instalador EXE. A interface abre em uma janela própria e os projetos ficam neste dispositivo.</p><div class="beta-status" id="betaStatus" role="status"><i></i><span></span></div>'+instruction()+'<p><b>Teste offline:</b> prepare os arquivos com internet, exporte um backup JSON e depois desligue a conexão e reabra o aplicativo instalado. Se a autenticação bloquear a reabertura, conecte novamente.</p><div class="beta-flex"><button class="beta-install" id="betaPrompt">Instalar agora</button><a class="beta-share" id="betaOpen" target="_blank" rel="noopener">Abrir em nova janela</a><button class="beta-share" id="betaRefresh">Verificar arquivos offline</button><button class="beta-share beta-close" id="betaClose">Fechar</button></div><p class="beta-note">A disponibilidade da instalação depende do navegador, do aparelho e das políticas de acesso. Limpar os dados do navegador também remove os projetos locais.</p>';
   dlg.querySelector('#betaClose').onclick=()=>dlg.close();dlg.querySelector('#betaRefresh').onclick=checkCache;dlg.querySelector('#betaOpen').href=link.href;dlg.querySelector('#betaPrompt').onclick=promptInstall;update();checkCache();
  }if(!dlg.open)dlg.showModal();
 }
 function init(){
  const h=document.querySelector('header');if(!h)return;const nav=document.createElement('div');nav.className='beta-actions';nav.innerHTML='<span class="beta-label">BETA</span><button class="beta-install" id="betaInstall" title="Instalar aplicativo">'+icon+'<span>Instalar aplicativo</span></button><button class="beta-share" id="betaShare" title="Compartilhar" aria-label="Compartilhar">'+shareIcon+'<span>Compartilhar</span></button>';const target=h.querySelector('.hexp')||h.firstElementChild?.nextElementSibling;h.insertBefore(nav,target||null);nav.querySelector('#betaInstall').onclick=()=>promptEvent&&!installed?promptInstall():show('install');nav.querySelector('#betaShare').onclick=()=>show('share');update();
  if(location.protocol==='file:'){status='Versão portátil local: instalação PWA exige um servidor HTTP local.';ready=false;update();return}
  if('serviceWorker'in navigator){navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{reg=r;checkCache()}).catch(e=>{status='Não foi possível registrar o serviço offline ('+(e.name||'erro')+'). Abra o site em uma janela própria do Chrome ou Edge.';update()});navigator.serviceWorker.addEventListener('controllerchange',checkCache)}else{status='Modo offline indisponível neste navegador.';update()}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

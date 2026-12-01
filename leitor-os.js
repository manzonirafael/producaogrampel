/* =====================================================================
   Leitor de O.S. do Zênite (PDF gerado pelo próprio Zênite – "ZSLPDF")
   Lê o PDF da Ordem de Serviço e devolve só o que o sistema precisa.
   Funciona no navegador e no Node (mesmo arquivo).
   ===================================================================== */
(function (raiz) {
  'use strict';

  // Caracteres especiais da codificação WinAnsi (0x80–0x9F)
  const WINANSI = {0x80:'€',0x82:'‚',0x83:'ƒ',0x84:'„',0x85:'…',0x86:'†',0x87:'‡',0x88:'ˆ',0x89:'‰',0x8A:'Š',0x8B:'‹',0x8C:'Œ',0x8E:'Ž',
    0x91:'‘',0x92:'’',0x93:'“',0x94:'”',0x95:'•',0x96:'–',0x97:'—',0x98:'˜',0x99:'™',0x9A:'š',0x9B:'›',0x9C:'œ',0x9E:'ž',0x9F:'Ÿ'};
  const decodificar = bytes => { let s = ''; for (const b of bytes) s += WINANSI[b] || String.fromCharCode(b); return s; };

  async function descompactar(bytes) {
    if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador não consegue ler PDFs compactados.');
    const ds = new DecompressionStream('deflate');
    const resp = new Response(new Blob([bytes]).stream().pipeThrough(ds));
    return new Uint8Array(await resp.arrayBuffer());
  }

  // Lê os trechos de texto do PDF com a posição (x, y) de cada um
  async function extrairItens(buffer) {
    const dados = new Uint8Array(buffer);
    let bin = ''; for (let i = 0; i < dados.length; i += 8192) bin += String.fromCharCode.apply(null, dados.subarray(i, i + 8192));
    if (!bin.startsWith('%PDF')) throw new Error('O arquivo escolhido não é um PDF.');
    const itens = [];
    const re = /(^|[^d])stream\r?\n/g; let m;   // "stream", mas não "endstream"
    while ((m = re.exec(bin))) {
      const ini = m.index + m[0].length;
      const dict = bin.slice(Math.max(0, bin.lastIndexOf('obj', m.index)), m.index);
      const len = (dict.match(/\/Length\s+(\d+)(?!\s+\d+\s+R)/) || [])[1];
      let fim = len ? ini + Number(len) : -1;
      if (fim < 0 || fim > bin.length || bin.indexOf('endstream', fim) - fim > 4) fim = bin.indexOf('endstream', ini);
      if (fim < 0) break;
      re.lastIndex = fim + 9;
      if (/\/Subtype\s*\/Image/.test(dict)) continue;
      const filtros = (dict.match(/\/Filter\s*(\[[^\]]*\]|\/\w+)/) || ['', ''])[1].match(/\/\w+/g) || [];
      if (filtros.some(f => f !== '/FlateDecode')) continue;     // imagens e outros formatos
      let conteudo = dados.subarray(ini, fim);
      if (filtros.includes('/FlateDecode')) { try { conteudo = await descompactar(conteudo); } catch (e) { continue; } }
      lerConteudo(conteudo, itens);
    }
    return itens;
  }

  function lerConteudo(b, itens) {
    const n = b.length; let i = 0; const pilha = [];
    let lx = 0, ly = 0, TL = 0, dentro = false;
    const ehEspaco = c => c === 32 || c === 10 || c === 13 || c === 9 || c === 12 || c === 0;
    const ehDelim = c => ehEspaco(c) || c === 40 || c === 41 || c === 60 || c === 62 || c === 91 || c === 93 || c === 123 || c === 125 || c === 47 || c === 37;
    const lerString = () => { // (...)
      const out = []; let nivel = 1; i++;
      while (i < n && nivel > 0) {
        const c = b[i];
        if (c === 92) { // barra invertida
          const d = b[i + 1];
          const esc = {110:10, 114:13, 116:9, 98:8, 102:12, 40:40, 41:41, 92:92}[d];
          if (esc !== undefined) { out.push(esc); i += 2; continue; }
          if (d >= 48 && d <= 55) { let k = 0, v = 0; i++; while (k < 3 && b[i] >= 48 && b[i] <= 55) { v = v * 8 + (b[i] - 48); i++; k++; } out.push(v & 255); continue; }
          i += 2; continue;
        }
        if (c === 40) nivel++;
        if (c === 41) { nivel--; if (nivel === 0) { i++; break; } }
        out.push(c); i++;
      }
      return decodificar(out);
    };
    const add = s => { if (dentro && s && s.trim()) itens.push({str: s.replace(/\s+$/,''), x: lx, y: ly}); };
    while (i < n) {
      const c = b[i];
      if (ehEspaco(c)) { i++; continue; }
      if (c === 37) { while (i < n && b[i] !== 10 && b[i] !== 13) i++; continue; } // comentário
      if (c === 40) { pilha.push(lerString()); continue; }
      if (c === 91) { pilha.push('['); i++; continue; }
      if (c === 93) { const arr = []; while (pilha.length && pilha[pilha.length - 1] !== '[') arr.unshift(pilha.pop()); pilha.pop(); pilha.push(arr); i++; continue; }
      if (c === 60 && b[i + 1] === 60) { i += 2; continue; }
      if (c === 62 && b[i + 1] === 62) { i += 2; continue; }
      if (c === 60) { let j = i + 1, h = ''; while (j < n && b[j] !== 62) { h += String.fromCharCode(b[j]); j++; } i = j + 1; h = h.replace(/\s/g, ''); const bs = []; for (let k = 0; k < h.length; k += 2) bs.push(parseInt(h.substr(k, 2).padEnd(2, '0'), 16)); pilha.push(decodificar(bs)); continue; }
      if (c === 47) { let j = i + 1; while (j < n && !ehDelim(b[j])) j++; pilha.push('/' + String.fromCharCode.apply(null, b.subarray(i + 1, j))); i = j; continue; }
      // número ou operador
      let j = i; while (j < n && !ehDelim(b[j])) j++;
      if (j === i) { i++; continue; }
      const tok = String.fromCharCode.apply(null, b.subarray(i, j)); i = j;
      if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(tok)) { pilha.push(parseFloat(tok)); continue; }
      const num = k => Number(pilha[pilha.length - k]);
      switch (tok) {
        case 'BT': dentro = true; lx = 0; ly = 0; break;
        case 'ET': dentro = false; break;
        case 'TL': TL = num(1); break;
        case 'Td': lx += num(2); ly += num(1); break;
        case 'TD': TL = -num(1); lx += num(2); ly += num(1); break;
        case 'Tm': lx = num(2); ly = num(1); break;
        case 'T*': ly -= TL; break;
        case 'Tj': add(String(pilha[pilha.length - 1] || '')); break;
        case 'TJ': { const a = pilha[pilha.length - 1]; if (Array.isArray(a)) add(a.filter(v => typeof v === 'string').join('')); break; }
        case "'": ly -= TL; add(String(pilha[pilha.length - 1] || '')); break;
        case '"': ly -= TL; add(String(pilha[pilha.length - 1] || '')); break;
        case 'BI': { const k = bIndex(b, i, 'EI'); i = k < 0 ? n : k + 2; break; } // imagem embutida
      }
      pilha.length = 0;
    }
  }
  function bIndex(b, de, txt) { outer: for (let k = de; k < b.length - txt.length; k++) { for (let t = 0; t < txt.length; t++) if (b[k + t] !== txt.charCodeAt(t)) continue outer; return k; } return -1; }

  /* ---------------- Interpretação da O.S. ---------------- */
  const limpa = s => String(s || '').replace(/\s+/g, ' ').trim();
  const sem = s => limpa(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  function interpretar(itens) {
    if (!itens.length) throw new Error('Não encontrei texto neste PDF.');
    const porY = [...itens].sort((a, b) => b.y - a.y || a.x - b.x);
    const achar = (re, de = porY) => de.find(it => re.test(it.str));
    const r = {os:'', cliente:'', razaoSocial:'', material:'', quantidade:'', prazo:'', impressoras:[], etapas:[], obs:'', vendedor:''};

    const itOS = achar(/ORDEM DE SERVI[ÇC]O\s*:?\s*\d+/i);
    if (!itOS) throw new Error('Este PDF não parece ser uma Ordem de Serviço do Zênite.');
    r.os = itOS.str.match(/(\d+)\s*$/)[1];

    // Cliente (nome fantasia: no topo, à esquerda) e razão social (campo "Cliente")
    const topo = porY.filter(it => it.y > itOS.y + 5 && it.x < 250 && !/grampel|p[áa]g\s*:/i.test(it.str));
    if (topo.length) r.cliente = limpa(topo[0].str);
    const rotCli = achar(/^Cliente$/i);
    if (rotCli) {
      const val = porY.find(it => Math.abs(it.y - rotCli.y) < 2 && it.x > rotCli.x + 5 && it.x < 300);
      if (val) r.razaoSocial = limpa(val.str.replace(/^:\s*/, '').replace(/^\d+\s*-\s*/, ''));
    }
    if (!r.cliente) r.cliente = r.razaoSocial;
    const rotVend = achar(/^Vendedor$/i);
    if (rotVend) { const v = porY.find(it => Math.abs(it.y - rotVend.y) < 2 && it.x > rotVend.x + 5 && it.x < 300); if (v) r.vendedor = limpa(v.str.replace(/^:\s*/, '').replace(/\s*-\s*\(.*$/, '')); }

    // Previsão de entrega
    const itPrazo = achar(/Previs[ãa]o de entrega/i);
    if (itPrazo) { const d = itPrazo.str.match(/(\d{2})\/(\d{2})\/(\d{4})/); if (d) r.prazo = `${d[3]}-${d[2]}-${d[1]}`; }

    // Linha do produto: "1.000 Impressos Gerais - Calendario Mesa 2027"
    const limiteCli = rotCli ? rotCli.y : itOS.y - 40;
    const itProd = porY.find(it => it.y < itOS.y - 2 && it.y > limiteCli + 2 && it.x < 250 && /^[\d.,]+\s+\S/.test(it.str));
    if (itProd) {
      const mm = itProd.str.match(/^([\d.,]+)\s+(.+)$/);
      r.quantidade = mm[1]; r.material = limpa(mm[2]).replace(/\s*\($/, '');
      if ((r.material.match(/\(/g) || []).length > (r.material.match(/\)/g) || []).length) r.material += ')';
    }

    // Observações gerais (caixa à direita, até o início dos planos)
    const rotObs = achar(/Observa[çc][õo]es gerais/i);
    const rotPlano = achar(/^Plano\s*#\s*1/i);
    if (rotObs) {
      const baixo = rotPlano ? rotPlano.y + 2 : rotObs.y - 120;
      const linhas = porY.filter(it => it.x >= rotObs.x - 3 && it.y < rotObs.y - 1 && it.y > baixo).map(it => limpa(it.str)).filter(Boolean);
      const vistas = new Set(); r.obs = linhas.filter(l => { const k = sem(l); if (vistas.has(k)) return false; vistas.add(k); return true; }).join('\n');
    }

    // Impressoras (valor logo abaixo do rótulo "Impressora" de cada plano)
    porY.filter(it => /^Impressora$/i.test(limpa(it.str))).forEach(rot => {
      const val = porY.filter(it => it.y < rot.y - 2 && it.y > rot.y - 16 && Math.abs(it.x - rot.x) < 6).sort((a, b) => b.y - a.y)[0];
      if (val && !r.impressoras.includes(limpa(val.str))) r.impressoras.push(limpa(val.str));
    });

    // Etapas: Pré-impressão, Impressão e Acabamento, na ordem em que aparecem
    const secoes = porY.filter(it => /^Etapas\s+(Pr[ée]-?impress[ãa]o|Impress[ãa]o|Acabamento)/i.test(limpa(it.str)));
    const fimEtapas = achar(/Especifica[çc][õo]es t[ée]cnicas|Materiais para OS/i);
    secoes.forEach((sec, k) => {
      const prox = secoes[k + 1] ? secoes[k + 1].y : (fimEtapas ? fimEtapas.y : -1e9);
      const linhas = porY.filter(it => it.y < sec.y - 2 && it.y > prox + 2 && Math.abs(it.x - sec.x) < 8);
      const tipo = /acabamento/i.test(sec.str) ? 'acabamento' : (/pr[ée]-?\s*impress/i.test(sec.str) ? 'pre' : 'impressao');
      if (tipo === 'impressao') { if (linhas.length) r.etapas.push({nome:'Impressão', grupo:tipo, detalhe:linhas.map(l => limpa(l.str)).join(' | ')}); return; }
      linhas.forEach(l => { const nome = limpa(l.str).replace(/\s*\([A-Z]-?\d+\)\s*$/i, ''); if (nome && !r.etapas.some(e => sem(e.nome) === sem(nome))) r.etapas.push({nome, grupo:tipo}); });
    });
    return r;
  }

  /* ---------- Reserva: pdf.js (para PDFs gerados por impressoras virtuais) ---------- */
  let pdfjsPromessa = null;
  function carregarPdfjs() {
    if (raiz.__pdfjsTeste) return Promise.resolve(raiz.__pdfjsTeste);       // usado nos testes (Node)
    if (!pdfjsPromessa) {
      const base = (typeof document !== 'undefined' && document.baseURI) || '';
      pdfjsPromessa = import(new URL('pdfjs/pdf.min.mjs', base).href).then(m => {
        m.GlobalWorkerOptions.workerSrc = new URL('pdfjs/pdf.worker.min.mjs', base).href;
        return m;
      });
    }
    return pdfjsPromessa;
  }
  async function extrairItensPdfjs(buffer) {
    const pdfjs = await carregarPdfjs();
    const doc = await pdfjs.getDocument({data: new Uint8Array(buffer.slice ? buffer.slice(0) : buffer), isEvalSupported: false, disableFontFace: true, useSystemFonts: false}).promise;
    const brutos = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const pag = await doc.getPage(p);
      const tc = await pag.getTextContent();
      const desloc = (p - 1) * 2000;              // páginas seguintes ficam "abaixo"
      tc.items.forEach(it => { if (it.str && it.str.trim()) brutos.push({str: it.str, x: it.transform[4], y: it.transform[5] - desloc, w: it.width || 0}); });
    }
    try { await doc.destroy(); } catch (e) {}
    // junta pedaços da mesma palavra/célula que vieram separados
    brutos.sort((a, b) => b.y - a.y || a.x - b.x);
    const itens = [];
    for (const it of brutos) {
      const ult = itens[itens.length - 1];
      if (ult && Math.abs(ult.y - it.y) < 1.5 && it.x - (ult.x + ult.w) < 2.5 && it.x >= ult.x) {
        const gap = it.x - (ult.x + ult.w);
        ult.str += (gap > 0.8 && !/\s$/.test(ult.str) ? ' ' : '') + it.str;
        ult.w = it.x + it.w - ult.x;
      } else itens.push({...it});
    }
    return itens.map(i => ({str: i.str.replace(/\s+$/, ''), x: i.x, y: i.y}));
  }

  async function lerOS(buffer) {
    let erro1 = null;
    try {
      const r = interpretar(await extrairItens(buffer));
      if (r.os && r.cliente) return r;
    } catch (e) { erro1 = e; }
    // PDF de outro gerador (ex.: PDFCreator): usa o pdf.js
    try { return interpretar(await extrairItensPdfjs(buffer)); }
    catch (e2) { throw (e2 && /Ordem de Servi/i.test(e2.message)) ? e2 : (erro1 || e2); }
  }

  const api = {lerOS, extrairItens, extrairItensPdfjs, interpretar};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.LeitorOS = api;
})(typeof window !== 'undefined' ? window : globalThis);

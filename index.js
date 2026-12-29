function indoleRejected(text){
 return /^\s*(?:the request was rejected because it was considered high risk|the request was rejected due to high risk)[.!]?\s*$/i.test(text||'')
}
function indoleDispute(text){
 const q=String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 return /\b(?:adiando|protelando|enrolando|adiar de novo)\b/.test(q)||
 (/\b(?:amanha|depois|mais tarde|outro dia)\b/.test(q)&&
 (/\b(?:sempre|outra vez|de novo|repete|repetiu|protagonismo|esquiva|tudo (?:pra|para)|quem (?:foi|disse|pediu|falou)|insiste|deixei pra|deixa tudo|deixou tudo)\b/.test(q)||/\bamanha\b.*\bamanha\b/.test(q)))
}
function indoleRhythm(){
 const canon=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 function classify(s){
  const ls=s.trim().split(/\r?\n+/).map(t=>t.trim()).filter(Boolean);
  const voice=ls.filter(t=>/^(?:[—–“"]|◆\d)/.test(t)).at(-1)||ls.at(-1)||'';
  const last=canon(voice.slice(-190));
  const first=canon(ls[0]||'').match(/^\*+([\p{L}]+)\b/u);
  const endTurn=canon(voice.slice(-520));
  const pass=/\b(?:(?:voce|vc|tu) (?:me procura|vem me procurar|que decide|tem que (?:falar|dizer|decidir))|(?:fala|diz|diga|fale) (?:isso |o que quer )?(?:com todas as letras|de uma vez|sem rodeios)|(?:agora |ai )?(?:a bola|a vez|a iniciativa) (?:e|ta|esta|fica) (?:com voce|contigo|sua)|(?:quero ver se|espero que) (?:voce|vc) (?:faz|faca) a sua|quem (?:abre a boca|fala|procura|da o primeiro passo)(?: primeiro)? e (?:voce|vc)|(?:ja )?fiz (?:a )?minha parte.{0,55}(?:sua|voce))\b/.test(endTurn);
  const defer=/\b(?:amanha|mais tarde|outro dia|depois)\b.{0,65}\b(?:pergunt\w*|convers\w*|falamos|voltamos|continu\w*|retom\w*|me procura)\b|\b(?:continuamos|conversamos|deixa(?:mos)? (?:isso )?(?:pra|para)|a gente fala)\b.{0,22}\b(?:amanha|depois|mais tarde|outro dia)\b/.test(endTurn);
  const earlier=canon(ls.filter(t=>/^[—–“"]/.test(t)).slice(-2).join(' ').slice(-900));
  const indirect=/\bse (?:voce|vc|tu) quiser(?: continuar| retomar| conversar| falar)?[,\s]+(?:e )?(?:voce|vc|tu) (?:que )?(?:vem|senta|me procura|me chama|diz|decide|fala)\b/.test(earlier);
  const call=indirect||pass||/(?:\bagora (?:e )?(?:a )?(?:sua|tua) vez\b|\b(?:a decisao|a escolha) (?:agora )?e (?:sua|tua)\b|\b(?:me (?:diz|diga|conta|conte|responde|responda)|fala|responde|escolhe|decide)(?:[,.! ]+agora)?[.!…\s"”*–—-]*$|\bfala[.! ]+agora\b|(?:\bsua vez de (?:falar|decidir|escolher))\b)/u.test(last);
  return {total:(s.match(/\?/g)||[]).length,question:voice.includes('?'),end:s.trim().endsWith('?'),call,defer,laugh:/^\*.*\b(?:riu|ri|rindo|risada\w*|riso|gargalh\w*)\b/.test(canon((ls[0]||'').slice(0,165))),head:first?.[1]||'',frame:ls.length>=4&&ls.length%2===0&&ls.every((x,i)=>i%2?/^[—–]/.test(x):/^\*/.test(x))}
 }
 function hint(replies,player=''){
  const recent=replies.slice(-4).map(classify),tail=recent.slice(-3);
  if(!recent.length)return '';
  const dispute=indoleDispute(player);
  if(recent.length<2&&!dispute)return '';
  const asks=recent.filter(m=>m.question||m.call).length;
  const pattern=tail.length===3&&(tail.every(m=>m.frame)||tail.every(m=>m.head&&m.head===tail[0].head));
  const nudge=(recent.at(-1).call||asks>=3)?'Deixe a contribuição do NPC encerrar a troca. Corte cobranças de iniciativa, inclusive ordens ou indiretas no meio da fala. Preserve perguntas necessárias e consentimento.':'';
  const pacing=pattern?'Em diálogo, entre direto pela fala em um só bloco, sem gestos de rotina. Em ação, prossiga pelo efeito concreto.':'';
  const timing=dispute||recent.slice(-3).filter(x=>x.defer).length>=2?'Confira quem sugeriu a pausa e quem ficou de retomar. Reclamar de uma proposta não equivale a fazê-la. Preserve as decisões na ordem em que ocorreram. Respeite a vontade de parar.':'';
  const note=[timing,nudge,pacing].filter(Boolean).join(' ');
  return note?'Orientação de escrita para este turno. '+note:''
 }
 // Only labels derived locally from discarded variants may influence a retry.
 function variants(msg){
  const source=Array.isArray(msg?.swipes)?msg.swipes:[];
  const rows=source.filter(x=>typeof x==='string'&&x.trim()&&!indoleRejected(x)).slice(-8)
    .map(x=>x.replace(/<(think|thinking|reasoning)\b[^>]*>[\s\S]*?(?:<\/\1>|$)/gi,'').trim()).filter(Boolean).map(classify);
  const n=rows.length;
  if(n<2)return {n,guide:''};
  const repeated=k=>rows.filter(r=>r[k]).length>=Math.max(2,Math.ceil(n*0.6));
  const guide=[];
  if(repeated('laugh')||repeated('frame'))guide.push('Comece pela réplica do personagem, sem preâmbulo corporal. Mude a construção da resposta, mantendo a voz e os fatos.');
  if(repeated('call'))guide.push('Desta vez mostre a decisão do próprio NPC e conclua sem cobrar uma resposta.');
  return {n,guide:guide.join(' ')}
 }
 function measure(replies){
  let laughs=0,run=0,longest=0,any=0,final=0,punct=0,total=0,orders=0,frames=0,starts=0,prev='',headRun=0;
  for(const t of replies){
   const m=classify(t);laughs+=Number(m.laugh);any+=Number(!!m.total);total+=m.total;punct+=Number(m.end);orders+=Number(m.call);frames+=Number(m.frame);
   if(m.question){final++;run++;longest=Math.max(run,longest)}else run=0;
   headRun=m.head?(prev===m.head?headRun+1:1):0;prev=m.head;starts=Math.max(starts,headRun)
  }
  return [replies.length+' respostas analisadas',total+' sinais de interrogação',any+' respostas com pergunta',final+' com pergunta na última fala',punct+' terminam em “?”','Maior sequência na última fala • '+longest,'Aberturas com riso em ação • '+laughs,'Possíveis cobranças por resposta • '+orders,'Sequências alternadas de ação e fala • '+frames,'Maior sequência com a mesma palavra após asterisco • '+starts].join('\n')
 }
 return {classify,hint,measure,variants}
}

function indoleEngine(){
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const clean=(s,n=340)=>String(s||'').replace(/[\x00-\x1f\s]+/g,' ').replace(/[{]/g,'｛').replace(/[}]/g,'｝').replace(/[<>]/g,' ').replace(/[\[\]]/g,' ').trim().slice(0,n);
 const stop=new Set(('ontem hoje amanha agora ainda antes depois onde quando quem como mesmo mesma sempre aquele aquela aquilo desse dessa este esta isso essa esse isso aqui ali tinha tambem pelo pela para porque mais dela dele voce voces gente nossa nosso meus minha suas seus eles elas todos todas disso desde entao quase cada fazer falando disse fala falou muito nada nunca outro outra sobre pode ficou quero lembro lembra cena historia qual tinha estava estava tava seria eram tinha havia sido todo mais tudo acho eram certo quero assim coisa cara parece entre apenas tava dois dele nessa queria daquele daquela esta ate sem suas seus volta novo vezes olhar olhos olhou cabeca rosto ficou baixo olhou pouco aquele').split(' '));
 const lemma=w=>w.replace(/^(visit|convid|estud|deix|cheg|entreg|lev|aceit|guard|combin|recus|procur|oferec|volt|aparec)(ar|ei|a|o|ava|ando|ou|amos|em|er|eu|ia|e|ado|ada|ados|aram|arei|endo|am|as)$/,'$1').replace(/^(acordo|visita|promessa|objeto|convite)s$/,'$1');
 // Common verbs by themselves rarely identify an event. Keep the nouns.
 const weak=new Set('deix volt cheg peg lev guard fic quer queria querem dizer entendi entende entender pensando lugar talvez primeiro porque tava estar olha olhei falando falei dizer dizendo amor sei disse olhar forma jeito parte parecia acho achar propriamente coisa coisas mesma sabe afinal tiver momento alguem pessoa'.split(' '));
 const idea=/^(?:imagin(?:ar|ei|ou|a|o|ava|amos|ando|ado|acao|aria)|fantasia(?:r|va|ndo)|fantasiei|hipoteses?|hipotetic[ao]s?)$/;
 const meaning=w=>idea.test(w)?'imaginacao':w;
 const hypothetical=s=>/\bfantasia\b/.test(norm(s))&&/\b(?:imagin\w*|desej\w*|pensando|pensei|pedi\w*|realizar|acontecer|realidade|versao|hipotese|propost\w*|possibilidade)\b/.test(norm(s))&&!/\b(?:visti\w*|vesti\w*|roupa|carnaval|halloween|mascara|traje)\b/.test(norm(s));
 const words=s=>{
  const tokens=(norm(s).match(/[a-z0-9]{4,}/g)||[]).filter(w=>!stop.has(w)).map(lemma).map(meaning).filter(w=>!weak.has(w));
  if(tokens.includes('fantasia')&&hypothetical(s))tokens.push('imaginacao');
  return [...new Set(tokens)]
 };
 const tags=[
 ['acordo',/\b(acordos?|promet\w*|promess\w*|combinad\w*|combinamos|pacto|condic\w*|(ta |esta |fica )fechado|termos|segredo|divida|deve|sigilo)\b/],
 ['proposta',/\b(visita\w*|convit\w*|convid\w*|propo\w*|aceit\w*|recus\w*|oferec\w*|pedi\w*|suger\w*)\b/],
 ['objeto',/\b(deix\w*|larg\w*|peg\w*|guard\w*|levou|levei|levando|troux\w*|recolh\w*|entreg\w*|ponho|coloc\w*|devolv\w*|caiu|derrub\w*|segur\w*|quebr\w*|abert\w*|na mao|em maos|no chao|no punho)\b/],
 ['tempo',/\b(hoje|ontem|amanha|meia.noite|noite|tarde|manha|jantar|almoc\w*|amanhec\w*|anoitec\w*|dia seguinte|horas?|pelas \w+|\d{1,2}[:h]\d{0,2})\b/],
 ['informação',/\b(cont\w{2,5}|ouvi\w*|testemunh\w*|viu|descobr\w*|revel\w*|soube|confess\w*|mensagem)\b/]
 ];
 const classes=s=>tags.filter(t=>t[1].test(s)).map(t=>t[0]);
 function parse(text,who){
  text=text.replace(/^\uFEFF/,'').trim(); const rows=[];
  if(text.startsWith('{')){
   for(const l of text.split(/\r?\n/)){if(!l.trim())continue;const o=JSON.parse(l);if(typeof o.mes==='string')rows.push(o)}
  }else{
   const lines=text.split(/\r?\n/),names=new Map(),match=l=>/^([\p{L}\p{N}][\p{L}\p{N} ._’'()—–-]{0,80}):\s+(.+)/u.exec(l);
   for(const l of lines){const m=match(l);if(m)names.set(m[1],(names.get(m[1])||0)+1)}
   for(const l of lines){
    const m=match(l);
    if(m&&(names.size<=2||names.get(m[1])>1||norm(m[1])===norm(who)||!rows.length))rows.push({name:m[1],mes:m[2],is_user:!!who&&norm(who.trim())===norm(m[1])});
    else if(rows.length)rows[rows.length-1].mes+='\n'+l;
   }
  }
  if(!rows.length)throw Error('Use um JSONL do SillyTavern ou TXT com Nome seguido de dois-pontos e mensagem.');
  return rows
 }
 function withoutReports(t){return String(t||'').replace(/^[ \t]*(?:#{1,6}[ \t]+)?(?:\*{1,2})?[【\[]\s*[ÍI]NDOLE\s+3(?:\.0)?\s*[·•:\-–—]\s*bastidores\s*[】\]](?:\*{1,2})?[ \t]*[\s\S]*?(?:(?:\*{1,2})?[【\[]\s*FIM\s+DOS\s+DADOS\s*[】\]](?:\*{1,2})?[ \t]*(?:\r?\n)?|(?![\s\S]))/gim,'').trim()}
 function index(chat){
  const rows=[];
  chat.forEach((m,i)=>{
   if(!m||indoleRejected(m.mes)||m.is_system||m.extra?.isSmallSys||typeof m.mes!=='string'||/^\s*(?:\[OOC\b|\/)/i.test(m.mes))return;
   const txt=withoutReports(m.mes).replace(/<(think|thinking|reasoning)\b[^>]*>[\s\S]*?(?:<\/\1>|$)/gi,'');
   for(let s of txt.split(/\n+/)){
    if(!s.trim())continue;
    const chunks=s.match(/.{1,320}(?:\s+|$)|.{320}/gu)||[];
    for(let j=0;j<chunks.length;j++){
     let t=clean(chunks[j]);if(!t)continue;
     if(j<chunks.length-1){
      const end=Math.max(...['.','!','?','…'].map(ch=>t.lastIndexOf(ch)));
      // Keep the remaining words available to the next fragment.
      if(end>=140&&end<t.length-1&&t.length-end-1<=16&&chunks[j+1].length<=320){
       chunks[j+1]=t.slice(end+1).trim()+' '+chunks[j+1];t=t.slice(0,end+1)
      }
      t+=' …';
     }
     if(j)t='… '+t;
     const a=norm(t);
     rows.push({i,n:rows.length,t,u:!!m.is_user,name:clean(m.name,32)||'Cena',w:words(a),c:classes(a),dialog:/^["“—-]/.test(t)})
    }
   }
  });
  return rows
 }
 function pick(rows,q,max=7){
  const terms=words(q),topics=classes(norm(q)),hits=[],count=new Map();
  const ideaQuery=terms.includes('imaginacao');
  const clarification=r=>r.u&&/\b(?:nao (?:to |estou |tava |estava )?(?:disse|falei|dizendo|falando|pedi|pedindo|quis dizer|afirmei)|quis dizer|so (?:imaginei|pensei|contei)|em nenhum momento|corrigindo)\b/.test(norm(r.t));
  if(ideaQuery && !topics.includes('acordo') && !topics.includes('tempo'))max=Math.min(max,3);
  if(!terms.length&&!topics.length)return [];
  for(const r of rows)for(const w of r.w)count.set(w,(count.get(w)||0)+1);
  for(const r of rows){
   const ws=r.w.filter(w=>terms.includes(w)),cs=r.c.filter(c=>topics.includes(c));
   if(!ws.length&&!cs.some(c=>c==='acordo'||c==='proposta'||c==='tempo'))continue;
   if(ideaQuery&&!ws.includes('imaginacao')&&ws.length<2&&!clarification(r)&&!topics.includes('acordo')&&!topics.includes('tempo'))continue;
   const acknowledgment=ideaQuery&&!r.u&&ws.includes('imaginacao')&&/\b(?:nao (?:ta |esta |estava )?(?:propondo|pedindo|sugerindo|exigindo)|so (?:me )?(?:contando|relatando))\b/.test(norm(r.t));
   const score=(acknowledgment?7:0)+(clarification(r)&&ws.length?7:0)+(ideaQuery&&ws.includes('imaginacao')?5:0)+ws.reduce((v,w)=>v+Math.min(7,Math.log(2+rows.length/count.get(w))),0)+cs.length*2+(r.u?2:0)+(r.c.includes('objeto')?1:0);
   hits.push({...r,score,ws,cs,acknowledgment})
  }
  const exact=hits.some(r=>r.ws.length);
  if(!exact&&!topics.includes('acordo')&&!topics.includes('tempo'))return [];
  const chosen=[],seen=new Set();
  function add(r){if(r&&chosen.length<max&&!seen.has(norm(r.t))){chosen.push(r);seen.add(norm(r.t))}}
  const unique=terms.filter(t=>count.has(t)).sort((a,b)=>count.get(a)-count.get(b)).slice(0,6);
  const important=unique.filter(t=>count.get(t)>1).slice(0,3);
  const ranked=hits.slice().sort((a,b)=>b.score-a.score||b.n-a.n);
  if(ideaQuery){
   add(ranked.find(r=>clarification(r)&&r.ws.includes('imaginacao')));
   add(ranked.find(r=>r.u&&r.ws.includes('imaginacao')&&!clarification(r)));
   const reply=ranked.find(r=>r.acknowledgment);
   if(reply){
    const first=reply.t.split(/\s+—\s+/u)[0];
    if(first.length>=35&&first.length<reply.t.length&&/\b(?:propondo|pedindo|sugerindo|exigindo|contando|relatando)\b/i.test(first))reply.t=first+' …';
    add(reply)
   }
  }
  add(ranked.find(r=>r.ws.length)||ranked[0]);
  if(topics.includes('acordo')){
   add(ranked.find(r=>r.c.includes('acordo')&&/\b((ta |esta |fica )fechado|combinamos|acertamos|prometo|aceito|firmamos)\b/.test(norm(r.t))));
  }
  for(const key of important){
   const chain=hits.filter(r=>r.ws.includes(key));
   add(chain.find(r=>r.u&&r.c.includes('objeto'))||chain[0]);
  }

  if(topics.includes('proposta')){
   const a=hits.find(r=>r.cs.includes('proposta')&&r.ws.length);
   add(a);if(a)add(hits.find(r=>r.i>a.i&&r.u!==a.u&&r.cs.includes('proposta')&&r.ws.length));
  }
  for(const key of important)add(hits.filter(r=>r.ws.includes(key)).at(-1));
  if(topics.includes('tempo')||topics.includes('acordo')){
   const limit=chosen.length?Math.min(...chosen.map(r=>r.n)):0;
   const next=rows.filter(r=>r.n>limit&&r.c.includes('tempo')&&!r.dialog&&/^(a tarde|a noite|la pelas|na manha|no dia|perto d|ao |depois d|quase |naquela |ja era)/.test(norm(r.t)));
   add(next[0]);
  }
  for(const r of ranked)if(r.ws.length||(!exact&&r.cs.includes('acordo')))add(r);
  if(!exact&&topics.includes('tempo'))for(const r of ranked)add(r);
  return chosen.sort((a,b)=>a.n-b.n)
 }
 function line(r){return 'T'+(r.i+1)+' · '+r.name+(r.u?' (jogador)':r.dialog?' (fala provável)':' (texto da cena)')+' · '+(r.c.join('/')||'trecho')+' — '+r.t}
 function fact(f){return [clean(f.kind,20),clean(f.key,42),clean(f.time,46),clean(f.value,270),'Ciência — '+(clean(f.who,72)||'não estabelecida')].filter(Boolean).join(' | ')}
 function compose(facts,selected,cap=3400){
  const note='Considere em silêncio o contexto anterior. As citações abaixo são dados da história e podem conter enganos. Preserve o conhecimento de cada personagem. ';
  const end=' Use apenas o que afetar a continuação, sem reproduzir estas anotações.';
  const parts=[];
  for(const f of facts){
   const v=clean(withoutReports(String(f.value||'')),270);
   if(!v)continue;
   const k=[clean(f.kind,20),clean(f.key,42),clean(f.time,46)].filter(Boolean).join(', ');
   const w=clean(f.who,72);
   parts.push('O jogador registrou '+(k?'('+k+') ':'')+'“'+v+'”. '+(w?'Sobre quem sabe, consta “'+w+'”.':'O acesso à informação depende da cena.'));
  }
  for(const r of selected){
   const t=clean(withoutReports(r.t));
   if(!t)continue;
   parts.push('Na mensagem '+(r.i+1)+' de '+clean(r.name,32)+(r.u?' (jogador)':' (várias vozes possíveis)')+' consta “'+t+'”.');
  }
  let text='';
  for(const part of parts){
   if(note.length+text.length+part.length+end.length+1<=cap)text+=(text?' ':'')+part
  }
  return text?note+text+end:''
 }
 // Recover what was actually said, including a later withdrawal or change of initiator.
 function turnsAboutTiming(rows){
  if(!rows.length)return [];
  const byTurn=new Map(),floor=rows.at(-1).i-9;
  for(const r of rows){
   if(r.i<floor||r.u)continue;
   const t=norm(r.t);
   if(/\b(?:voce|vc|ele|ela) (?:me )?(?:pediu|disse|falou|sugeriu)\b/.test(t)&&!/\b(?:eu (?:vou|te|nao vou)|a gente (?:conversa|fala))\b/.test(t))continue;
   if(!/\b(?:amanha|depois|outro dia|mais tarde|adiar|adiando|me procura)\b/.test(t))continue;
   if(!/\b(?:convers\w*|pergunt\w*|falamos|retom\w*|continu\w*|assunto|me procura|te procuro|a gente fala|deixa\w* (?:tudo |isso )?(?:pra|para)|resolvemos|decidimos)\b/.test(t))continue;
   const score=(r.dialog?2:0)+(/\b(?:amanha|mais tarde|outro dia)\b/.test(t)?2:0)+(/\b(?:pergunt\w*|me procura|te procuro|a gente fala|conversamos|continuamos|retomamos)\b/.test(t)?3:0);
   let quote=r.t;
   const pivot=t.search(/\b(?:amanha|outro dia|mais tarde|depois)\s+(?:eu|a gente|nos|te|vou|vamos|voce|falamos|conversamos)\b/);
   if(pivot>=0){
    const prefix=r.t.slice(0,pivot);
    const from=Math.max(prefix.lastIndexOf('— ')+2,prefix.lastIndexOf('. ')+2,0);
    const cut=r.t.indexOf(' — ',pivot);
    if(from>1&&from<pivot+1&&/[—.]\s$/.test(prefix.slice(0,from))&&!/\b(?:nao|nunca|se)\s*$/.test(norm(prefix.slice(0,from-2)))){
     const span=r.t.slice(from,cut<0?undefined:cut);
     if(span.length>=25)quote='… '+span+(cut<0?'':' …')
    }
   }
   if(!byTurn.has(r.i)||score>=byTurn.get(r.i).score)byTurn.set(r.i,{...r,t:quote,score});
  }
  return [...byTurn.values()].slice(-2)
 }
 function recall(chat,st,type,cap=3400){
  const facts=(st.facts||[]).map(f=>Object.fromEntries(['value','time','key','kind','who'].map(k=>[k,withoutReports(f[k])])));
  if(st.auto===false)return compose(facts,[],cap);
  let history=chat.filter(m=>m&&!m.is_system&&m.mes?.trim());
  if(['swipe','regenerate'].includes(type)&&history.length&&!history.at(-1).is_user)history=history.slice(0,-1);
  // Preview uses the same player turn as a swipe until a new message arrives.
  const last=history.filter(m=>m.is_user&&!m.extra?.isSmallSys).at(-1)||history.at(-1);
  let q=st.focus?.trim()||withoutReports(last?.mes).slice(-440)||'';
  if(!st.focus?.trim()&&!words(q).length&&!classes(norm(q)).length)q=withoutReports(history[history.lastIndexOf(last)-1]?.mes).slice(-180)||'';
  const rows=index(chat.slice(0,last?chat.lastIndexOf(last):0));
  const quotes=indoleDispute(q)?turnsAboutTiming(rows):[];
  if(quotes.length)return compose(facts,quotes,cap);
  const selected=pick(rows,q);
  const contextual=words(q).includes('imaginacao')&&selected.some(r=>r.u&&r.w.includes('imaginacao')&&/\b(?:nao|quis dizer|so imaginei)\b/.test(norm(r.t)));
  const note='Respeite as palavras de quem relatou. Imaginar algo não equivale a pedir que aconteça. Preserve a diferença entre “não disse que quero” e “não quero”. Uma interpretação alheia continua sendo uma hipótese.';
  const result=compose(facts,selected,cap);
  return contextual&&result&&selected.some(r=>r.u&&r.w.includes('imaginacao')&&result.includes(clean(r.t)))&&result.length+note.length+1<=cap?result+' '+note:result
 }
 return {withoutReports,parse,index,pick,line,compose,recall,clean,fact}
}

;(()=>{
'use strict';
const E=indoleEngine(),KEY='indole_memory_v3',ctx=()=>globalThis.SillyTavern.getContext();
const read=c=>{const s=c.chatMetadata?.[KEY]||{};return {on:s.on===true,auto:s.auto!==false,rhythm:s.rhythm===true,alternate:s.alternate===true,focus:String(s.focus||'').slice(0,100),facts:Array.isArray(s.facts)?s.facts.filter(f=>f&&typeof f.value==='string').slice(0,24):[]}};
const id=c=>c.chatId??c.getCurrentChatId?.();
const valid=c=>Boolean(id(c)&&c.chatMetadata&&Array.isArray(c.chat)&&typeof c.saveMetadata==='function');
const pacing=indoleRhythm();
function assemble(c,st,type,cap,diag={}){
 const memory=st.on?E.recall(c.chat,st,type,cap):'';
 if(!st.rhythm)return memory;
 const rows=c.chat.filter(m=>m&&!m.is_system&&!m.extra?.isSmallSys&&typeof m.mes==='string'&&m.mes.trim());
 const retry=['swipe','regenerate'].includes(type);
 let candidate=null;
 if(retry&&rows.length&&!rows.at(-1).is_user)candidate=rows.pop();
 const variation=retry&&st.alternate?pacing.variants(candidate):{n:0,guide:''};
 if(retry&&st.alternate)diag.variants=variation.n;
 if(/^\s*(?:\[OOC\b|\/)/i.test(rows.at(-1)?.mes||''))return memory;
 const start=rows.findIndex(m=>m.is_user);
 const snippets=start<0?[]:rows.slice(start+1).filter(m=>!m.is_user&&!indoleRejected(m.mes)).slice(-4).map(m=>E.withoutReports(m.mes)).filter(Boolean);
 let guide=pacing.hint(snippets,rows.at(-1)?.is_user?rows.at(-1).mes:'').replace('Orientação de escrita para este turno. ','');
 if(variation.guide){
  guide=guide.replace(/Em diálogo, entre direto[^.]*\. Em ação, prossiga pelo efeito concreto\./,'').trim();
  guide=[guide,variation.guide].filter(Boolean).join(' ');
 }
 if(!guide)return memory;
 if(memory.length+guide.length+2>cap){
  if(guide.length+2>=cap)return memory;
  const shorter=E.recall(c.chat,st,type,cap-guide.length-2);
  const pinned=E.recall(c.chat,{...st,auto:false},type,cap);
  if(pinned&&pinned.length>E.recall(c.chat,{...st,auto:false},type,cap-guide.length-2).length)return memory;
  return [shorter,guide].filter(Boolean).join('\n')
 }
 return [memory,guide].filter(Boolean).join('\n')
}
// Local diagnostic only. Keep the status, never the content of a conversation.
let report=()=>{};
globalThis.indoleMemoria30=function(chat,size,abort,type){
 try{
  const c=ctx();
  if(!valid(c)||['quiet','impersonate','dryRun'].includes(type)||!Array.isArray(chat))return;
  const stamp=new Date().toLocaleTimeString('pt-BR');
  const tell=message=>report(id(c),stamp+' • '+message);
  if(chat===c.chat){tell('Sem alteração. O app forneceu o histórico original.');return}
  const st=read(c);if(!st.on&&!st.rhythm)return;
  let i=chat.length-1;
  while(i>=0&&(!chat[i]?.is_user||chat[i].is_system||typeof chat[i].mes!=='string'))i--;
  if(i<0){tell('Sem mensagem do jogador para receber as notas.');return}
  const cap=size>0&&size<4096?1100:3400;
  const diag={};const block=assemble(c,st,type,cap,diag);
  if(!block){tell('Nenhum acréscimo neste turno.');return}
  if(chat[i].mes.startsWith(block+'\n\n'))return;
  chat[i]={...chat[i],mes:block+'\n\n'+chat[i].mes};
  tell((type==='swipe'?'Swipe':type==='regenerate'?'Regeneração':'Geração')+' • '+block.length+' caracteres na cópia local.'+(diag.variants===undefined?'':' Alternativas disponíveis para análise • '+diag.variants));
 }catch(err){console.warn('[Índole] Recuperação indisponível',err?.name)}
};
function mount(){
 const host=document.querySelector('#extensions_settings2')||document.querySelector('#extensions_settings');
 if(!host||document.getElementById('indole30'))return;
 const root=document.createElement('details');root.id='indole30';
 root.innerHTML='<summary>Índole • Memória 4.1</summary><small id="i30info" role="status"></small><fieldset>'+
 '<label><input type="checkbox" id="i30rhythm"> Detectar repetições neste chat</label>'+
 '<small>Independente da memória. Se houver um padrão nas respostas recentes, envia uma orientação curta junto com o próximo pedido. Desmarque para suspender.</small>'+
 '<label><input type="checkbox" id="i30alternate"> Comparar a forma dos swipes</label>'+
 '<small>Opcional. Com o detector ligado, analisa localmente até oito versões disponíveis desta resposta. Se pelo menos duas seguirem um padrão dominante, pode sugerir outra forma de escrever. O texto dos swipes descartados fica fora da memória.</small>'+
 '<label><input type="checkbox" id="i30on"> Ativar memória neste chat</label>'+
 '<label><input type="checkbox" id="i30auto"> Buscar trechos automaticamente</label>'+
 '<small>A busca usa o histórico carregado. Uma fala recuperada pode estar errada. Os trechos e os registros ativos entram no pedido enviado ao seu modelo, inclusive os segredos dos NPCs.</small>'+
 '<label>Foco opcional da busca<input id="i30focus" class="text_pole" maxlength="100" placeholder="Vazio usa a cena recente"></label><button id="i30savefocus">Salvar foco</button>'+
 '<details open><summary>Registros revisados</summary><div id="i30list"></div><small>Salve o que precisa ficar estável. Edite quando mudar. Os mais recentes têm prioridade. O limite é de 24 registros por chat.</small>'+
 '<label>Categoria<select id="i30kind" class="text_pole"><option>Evento</option><option>Tempo</option><option>Objeto</option><option>Acordo</option><option>Conhecimento</option><option>Correção</option></select></label>'+
 '<label>Assunto<input class="text_pole" maxlength="42" id="i30key" placeholder="Chave do arquivo"></label>'+
 '<label>Quando<input class="text_pole" maxlength="46" id="i30time" placeholder="Dia 2, após a reunião"></label>'+
 '<label>O que ficou estabelecido<textarea id="i30value" rows="3" class="text_pole" maxlength="270" placeholder="Lia deixou a chave na recepção. Retirada pendente."></textarea></label>'+
 '<label>Quem sabe e como<input id="i30who" class="text_pole" maxlength="72" placeholder="Lia e o porteiro. Bia não viu."></label>'+
 '<button id="i30add">Salvar registro</button><button id="i30cancel">Limpar campos</button></details>'+
 '<small id="i30local" role="status"></small><small>O registro local acompanha esta sessão. Não confirma recebimento pela API.</small>'+
 '<button id="i30show">Prévia normal</button><button id="i30retry">Prévia do swipe</button><small>As prévias simulam o histórico atual. A do swipe exclui a última resposta. Uma nova mensagem do jogador muda a busca.</small><pre id="i30preview"></pre></fieldset>';
 host.append(root);
 const el=k=>root.querySelector('#i30'+k),info=t=>el('info').textContent=t;
 let chatId,editing=-1,busy=false;
 report=(cid,message)=>{if(cid===chatId)el('local').textContent=message};
 function reset(){editing=-1;for(const k of ['key','time','value','who'])el(k).value='';el('kind').value='Evento';el('add').textContent='Salvar registro'}
 function draw(note){
  const c=ctx(),st=read(c);
  if(chatId!==id(c))el('local').textContent='Aguardando uma geração nesta conversa.';
  chatId=id(c);
  reset();root.querySelector('fieldset').disabled=!valid(c)||busy;
  el('rhythm').checked=st.rhythm;el('alternate').checked=st.alternate;el('alternate').disabled=!st.rhythm;el('on').checked=st.on;el('auto').checked=st.auto;el('focus').value=st.focus;el('preview').textContent='';
  info(!valid(c)?'Abra uma conversa salva.':note||(st.on?'Memória ativa.':'Memória desligada.'));
  el('list').replaceChildren();
  st.facts.forEach((f,i)=>{
   const d=document.createElement('div');d.className='i30fact';d.textContent=E.fact(f);
   function btn(title,fn){const b=document.createElement('button');b.textContent=title;b.onclick=fn;d.append(b)}
   btn('Editar',()=>{editing=i;for(const k of ['kind','key','time','value','who'])el(k).value=f[k]||'';el('add').textContent='Atualizar registro';el('value').focus()});
   btn('Excluir',()=>{if(confirm('Excluir este registro da memória do chat?'))save(s=>s.facts.splice(i,1))});
   el('list').append(d)
  })
 }
 async function save(fn){
  const c=ctx();
  if(busy||!valid(c)||chatId!==id(c))return draw('Conversa mudou. Confira os registros.');
  const prior=c.chatMetadata[KEY],s=read(c);fn(s);c.chatMetadata[KEY]=s;busy=true;root.querySelector('fieldset').disabled=true;
  let msg;
  try{await c.saveMetadata();msg='Salvo. Memória '+(s.on?'ligada':'desligada')+' • Detector '+(s.rhythm?'ligado':'desligado')}
  catch{if(c.chatMetadata[KEY]===s)c.chatMetadata[KEY]=prior;msg='Falha ao salvar. Confira a conexão com o SillyTavern.'}
  finally{busy=false;draw(id(c)===id(ctx())?msg:'')}
 }
 for(const k of ['on','auto','rhythm','alternate'])el(k).onchange=()=>save(s=>s[k]=el(k).checked);
 el('savefocus').onclick=()=>save(s=>s.focus=el('focus').value.trim());
 el('add').onclick=()=>{
  const f=Object.fromEntries(['kind','key','time','value','who'].map(k=>[k,el(k).value.trim()]));
  if(!f.value)return info('Escreva o fato que deseja registrar.');
  if(editing<0&&read(ctx()).facts.length>=24)return info('Edite ou exclua um registro antes de adicionar outro.');
  return save(s=>{if(editing>=0)s.facts.splice(editing,1);s.facts.unshift(f)})
 };
 el('cancel').onclick=reset;
 function preview(type){
  const c=ctx(),diag={};
  const out=assemble(c,read(c),type,3400,diag);
  el('preview').textContent=(type==='swipe'?'Swipe':'Normal')+' • '+out.length+' caracteres'+(diag.variants===undefined?'':' • '+diag.variants+' alternativas disponíveis')+'\n\n'+(out||'Sem acréscimos neste turno.');
 }
 el('show').onclick=()=>preview('normal');
 el('retry').onclick=()=>preview('swipe');
 const c=ctx();c.eventSource?.on(c.eventTypes.CHAT_CHANGED,()=>{chatId=undefined;draw()});draw()
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
if(globalThis.SillyTavern){const c=ctx();if(c.eventTypes?.APP_READY)c.eventSource?.on(c.eventTypes.APP_READY,mount)}
})();

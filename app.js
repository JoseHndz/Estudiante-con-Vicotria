const KEY="victoria_v1";
const $=s=>document.querySelector(s);
const hoy=()=>new Date();
let S=JSON.parse(localStorage.getItem(KEY)||"null")||{inicio:hoy().toISOString(),pin:"1234",respuestas:{},intentos:[],canjes:[],premios:PREMIOS_INICIALES,modulosExtra:[],canjeLibre:false};
S.sesiones=S.sesiones||[];
const guardar=()=>{localStorage.setItem(KEY,JSON.stringify(S));$("#saldo").textContent=saldo()};
const todos=()=>[...MODULOS,...S.modulosExtra];
const semanaActual=()=>Math.floor((hoy()-new Date(S.inicio))/6048e5)+1;
const ganados=()=>Object.values(S.respuestas).reduce((a,b)=>a+b,0);
const gastados=()=>S.canjes.reduce((a,c)=>a+c.costo,0);
const saldo=()=>ganados()-gastados();
const norm=t=>String(t).trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(",",".");
const esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const completado=m=>S.intentos.some(i=>i.modulo===m.id);
const puntosModulo=m=>m.preguntas.reduce((a,_,i)=>a+(S.respuestas[m.id+"#"+i]||0),0);

document.querySelectorAll("#nav button").forEach(b=>b.onclick=()=>ir(b.dataset.v));
function subMenu(){const el=$("#sub");if(el)el.innerHTML=""}
function ir(v,arg){if(T&&v!=="quiz")cerrarSesion(false);({inicio,area,semana,dia,quiz,progreso,tienda,padre}[v])(arg);subMenu(v,arg);window.scrollTo(0,0)}

const GUIA=`<details class="card guia"><summary>🎮 Así funciona el juego</summary>
<h3>Niveles de premio (suma de las 3 materias)</h3>
<table><tr><th>Nivel</th><th>Estrellas</th><th>% del máximo</th><th>Premio</th><th>Referencia</th></tr>
<tr><td>1</td><td>60 ★</td><td>25%</td><td>Helado favorito</td><td>$8.000</td></tr>
<tr><td>2</td><td>120 ★</td><td>50%</td><td>Postre o helado doble y tarde de parque</td><td>$20.000</td></tr>
<tr><td>3</td><td>165 ★</td><td>65%</td><td>Cine con crispetas</td><td>$50.000</td></tr>
<tr><td>4</td><td>210 ★</td><td>82%</td><td>Paseo a la playa (o balneario o piscina si queda lejos)</td><td>$60.000</td></tr>
<tr><td>Bonus</td><td>240 ★</td><td>94%</td><td>Detalle sorpresa</td><td>$10.000</td></tr>
<tr><td colspan="4"><b>Total máximo</b></td><td><b>$148.000</b></td></tr></table>
<h3>Reglas</h3>
<ul>
<li><b>Mini premio diario sin costo:</b> se gana al llegar a 42 de las 51 estrellas del día, sumando las tres materias.</li>
<li><b>Regla de oro:</b> las estrellas se ganan y nunca se quitan. Un error no resta.</li>
<li><b>Ruta reducida:</b> si un día hay que acortar, el premio se calcula por el porcentaje de las estrellas posibles esa semana, no por la cifra fija.</li>
<li><b>Costo:</b> los valores en pesos son referencias y se pueden ajustar. El total semanal queda por debajo de $150.000.</li>
</ul>
<h3>Actividad diaria</h3>
<p>Cada día tiene tres sesiones por materia, tal como están diseñados los cuadernillos. Hacerlas todas juntas suma cerca de 3 horas. Lo mejor es repartirlas en tres momentos del día, con descansos de 5 minutos entre materias.</p>
<table><tr><th>Momento</th><th>Matemáticas</th><th>Sociales</th><th>Razonamiento</th></tr>
<tr><td><b>Sesión A, aprender</b> (≈ 20 min por materia)</td><td>Ejemplo, «Hazlo conmigo», calentamiento y práctica guiada</td><td>Antes de leer, lecturas 1 y 2 y sus preguntas</td><td>Idea del día y ejemplos</td></tr>
<tr><td><b>Sesión B, practicar</b> (≈ 20 min por materia)</td><td>36 operaciones y ronda de velocidad</td><td>Vocabulario, verdadero o falso, organizador y línea de tiempo</td><td>Práctica guiada y práctica</td></tr>
<tr><td><b>Sesión C, retos y cierre</b> (≈ 25 min por materia)</td><td>12 problemas, lógica, juego, resumen</td><td>Lectura 3, dato y relato, escritura, sopa, resumen</td><td>Retos mixtos, juego, resumen</td></tr></table>
</details>`;
const UMBRAL=0.8;
const secuencia=k=>todos().filter(m=>m.area===k&&!m.examen);
const mejor=m=>S.intentos.filter(i=>i.modulo===m.id).reduce((a,i)=>Math.max(a,i.aciertos/i.total),-1);
const aprobado=m=>mejor(m)>=UMBRAL-1e-9;
function desbloqueado(m){
  if(S.sinBloqueo)return true;
  const seq=secuencia(m.area);
  if(m.examen)return seq.length>0&&seq.every(aprobado);
  const i=seq.indexOf(m);
  return i<=0||aprobado(seq[i-1]);
}
function razonBloqueo(m){
  if(m.examen)return "Aprueba todas las secciones de todas las semanas (80% o más en cada una).";
  const seq=secuencia(m.area),p=seq[seq.indexOf(m)-1];
  return p?`Aprueba «${p.grupo?p.grupo.split(" · ")[0]+" · ":""}${p.titulo}» con 80% o más.`:"";
}
const pctTxt=x=>Math.round(x*100)+"%";
function inicio(){
  const msg=MENSAJES[(hoy().getDate()-1)%MENSAJES.length];
  let h=`<div class="card saludo"><h2>¡Hola, Victoria! 👋</h2><p class="mensaje">${esc(msg)}</p></div>${GUIA}<h3 class="titmat">📚 Elige una materia</h3><div class="grid">`;
  for(const [k,a] of Object.entries(AREAS)){
    const seq=secuencia(k),ap=seq.filter(aprobado).length,pct=seq.length?Math.round(ap/seq.length*100):0;
    h+=`<div class="card area" style="--c:${a.color}" onclick="ir('area','${k}')"><div class="ic">${a.icono}</div><h3>${a.nombre}</h3><small>${ap}/${seq.length} secciones aprobadas</small><p><button>Entrar →</button></p><div class="bar"><div style="width:${pct}%"></div></div></div>`;
  }
  $("#app").innerHTML=h+"</div>";
}
function gruposSem(k,w){
  const g={};
  todos().filter(m=>m.area===k&&m.semana===w).forEach(m=>{const n=m.grupo||m.titulo;(g[n]=g[n]||[]).push(m)});
  return Object.entries(g);
}
function stats(lista){
  const tot=lista.reduce((s,m)=>s+m.preguntas.length,0),ganado=lista.reduce((s,m)=>s+puntosModulo(m),0);
  return {tot,ganado,hechos:lista.filter(completado).length,n:lista.length};
}
function migas(k,w,g){
  const a=AREAS[k];
  let h=`<div class="migas"><a onclick="ir('inicio')">Inicio</a> › <a onclick="ir('area','${k}')">${a.icono} ${a.nombre}</a>`;
  if(w)h+=` › <a onclick="ir('semana','${k}|${w}')">Semana ${w}</a>`;
  if(g)h+=` › <b>${esc(g)}</b>`;
  return h+"</div>";
}
function area(k){
  const a=AREAS[k],ms=todos().filter(m=>m.area===k&&!m.examen),ex=todos().filter(m=>m.area===k&&m.examen);
  const semanas=[...new Set(ms.map(m=>m.semana))].sort((x,y)=>x-y);
  let h=migas(k)+`<h2>${a.icono} ${a.nombre}</h2><div class="msg">🔓 Para avanzar debes aprobar cada sección con <b>80% o más</b> y completar cada semana.</div><p>Elige una semana:</p>`;
  if(!semanas.length)h+="<p>Aún no hay semanas.</p>";
  semanas.forEach(w=>{
    const lista=ms.filter(m=>m.semana===w),bloq=!desbloqueado(lista[0]),ap=lista.filter(aprobado).length,pct=Math.round(ap/lista.length*100);
    h+=`<div class="card mod"><div style="flex:1"><b>📅 Semana ${w}</b> ${bloq?'<span class="tag">🔒 Bloqueada</span>':ap===lista.length?'<span class="tag done">✔ Completada</span>':""}<br><span class="tag">${gruposSem(k,w).length} módulos</span> <span class="tag done">✔ ${ap}/${lista.length} secciones aprobadas</span><div class="bar" style="--c:${a.color}"><div style="width:${pct}%"></div></div></div>
    <button ${bloq?"disabled":""} onclick="ir('semana','${k}|${w}')">${bloq?"🔒 Bloqueada":"Abrir"}</button></div>`;
  });
  ex.forEach(e=>{
    const bloq=!desbloqueado(e),mj=mejor(e);
    h+=`<div class="card mod"><div style="flex:1"><b>🎓 ${esc(e.titulo)}</b><br><span class="tag">${e.preguntas.length} preguntas</span> ${aprobado(e)?'<span class="tag done">✔ Aprobado '+pctTxt(mj)+'</span>':mj>=0?'<span class="tag">Mejor: '+pctTxt(mj)+' · necesitas 80%</span>':""}${bloq?"<br><small>🔒 Se habilita al aprobar todas las semanas.</small>":""}</div>
    <button ${bloq?"disabled":""} onclick="ir('quiz','${e.id}')">${bloq?"🔒 Bloqueado":mj>=0?"↻ Repetir":"Empezar"}</button></div>`;
  });
  $("#app").innerHTML=h+`<button class="sec" onclick="ir('inicio')">← Volver</button>`;
}
function semana(arg){
  const [k,ws]=arg.split("|"),w=+ws,a=AREAS[k];
  let h=migas(k,w)+`<h2>${a.icono} ${a.nombre} · Semana ${w}</h2><p>Elige un módulo:</p>`;
  gruposSem(k,w).forEach(([g,lista],i)=>{
    const st=stats(lista),ap=lista.filter(aprobado).length,pct=Math.round(ap/lista.length*100),bloq=!desbloqueado(lista[0]);
    const directo=lista.length===1&&!lista[0].grupo;
    h+=`<div class="card mod"><div style="flex:1"><b>📘 ${esc(g)}</b> ${bloq?'<span class="tag">🔒 Bloqueado</span>':ap===lista.length?'<span class="tag done">✔ Completo</span>':""}<br><span class="tag">${directo?lista[0].preguntas.length+" preguntas":st.n+" secciones"}</span> <span class="tag done">✔ ${ap}/${lista.length} aprobadas</span><div class="bar" style="--c:${a.color}"><div style="width:${pct}%"></div></div>${bloq?"<small>"+esc(razonBloqueo(lista[0]))+"</small>":""}</div>
    <button ${bloq?"disabled":""} onclick="${directo?`ir('quiz','${lista[0].id}')`:`ir('dia','${k}|${w}|${i}')`}">${bloq?"🔒 Bloqueado":directo?(completado(lista[0])?"Repetir":"Empezar"):"Abrir"}</button></div>`;
  });
  $("#app").innerHTML=h+`<button class="sec" onclick="ir('area','${k}')">← Volver a semanas</button>`;
}
function dia(arg){
  const [k,ws,is]=arg.split("|"),w=+ws,i=+is,a=AREAS[k];
  const [g,lista]=gruposSem(k,w)[i];
  let h=migas(k,w,g)+`<h2>📘 ${esc(g)}</h2><div class="msg">Aprueba cada sección con 80% o más para abrir la siguiente.</div>`;
  lista.forEach(m=>{
    const bloq=!desbloqueado(m),mj=mejor(m);
    h+=`<div class="card mod"><div>${m.icono||"📘"} <b>${esc(m.titulo)}</b><br><span class="tag">${m.preguntas.length} preguntas</span> ${tiempoTag(m)} ${aprobado(m)?`<span class="tag done">✔ Aprobada · ${pctTxt(mj)}</span>`:mj>=0?`<span class="tag" style="background:#fab1a0">✖ Mejor ${pctTxt(mj)} · repite</span>`:""}${bloq?"<br><small>🔒 "+esc(razonBloqueo(m))+"</small>":""}</div>
    <button ${bloq?"disabled":""} onclick="ir('quiz','${m.id}')">${bloq?"🔒 Bloqueada":aprobado(m)?"Repasar":mj>=0?"↻ Repetir":"Empezar"}</button></div>`;
  });
  $("#app").innerHTML=h+`<button class="sec" onclick="ir('semana','${k}|${w}')">← Volver a la semana</button>`;
}
function volver(m){
  if(m.examen)return `ir('area','${m.area}')`;
  const i=gruposSem(m.area,m.semana).findIndex(([g])=>g===(m.grupo||m.titulo));
  return m.grupo?`ir('dia','${m.area}|${m.semana}|${i}')`:`ir('semana','${m.area}|${m.semana}')`;
}

let T=null;
const fmt=s=>Math.floor(s/60)+":"+String(Math.round(s)%60).padStart(2,"0");
const fmtL=s=>s>=3600?Math.floor(s/3600)+" h "+String(Math.floor(s%3600/60)).padStart(2,"0")+" min":fmt(s);
const tipoAct=t=>t.replace(/^Lectura \d.*/,"Lectura y preguntas").replace(/\s*\d+ de \d+$/,"").replace(/^Juego:.*/,"Juego").replace(/^Mi resumen.*/,"Resumen").replace(/^¿Verdadero o falso\?$/,"Verdadero o falso");
function iniciarTimer(){T={seg:0,last:Date.now(),manual:false,estado:"activo",iv:setInterval(tick,1000)}}
function tick(){
  if(!T)return;
  T.estado=T.manual?"pausa":(document.hidden||Date.now()-T.last>90000)?"inactivo":"activo";
  if(T.estado==="activo")T.seg++;
  const el=document.getElementById("timer");
  if(el)el.textContent="⏱ "+fmt(T.seg)+(T.estado==="activo"?"":T.estado==="pausa"?" · en pausa":" · sin actividad");
}
function pausar(){if(!T)return;T.manual=!T.manual;tick();const b=document.getElementById("pbtn");if(b)b.textContent=T.manual?"▶ Seguir":"⏸ Pausar"}
if(document.addEventListener)["pointerdown","keydown","touchstart","mousemove","scroll"].forEach(e=>document.addEventListener(e,()=>{if(T)T.last=Date.now()},{passive:true}));
function cerrarSesion(comp){
  if(!T)return;
  const seg=T.seg;clearInterval(T.iv);T=null;
  const m=Q.m,resp=comp?m.preguntas.length:Q.i+(Q.resp?1:0);
  if(seg>=2&&resp>0)S.sesiones.push({id:m.id,area:m.area,semana:m.semana,grupo:m.grupo||"",titulo:m.titulo,seg,total:resp,ok:Q.aciertos,completo:!!comp,tq:Q.tq||[],fecha:hoy().toISOString()});
  guardar();return seg;
}
const tiempoMod=m=>S.sesiones.filter(s=>s.id===m.id).reduce((a,s)=>a+s.seg,0);
const tiempoTag=m=>{const t=tiempoMod(m);return t?`<span class="tag">⏱ ${fmt(t)}</span>`:""};
function tiempoAnalisis(){
  const ses=S.sesiones.filter(s=>s.seg>0);
  if(!ses.length)return `<div class="card"><b>⏱ Tiempo activo</b><p>Aún no hay tiempos. Se miden mientras Victoria resuelve cada sección (se pausa si no toca la pantalla por 90 segundos o cambia de pestaña).</p></div>`;
  let h=`<div class="card"><b>⏱ Tiempo activo total:</b> ${fmtL(ses.reduce((a,s)=>a+s.seg,0))} en ${ses.length} sesiones</div>`;
  for(const [k,a] of Object.entries(AREAS)){
    const sa=ses.filter(s=>s.area===k);if(!sa.length)continue;
    const g={};
    sa.forEach(s=>{const t=tipoAct(s.titulo),o=g[t]=g[t]||{n:0,seg:0,preg:0,ok:0};o.n++;o.seg+=s.seg;o.preg+=s.total;o.ok+=s.ok});
    const f=Object.entries(g).map(([t,o])=>({t,...o,prom:o.preg?o.seg/o.preg:0,pct:o.preg?Math.round(o.ok/o.preg*100):0})).sort((x,y)=>y.prom-x.prom);
    h+=`<div class="card" style="--c:${a.color}"><b>${a.icono} ${a.nombre}</b> · ${fmtL(sa.reduce((x,s)=>x+s.seg,0))}<table><tr><th>Actividad</th><th>Veces</th><th>Tiempo</th><th>Seg/preg.</th><th>Aciertos</th></tr>${f.map(r=>`<tr><td>${esc(r.t)}</td><td>${r.n}</td><td>${fmtL(r.seg)}</td><td>${r.prom.toFixed(1)}</td><td>${r.pct}%</td></tr>`).join("")}</table><small>De la actividad más lenta a la más rápida por pregunta.</small></div>`;
  }
  return h;
}
function exportarTiempos(){
  const f=["fecha","materia","semana","modulo","actividad","segundos","preguntas","aciertos","completo"];
  const r=S.sesiones.map(s=>[s.fecha,s.area,s.semana,s.grupo,s.titulo,s.seg,s.total,s.ok,s.completo].map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(","));
  const b=new Blob(["\ufeff"+[f.join(","),...r].join("\n")],{type:"text/csv"});
  const l=document.createElement("a");l.href=URL.createObjectURL(b);l.download="tiempos-victoria.csv";l.click();
}
let Q=null;
function barajar(p){
  if(p.tipo!=="opcion"||p.opciones.length<4)return p;
  const c=p.opciones[p.correcta],o=[...p.opciones];
  for(let i=o.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[o[i],o[j]]=[o[j],o[i]]}
  return {...p,opciones:o,correcta:o.indexOf(c)};
}
function quiz(id){
  const m=todos().find(x=>x.id===id);
  if(!desbloqueado(m)){alert("🔒 Sección bloqueada. "+razonBloqueo(m));return}
  if(T)cerrarSesion(false);
  Q={m,i:0,aciertos:0,resp:false,tq:[],p:m.preguntas.map(barajar)};
  iniciarTimer();
  pregunta();
}
function pregunta(){
  const {m,i}=Q,p=Q.p[i];
  Q.t0=T?T.seg:0;
  const lec=p.lectura?{t:p.lecturaTitulo,l:p.lectura}:(m.lectura?{t:m.lecturaTitulo,l:m.lectura}:null);
  let h=(lec?`<div class="card lectura"><b>📖 ${esc(lec.t||"Lee con atención")}</b><p>${esc(lec.l)}</p></div>`:"")+`<div class="card"><small>${esc(m.titulo)} · Pregunta ${i+1} de ${m.preguntas.length}</small> <span class="timer" id="timer">⏱ ${fmt(T?T.seg:0)}</span> <button class="sec mini" id="pbtn" onclick="pausar()">${T&&T.manual?"▶ Seguir":"⏸ Pausar"}</button><div class="bar"><div style="width:${i/m.preguntas.length*100}%"></div></div><h3>${esc(p.enunciado)}</h3>`;
  if(p.tipo==="opcion"){h+='<div class="opts">';p.opciones.forEach((o,j)=>h+=`<button class="opt" onclick="responder(${j})">${esc(o)}</button>`);h+='</div>'}
  else h+=`<input id="txt" placeholder="Tu respuesta" onkeydown="if(event.key==='Enter')responder()"><button onclick="responder()">Responder</button>`;
  $("#app").innerHTML=h+`<div id="fb"></div></div><button class="sec" onclick="${volver(m)}">← Salir de la sección</button>`;
}
function responder(j){
  if(Q.resp)return;
  const {m,i}=Q,p=Q.p[i];
  let ok;
  if(p.tipo==="opcion"){ok=j===p.correcta;document.querySelectorAll(".opt").forEach((b,k)=>{if(k===p.correcta)b.classList.add("good");else if(k===j)b.classList.add("bad")})}
  else{const v=norm($("#txt").value);if(!v)return;ok=[].concat(p.correcta).map(norm).includes(v)}
  Q.resp=true;
  Q.tq[i]=T?T.seg-Q.t0:0;
  const key=m.id+"#"+i;
  const primera=!(key in S.respuestas);
  if(primera)S.respuestas[key]=ok?1:0;
  if(ok)Q.aciertos++;
  guardar();
  const nota=ok?(primera?"✅ ¡Correcto! +1 punto":"✅ ¡Correcto! (los puntos solo cuentan en el primer intento)"):`❌ Incorrecto. Respuesta: ${esc(p.tipo==="opcion"?p.opciones[p.correcta]:[].concat(p.correcta)[0])}`;
  $("#fb").innerHTML=`<div class="msg">${nota}${p.explica?"<br><small>"+esc(p.explica)+"</small>":""}</div><button onclick="siguiente()">${i+1<m.preguntas.length?"Siguiente →":"Terminar"}</button>`;
}
function siguiente(){
  Q.i++;Q.resp=false;
  if(Q.i<Q.m.preguntas.length)return pregunta();
  const m=Q.m,tot=m.preguntas.length,segT=T?T.seg:0;cerrarSesion(true);
  S.intentos.push({modulo:m.id,area:m.area,semana:m.semana,fecha:hoy().toISOString(),aciertos:Q.aciertos,total:tot});
  guardar();
  const pct=Q.aciertos/tot,ok=pct>=UMBRAL-1e-9;
  const seq=secuencia(m.area),nx=m.examen?null:seq[seq.indexOf(m)+1];
  const finSemana=nx&&nx.semana!==m.semana;
  let msg;
  if(ok&&m.examen)msg=`<div class="msg good">🎉 ¡Aprobaste el examen mensual con ${pctTxt(pct)}! ¡Felicitaciones, campeona!</div>`;
  else if(ok)msg=`<div class="msg good">✅ ¡Aprobaste con ${pctTxt(pct)}! ${nx?(finSemana?"🎉 ¡Completaste la semana! Se desbloqueó la siguiente.":"Se desbloqueó la siguiente sección."):"¡Completaste todo lo disponible de esta materia!"}</div>`;
  else msg=`<div class="msg bad">Sacaste ${pctTxt(pct)} y necesitas al menos <b>80%</b> para avanzar. ¡No pasa nada! Repite ${m.examen?"el examen":"la sección"} y verás cómo mejoras. 💪</div>`;
  let btns="";
  if(ok&&nx&&desbloqueado(nx))btns+=`<button class="ok" onclick="ir('quiz','${nx.id}')">Siguiente sección →</button> `;
  if(!ok)btns+=`<button class="ok" onclick="ir('quiz','${m.id}')">↻ Repetir</button> `;
  $("#app").innerHTML=`<div class="card"><h2>${ok?"🎉 ¡Sección terminada!":"📘 Sigue practicando"}</h2>${msg}<p>Aciertos: <b>${Q.aciertos}/${tot}</b> (${pctTxt(pct)})</p><p>⏱ Tiempo activo: <b>${fmt(segT)}</b> · ${(segT/tot).toFixed(1)} s por pregunta</p>${btns}<button onclick="${volver(m)}">Volver</button> <button class="sec" onclick="ir('inicio')">Inicio</button></div>`;
}

function progreso(){
  const sems=[...new Set(S.intentos.map(i=>i.semana))].sort((a,b)=>a-b);
  let h=`<h2>📈 Mi progreso</h2>`;
  for(const [k,a] of Object.entries(AREAS)){
    const it=S.intentos.filter(i=>i.area===k);
    const por=sems.map(s=>{const x=it.filter(i=>i.semana===s);const t=x.reduce((a,b)=>a+b.total,0);return t?Math.round(x.reduce((a,b)=>a+b.aciertos,0)/t*100):0});
    h+=`<div class="card" style="--c:${a.color}"><b>${a.icono} ${a.nombre}</b>`;
    h+=sems.length?`<div class="chart">${por.map(p=>`<div style="height:${p}%"><span>${p}%</span></div>`).join("")}</div><div class="lbl">${sems.map(s=>`<div>Sem ${s}</div>`).join("")}</div>`:"<p>Aún sin datos.</p>";
    h+="</div>";
  }
  $("#app").innerHTML=h+`<div class="card">Puntos ganados: <b>${ganados()}</b> · Gastados: <b>${gastados()}</b> · Saldo: <b>${saldo()}</b></div>`+tiempoAnalisis();
}

function canjeHabilitado(){const d=hoy().getDay();return S.canjeLibre||d===0||d===6}
function tienda(){
  let h=`<h2>🎁 Canje de puntos</h2><div class="msg">${canjeHabilitado()?"¡Canje habilitado!":"El canje se habilita sábado y domingo (fin de semana)."} Tu saldo: <b>${saldo()}</b> ⭐</div>`;
  S.premios.forEach(p=>h+=`<div class="card mod"><div><b>${esc(p.nombre)}</b><br><span class="tag">${p.costo} puntos</span></div><button class="ok" ${(!canjeHabilitado()||saldo()<p.costo)?"disabled":""} onclick="canjear('${p.id}')">Canjear</button></div>`);
  $("#app").innerHTML=h;
}
function canjear(id){
  const p=S.premios.find(x=>x.id===id);
  if(!canjeHabilitado()||saldo()<p.costo)return;
  S.canjes.push({premio:p.nombre,costo:p.costo,fecha:hoy().toISOString()});
  guardar();alert("🎉 Canjeaste: "+p.nombre);tienda();
}

function padre(){
  if(!padre.ok){
    $("#app").innerHTML=`<div class="card"><h3>🔒 Zona del padre</h3><input id="pin" type="password" placeholder="PIN (por defecto 1234)"><button onclick="if($('#pin').value===S.pin){padre.ok=true;padre()}else alert('PIN incorrecto')">Entrar</button></div>`;return;
  }
  let h=`<h2>🔒 Panel del padre</h2>
  <div class="card"><h3>Historial de canjes</h3><table>${S.canjes.map(c=>`<tr><td>${new Date(c.fecha).toLocaleDateString()}</td><td>${esc(c.premio)}</td><td>-${c.costo}</td></tr>`).join("")||"<tr><td>Sin canjes</td></tr>"}</table></div>
  ${tiempoAnalisis()}<p><button class="sec" onclick="exportarTiempos()">⬇ Exportar tiempos (CSV)</button></p>
  <div class="card"><h3>Agregar premio</h3><input id="pn" placeholder="Nombre del premio"><input id="pc" type="number" placeholder="Costo en puntos"><button onclick="addPremio()">Agregar</button></div>
  <div class="card"><h3>Agregar módulos (JSON)</h3><textarea id="mj" placeholder='[{"id":"mat-s2-x","area":"matematicas","semana":2,"titulo":"...","preguntas":[...]}]'></textarea><button onclick="addMod()">Cargar módulos</button></div>
  <div class="card"><h3>Opciones</h3><label><input type="checkbox" style="width:auto" ${S.canjeLibre?"checked":""} onchange="S.canjeLibre=this.checked;guardar()"> Permitir canje cualquier día</label><br><label><input type="checkbox" style="width:auto" ${S.sinBloqueo?"checked":""} onchange="S.sinBloqueo=this.checked;guardar()"> Desactivar bloqueos y requisito de 80% (modo prueba)</label>
  <p><button class="sec" onclick="exportar()">⬇ Exportar respaldo</button> <button class="sec" onclick="reiniciar()">♻ Reiniciar semana 1</button></p></div>`;
  $("#app").innerHTML=h;
}
function addPremio(){const n=$("#pn").value.trim(),c=+$("#pc").value;if(!n||!c)return;S.premios.push({id:"p"+Date.now(),nombre:n,costo:c});guardar();padre()}
function addMod(){try{const a=JSON.parse($("#mj").value);S.modulosExtra.push(...[].concat(a));guardar();alert("Módulos cargados");padre()}catch(e){alert("JSON inválido: "+e.message)}}
function exportar(){const b=new Blob([JSON.stringify(S,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="respaldo-victoria.json";a.click()}
function reiniciar(){if(confirm("¿Reiniciar el calendario a semana 1? Los puntos se conservan.")){S.inicio=hoy().toISOString();guardar();padre()}}

guardar();ir("inicio");
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js?v=10").catch(()=>{});

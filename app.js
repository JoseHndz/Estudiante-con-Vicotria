const KEY="victoria_v1";
const $=s=>document.querySelector(s);
const hoy=()=>new Date();
let S=JSON.parse(localStorage.getItem(KEY)||"null")||{inicio:hoy().toISOString(),pin:"1234",respuestas:{},intentos:[],canjes:[],premios:PREMIOS_INICIALES,modulosExtra:[],canjeLibre:false};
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
function subMenu(v,arg){
  const el=$("#sub");
  if(v!=="inicio"&&v!=="area"){el.innerHTML="";return}
  el.innerHTML=Object.entries(AREAS).map(([k,a])=>`<button class="${v==="area"&&arg===k?"act":""}" style="background:${a.color}" onclick="ir('area','${k}')">${a.icono} ${a.nombre}</button>`).join("");
}
function ir(v,arg){({inicio,area,quiz,progreso,tienda,padre}[v])(arg);subMenu(v,arg);window.scrollTo(0,0)}

function inicio(){
  const sem=semanaActual();
  let h=`<div class="card"><h2>¡Hola, Victoria! 👋</h2><p>Toca una materia para ver sus módulos. Semana ${sem}. Resuelve los módulos, gana 1 punto por cada respuesta correcta y canjéalos al final de la semana.</p></div><div class="grid">`;
  for(const [k,a] of Object.entries(AREAS)){
    const ms=todos().filter(m=>m.area===k&&m.semana===sem);
    const hechos=ms.filter(completado).length;
    const pct=ms.length?Math.round(hechos/ms.length*100):0;
    h+=`<div class="card area" style="--c:${a.color}" onclick="ir('area','${k}')"><div class="ic">${a.icono}</div><h3>${a.nombre}</h3><small>${hechos}/${ms.length} módulos esta semana</small><p><button>Entrar →</button></p><div class="bar"><div style="width:${pct}%"></div></div></div>`;
  }
  $("#app").innerHTML=h+"</div>";
}

function area(k){
  const a=AREAS[k],sem=semanaActual();
  const ms=todos().filter(m=>m.area===k).sort((x,y)=>x.semana-y.semana);
  let h=`<h2>${a.icono} ${a.nombre}</h2>`;
  if(!ms.length)h+="<p>Aún no hay módulos.</p>";
  const grupos={};
  ms.forEach(m=>{const g=m.grupo||("Semana "+m.semana);(grupos[g]=grupos[g]||[]).push(m)});
  let abierto=false;
  for(const [g,lista] of Object.entries(grupos)){
    const tot=lista.reduce((s,m)=>s+m.preguntas.length,0),ganado=lista.reduce((s,m)=>s+puntosModulo(m),0);
    const hechos=lista.filter(completado).length;
    const abrir=!abierto&&hechos<lista.length;if(abrir)abierto=true;
    h+=`<details class="card" ${abrir?"open":""}><summary><b>${esc(g)}</b> <span class="tag">${hechos}/${lista.length} secciones</span> <span class="tag done">⭐ ${ganado}/${tot}</span></summary>`;
    lista.forEach(m=>{
      const bloq=m.semana>sem;
      h+=`<div class="mod sec"><div>${m.icono||"📘"} <b>${esc(m.titulo)}</b><br><span class="tag">${m.preguntas.length} preguntas</span> ${completado(m)?`<span class="tag done">✔ ${puntosModulo(m)}/${m.preguntas.length} pts</span>`:""}</div>
      <button ${bloq?"disabled":""} onclick="ir('quiz','${m.id}')">${bloq?"🔒 Próximamente":completado(m)?"Repasar":"Empezar"}</button></div>`;
    });
    h+="</details>";
  }
  $("#app").innerHTML=h+`<button class="sec" onclick="ir('inicio')">← Volver</button>`;
}

let Q=null;
function quiz(id){
  const m=todos().find(x=>x.id===id);
  Q={m,i:0,aciertos:0,resp:false};
  pregunta();
}
function pregunta(){
  const {m,i}=Q,p=m.preguntas[i];
  let h=`<div class="card"><small>${esc(m.titulo)} · Pregunta ${i+1} de ${m.preguntas.length}</small><div class="bar"><div style="width:${i/m.preguntas.length*100}%"></div></div><h3>${esc(p.enunciado)}</h3>`;
  if(p.tipo==="opcion"){h+='<div class="opts">';p.opciones.forEach((o,j)=>h+=`<button class="opt" onclick="responder(${j})">${esc(o)}</button>`);h+='</div>'}
  else h+=`<input id="txt" placeholder="Tu respuesta" onkeydown="if(event.key==='Enter')responder()"><button onclick="responder()">Responder</button>`;
  $("#app").innerHTML=h+`<div id="fb"></div></div><button class="sec" onclick="ir('area','${m.area}')">← Salir del módulo</button>`;
}
function responder(j){
  if(Q.resp)return;
  const {m,i}=Q,p=m.preguntas[i];
  let ok;
  if(p.tipo==="opcion"){ok=j===p.correcta;document.querySelectorAll(".opt").forEach((b,k)=>{if(k===p.correcta)b.classList.add("good");else if(k===j)b.classList.add("bad")})}
  else{const v=norm($("#txt").value);if(!v)return;ok=[].concat(p.correcta).map(norm).includes(v)}
  Q.resp=true;
  const key=m.id+"#"+i;
  const primera=!(key in S.respuestas);
  if(primera)S.respuestas[key]=ok?1:0;
  if(ok)Q.aciertos++;
  guardar();
  const nota=ok?(primera?"✅ ¡Correcto! +1 punto":"✅ ¡Correcto! (los puntos solo cuentan en el primer intento)"):`❌ Incorrecto. Respuesta: ${esc(p.tipo==="opcion"?p.opciones[p.correcta]:[].concat(p.correcta)[0])}`;
  $("#fb").innerHTML=`<div class="msg">${nota}</div><button onclick="siguiente()">${i+1<m.preguntas.length?"Siguiente →":"Terminar"}</button>`;
}
function siguiente(){
  Q.i++;Q.resp=false;
  if(Q.i<Q.m.preguntas.length)return pregunta();
  S.intentos.push({modulo:Q.m.id,area:Q.m.area,semana:Q.m.semana,fecha:hoy().toISOString(),aciertos:Q.aciertos,total:Q.m.preguntas.length});
  guardar();
  $("#app").innerHTML=`<div class="card"><h2>🎉 ¡Módulo terminado!</h2><p>Aciertos: <b>${Q.aciertos}/${Q.m.preguntas.length}</b></p><button onclick="ir('area','${Q.m.area}')">Volver a la materia</button> <button class="sec" onclick="ir('inicio')">Inicio</button></div>`;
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
  $("#app").innerHTML=h+`<div class="card">Puntos ganados: <b>${ganados()}</b> · Gastados: <b>${gastados()}</b> · Saldo: <b>${saldo()}</b></div>`;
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
  <div class="card"><h3>Agregar premio</h3><input id="pn" placeholder="Nombre del premio"><input id="pc" type="number" placeholder="Costo en puntos"><button onclick="addPremio()">Agregar</button></div>
  <div class="card"><h3>Agregar módulos (JSON)</h3><textarea id="mj" placeholder='[{"id":"mat-s2-x","area":"matematicas","semana":2,"titulo":"...","preguntas":[...]}]'></textarea><button onclick="addMod()">Cargar módulos</button></div>
  <div class="card"><h3>Opciones</h3><label><input type="checkbox" style="width:auto" ${S.canjeLibre?"checked":""} onchange="S.canjeLibre=this.checked;guardar()"> Permitir canje cualquier día</label>
  <p><button class="sec" onclick="exportar()">⬇ Exportar respaldo</button> <button class="sec" onclick="reiniciar()">♻ Reiniciar semana 1</button></p></div>`;
  $("#app").innerHTML=h;
}
function addPremio(){const n=$("#pn").value.trim(),c=+$("#pc").value;if(!n||!c)return;S.premios.push({id:"p"+Date.now(),nombre:n,costo:c});guardar();padre()}
function addMod(){try{const a=JSON.parse($("#mj").value);S.modulosExtra.push(...[].concat(a));guardar();alert("Módulos cargados");padre()}catch(e){alert("JSON inválido: "+e.message)}}
function exportar(){const b=new Blob([JSON.stringify(S,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="respaldo-victoria.json";a.click()}
function reiniciar(){if(confirm("¿Reiniciar el calendario a semana 1? Los puntos se conservan.")){S.inicio=hoy().toISOString();guardar();padre()}}

guardar();ir("inicio");
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js?v=4").catch(()=>{});

const DB_NAME = "SMK BALING_JadualWaktu_2027";
const DB_VERSION = 1;
const STORES = ["teachers", "classes", "subjects", "settings"];
let db, activeStore = null, editingId = null, importTarget = null;

const $ = id => document.getElementById(id);
const uid = () => crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now() + "-" + Math.random().toString(16).slice(2);

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = e => {
      const d = e.target.result;
      if (!d.objectStoreNames.contains("teachers")) d.createObjectStore("teachers", {keyPath:"id"});
      if (!d.objectStoreNames.contains("classes")) d.createObjectStore("classes", {keyPath:"id"});
      if (!d.objectStoreNames.contains("subjects")) d.createObjectStore("subjects", {keyPath:"id"});
      if (!d.objectStoreNames.contains("settings")) d.createObjectStore("settings", {keyPath:"key"});
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function all(store) {
  return new Promise((resolve,reject) => {
    const r=db.transaction(store,"readonly").objectStore(store).getAll();
    r.onsuccess=()=>resolve(r.result); r.onerror=()=>reject(r.error);
  });
}
function put(store, value) {
  return new Promise((resolve,reject) => {
    const tx=db.transaction(store,"readwrite"); tx.objectStore(store).put(value);
    tx.oncomplete=()=>resolve(); tx.onerror=()=>reject(tx.error);
  });
}
function remove(store,id) {
  return new Promise((resolve,reject) => {
    const tx=db.transaction(store,"readwrite"); tx.objectStore(store).delete(id);
    tx.oncomplete=()=>resolve(); tx.onerror=()=>reject(tx.error);
  });
}
function toast(msg) {
  const el=$("toast"); el.textContent=msg; el.classList.add("show");
  setTimeout(()=>el.classList.remove("show"),2400);
}
function escapeHTML(v="") {
  return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function showPage(page) {
  document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));
  $("page-"+page).classList.remove("hidden");
  document.querySelectorAll(".nav-item[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  renderPage(page);
}
document.querySelectorAll(".nav-item[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.goto)));

async function renderDashboard() {
  const [t,c,s]=await Promise.all([all("teachers"),all("classes"),all("subjects")]);
  $("countTeachers").textContent=t.length; $("countClasses").textContent=c.length; $("countSubjects").textContent=s.length;
  const filled=[t.length,c.length,s.length].filter(Boolean).length;
  $("dataProgress").textContent=filled+" daripada 3 kategori diisi";
  $("progressBar").style.width=(filled/3*100)+"%";
}
async function renderPage(page) {
  if(page==="dashboard") return renderDashboard();
  if(page==="settings") {
    const saved=(await all("settings")).find(x=>x.key==="school");
    if(saved){$("schoolName").value=saved.name||"SMK Baling";$("schoolYear").value=saved.year||2027;$("schoolDays").value=saved.days||5;$("firstDay").value=saved.firstDay||"Ahad";$("slotsPerDay").value=saved.slotsPerDay||"";$("schoolStart").value=saved.start||"";$("periodMinutes").value=saved.periodMinutes||"";}
    return;
  }
  const configs={
    teachers:{store:"teachers",tbody:"teacherRows",search:"teacherSearch",cols:["code","name"],empty:3},
    classes:{store:"classes",tbody:"classRows",search:"classSearch",cols:["form","code","name"],empty:4},
    subjects:{store:"subjects",tbody:"subjectRows",search:"subjectSearch",cols:["code","name","forms","periods"],empty:5}
  };
  const cfg=configs[page]; if(!cfg) return;
  const rows=await all(cfg.store), q=$(cfg.search).value.toLowerCase();
  const filtered=rows.filter(r=>cfg.cols.some(k=>String(r[k]??"").toLowerCase().includes(q)));
  const body=$(cfg.tbody);
  if(!filtered.length){body.innerHTML=`<tr><td colspan="${cfg.empty}" class="empty">Belum ada rekod. Gunakan butang tambah atau import CSV.</td></tr>`;return;}
  body.innerHTML=filtered.map(r=>{
    const cells=cfg.cols.map(k=>`<td>${escapeHTML(Array.isArray(r[k])?r[k].join(", "):r[k])}</td>`).join("");
    return `<tr>${cells}<td><div class="row-actions"><button data-edit="${r.id}">Edit</button><button data-delete="${r.id}">Padam</button></div></td></tr>`;
  }).join("");
  body.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>openRecord(page,filtered.find(r=>r.id===b.dataset.edit)));
  body.querySelectorAll("[data-delete]").forEach(b=>b.onclick=async()=>{if(confirm("Padam rekod ini?")){await remove(cfg.store,b.dataset.delete);renderPage(page);toast("Rekod dipadam");}});
}
["teacherSearch","classSearch","subjectSearch"].forEach(id=>$(id).addEventListener("input",()=>renderPage(id.replace("Search","").replace("teacher","teachers").replace("class","classes").replace("subject","subjects"))));

function field(label,name,type="text",value="",extra={}) {
  const req=extra.required?"required":"";
  if(type==="select") return `<label>${label}<select name="${name}" ${req}>${extra.options.map(o=>`<option value="${escapeHTML(o.value)}" ${String(value)===String(o.value)?"selected":""}>${escapeHTML(o.label)}</option>`).join("")}</select></label>`;
  return `<label>${label}<input name="${name}" type="${type}" value="${escapeHTML(value)}" ${req} ${extra.min!==undefined?`min="${extra.min}"`:""} ${extra.max!==undefined?`max="${extra.max}"`:""} placeholder="${extra.placeholder||""}"></label>`;
}
function openRecord(type,record=null) {
  activeStore=type; editingId=record?.id||null;
  const schemas={
    teachers:[field("Kod guru","code","text",record?.code||"",{required:true}),field("Nama penuh guru","name","text",record?.name||"",{required:true})],
    classes:[field("Tingkatan","form","select",record?.form||"1",{required:true,options:[1,2,3,4,5].map(n=>({value:n,label:"Tingkatan "+n}))}),field("Kod kelas","code","text",record?.code||"",{required:true}),field("Nama kelas","name","text",record?.name||"",{required:true})],
    subjects:[field("Kod subjek","code","text",record?.code||""),field("Nama mata pelajaran","name","text",record?.name||"",{required:true}),field("Tingkatan ditawarkan","forms","text",record?.forms||"1,2,3,4,5",{required:true,placeholder:"Contoh: 1,2,3,4,5"}),field("Waktu seminggu","periods","number",record?.periods??0,{required:true,min:0,max:50})]
  };
  $("dialogTitle").textContent=(record?"Kemaskini ":"Tambah ")+({teachers:"guru",classes:"kelas",subjects:"mata pelajaran"}[type]);
  $("dialogFields").innerHTML=schemas[type].join("");
  $("recordDialog").showModal();
}
$("addTeacher").onclick=()=>openRecord("teachers");
$("addClass").onclick=()=>openRecord("classes");
$("addSubject").onclick=()=>openRecord("subjects");

$("saveRecord").addEventListener("click",async e=>{
  e.preventDefault();
  const form=$("recordForm"); if(!form.reportValidity())return;
  const data=Object.fromEntries(new FormData(form).entries());
  if(activeStore==="classes") data.form=Number(data.form);
  if(activeStore==="subjects"){data.periods=Number(data.periods);data.forms=data.forms.split(",").map(x=>x.trim()).filter(Boolean);}
  data.id=editingId||uid();
  if(activeStore==="teachers") data.code=data.code.trim().toUpperCase();
  await put(activeStore,data); $("recordDialog").close(); form.reset();
  renderPage(activeStore); renderDashboard(); toast("Rekod berjaya disimpan");
});
["teacherCsv","classCsv","subjectCsv"].forEach(id=>$(id).onclick=()=>{
  importTarget=id==="teacherCsv"?"teachers":id==="classCsv"?"classes":"subjects";
  $("csvFile").click();
});
$("csvFile").onchange=async e=>{
  const file=e.target.files[0]; if(!file)return;
  const text=await file.text(); const lines=text.replace(/^\uFEFF/,"").split(/\r?\n/).filter(Boolean);
  const parse=line=>{const out=[];let cur="",quoted=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'&&line[i+1]==='"'&&quoted){cur+='"';i++;}else if(ch==='"'){quoted=!quoted;}else if(ch===","&&!quoted){out.push(cur.trim());cur="";}else{cur+=ch;}}out.push(cur.trim());return out;};
  const header=parse(lines.shift()).map(x=>x.toLowerCase());
  let count=0;
  for(const line of lines){
    const vals=parse(line), row={id:uid()};
    header.forEach((h,i)=>row[h]=vals[i]??"");
    if(importTarget==="classes") row.form=Number(row.form);
    if(importTarget==="subjects"){row.periods=Number(row.periods||0);row.forms=(row.forms||"").split(/[;|]/).map(x=>x.trim()).filter(Boolean);}
    if(importTarget==="teachers" && row.code) row.code=row.code.toUpperCase();
    if((importTarget==="teachers"&&row.code&&row.name)||(importTarget==="classes"&&row.form&&row.code&&row.name)||(importTarget==="subjects"&&row.name)) {await put(importTarget,row);count++;}
  }
  e.target.value="";renderPage(importTarget);renderDashboard();toast(count+" rekod diimport");
};
$("saveSettings").onclick=async()=>{
  const data={key:"school",name:$("schoolName").value,year:Number($("schoolYear").value),days:Number($("schoolDays").value),firstDay:$("firstDay").value,slotsPerDay:Number($("slotsPerDay").value)||15,slotPriority:$("slotPriority").value,start:$("schoolStart").value,periodMinutes:Number($("periodMinutes").value)||null};
  await put("settings",data);toast("Tetapan sekolah disimpan");
};
async function exportBackup(){
  const data={app:DB_NAME,version:DB_VERSION,exportedAt:new Date().toISOString(),teachers:await all("teachers"),classes:await all("classes"),subjects:await all("subjects"),settings:await all("settings")};
  const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="SMK BALING_JadualWaktu_2027_Backup.json";a.click();URL.revokeObjectURL(a.href);
}
$("backupBtn").onclick=exportBackup;
$("restoreBtn").onclick=()=>$("backupFile").click();
$("backupFile").onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{const d=JSON.parse(await f.text());for(const store of ["teachers","classes","subjects","settings"])for(const r of d[store]||[])await put(store,r);toast("Sandaran berjaya dipulihkan");renderDashboard();renderPage("teachers");}
  catch(err){alert("Fail sandaran tidak sah.");}e.target.value="";
};
async function init(){
  db=await openDB();
  const savedSettings=(await all("settings")).find(x=>x.key==="school");
  if(savedSettings){
    $("schoolName").value=savedSettings.name||"SMK Baling";
    $("schoolYear").value=savedSettings.year||2027;
    $("schoolDays").value=String(savedSettings.days||5);
    $("firstDay").value=savedSettings.firstDay||"Ahad";
    $("slotsPerDay").value=savedSettings.slotsPerDay||15;
    $("slotPriority").value=savedSettings.slotPriority||"early";
    $("schoolStart").value=savedSettings.start||"";
    $("periodMinutes").value=savedSettings.periodMinutes||"";
  }
  await renderDashboard();
  if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
  $("connection").textContent=navigator.onLine?"● Dalam talian (data setempat)":"● Mod luar talian";
  window.addEventListener("online",()=>{$("connection").textContent="● Dalam talian (data setempat)";});
  window.addEventListener("offline",()=>{$("connection").textContent="● Mod luar talian";});
}
init().catch(err=>{console.error(err);alert("Pangkalan data tidak dapat dibuka. Cuba gunakan pelayar terkini.");});

import {
  auth, signInWithGoogle, signOutUser, watchAuth, ensurePendingProfile, getMyAccess,
  getRecords, saveRecord, deleteRecord, getApprovedUsers, setUserApproval
} from "./firebase/firebase-client.js";

let currentUser=null, profile=null, activeStore=null, editingId=null, importTarget=null;
const $ = id => document.getElementById(id);
const uid = () => crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now() + "-" + Math.random().toString(16).slice(2);
const stores=["teachers","classes","subjects","settings"];
const isAdmin=()=>profile?.role==="admin" && profile?.status==="approved";
const canEdit=()=>isAdmin();

function toast(msg) {
  const el=$("toast"); el.textContent=msg; el.classList.add("show");
  setTimeout(()=>el.classList.remove("show"),2400);
}
function escapeHTML(v="") {
  return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function setAuthMessage(msg){$("authMessage").textContent=msg;}
function showGate(message){
  $("authGate").hidden=false; $("appTopbar").hidden=true; $("appShell").hidden=true;
  if(message)setAuthMessage(message);
}
function showApplication(){
  $("authGate").hidden=true; $("appTopbar").hidden=false; $("appShell").hidden=false;
  $("userBadge").textContent=(currentUser.displayName||currentUser.email)+" · "+(isAdmin()?"Pentadbir":"Guru");
  $("usersNav").hidden=!isAdmin();
  $("backupBtn").hidden=!isAdmin();
  $("connection").textContent="● Firebase · Dalam talian";
  document.querySelectorAll(".admin-only").forEach(el=>el.hidden=!isAdmin());
  ["addTeacher","addClass","addSubject","teacherCsv","classCsv","subjectCsv"].forEach(id=>{const el=$(id);if(el)el.hidden=!isAdmin();});
}
async function records(store){return getRecords(store);}
async function renderDashboard() {
  const [t,c,s]=await Promise.all([records("teachers"),records("classes"),records("subjects")]);
  $("countTeachers").textContent=t.length; $("countClasses").textContent=c.length; $("countSubjects").textContent=s.length;
  const filled=[t.length,c.length,s.length].filter(Boolean).length;
  $("dataProgress").textContent=filled+" daripada 3 kategori diisi";
  $("progressBar").style.width=(filled/3*100)+"%";
}
function showPage(page) {
  document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));
  $("page-"+page).classList.remove("hidden");
  document.querySelectorAll(".nav-item[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  renderPage(page).catch(handleError);
}
document.querySelectorAll(".nav-item[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.goto)));

async function renderPage(page) {
  if(page==="dashboard") return renderDashboard();
  if(page==="users") return renderUsers();
  if(page==="settings") {
    const saved=(await records("settings")).find(x=>x.id==="school"||x.key==="school");
    if(saved){
      $("schoolName").value=saved.name||"SMK Baling"; $("schoolYear").value=saved.year||2027;
      $("schoolDays").value=String(saved.days||5); $("firstDay").value=saved.firstDay||"Ahad";
      $("slotsPerDay").value=saved.slotsPerDay||15; $("slotPriority").value=saved.slotPriority||"early";
      $("schoolStart").value=saved.start||""; $("periodMinutes").value=saved.periodMinutes||"";
    }
    $("saveSettings").hidden=!canEdit(); return;
  }
  const configs={
    teachers:{store:"teachers",tbody:"teacherRows",search:"teacherSearch",cols:["code","name"],empty:3},
    classes:{store:"classes",tbody:"classRows",search:"classSearch",cols:["form","code","name"],empty:4},
    subjects:{store:"subjects",tbody:"subjectRows",search:"subjectSearch",cols:["code","name","forms","periods"],empty:5}
  };
  const cfg=configs[page]; if(!cfg)return;
  const rows=await records(cfg.store), q=$(cfg.search).value.toLowerCase();
  const filtered=rows.filter(r=>cfg.cols.some(k=>String(r[k]??"").toLowerCase().includes(q)));
  const body=$(cfg.tbody);
  if(!filtered.length){body.innerHTML=`<tr><td colspan="${cfg.empty}" class="empty">Belum ada rekod. ${canEdit()?"Gunakan butang tambah atau import CSV.":"Tiada rekod tersedia."}</td></tr>`;return;}
  body.innerHTML=filtered.map(r=>{
    const cells=cfg.cols.map(k=>`<td>${escapeHTML(Array.isArray(r[k])?r[k].join(", "):r[k])}</td>`).join("");
    const actions=canEdit()?`<div class="row-actions"><button data-edit="${escapeHTML(r.id)}">Edit</button><button data-delete="${escapeHTML(r.id)}">Padam</button></div>`:"<span class='muted'>Paparan sahaja</span>";
    return `<tr>${cells}<td>${actions}</td></tr>`;
  }).join("");
  if(canEdit()){
    body.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>openRecord(page,filtered.find(r=>r.id===b.dataset.edit)));
    body.querySelectorAll("[data-delete]").forEach(b=>b.onclick=async()=>{if(confirm("Padam rekod ini?")){await deleteRecord(cfg.store,b.dataset.delete);await renderPage(page);await renderDashboard();toast("Rekod dipadam");}});
  }
}
async function renderUsers(){
  if(!isAdmin())return;
  const users=await getApprovedUsers(), body=$("userRows");
  if(!users.length){body.innerHTML='<tr><td colspan="5" class="empty">Belum ada permohonan pengguna.</td></tr>';return;}
  body.innerHTML=users.map(u=>{
    const status=u.status||"pending", role=u.role||"teacher";
    const actions=status==="pending"
      ? `<div class="row-actions"><button class="approve" data-approve="${escapeHTML(u.uid)}">Luluskan</button><button class="reject" data-reject="${escapeHTML(u.uid)}">Tolak</button></div>`
      : `<span class="muted">${status==="approved"?"Tiada tindakan":"Ditolak"}</span>`;
    return `<tr><td>${escapeHTML(u.displayName||"-")}</td><td>${escapeHTML(u.email||"-")}</td><td>${escapeHTML(status)}</td><td>${escapeHTML(role)}</td><td>${actions}</td></tr>`;
  }).join("");
  body.querySelectorAll("[data-approve]").forEach(b=>b.onclick=async()=>{await setUserApproval(b.dataset.approve,true,"teacher");await renderUsers();toast("Akaun guru diluluskan");});
  body.querySelectorAll("[data-reject]").forEach(b=>b.onclick=async()=>{if(confirm("Tolak permohonan akaun ini?")){await setUserApproval(b.dataset.reject,false,"teacher");await renderUsers();toast("Permohonan ditolak");}});
}
["teacherSearch","classSearch","subjectSearch"].forEach(id=>$(id).addEventListener("input",()=>renderPage(id.replace("Search","").replace("teacher","teachers").replace("class","classes").replace("subject","subjects")).catch(handleError)));

function field(label,name,type="text",value="",extra={}) {
  const req=extra.required?"required":"";
  if(type==="select") return `<label>${label}<select name="${name}" ${req}>${extra.options.map(o=>`<option value="${escapeHTML(o.value)}" ${String(value)===String(o.value)?"selected":""}>${escapeHTML(o.label)}</option>`).join("")}</select></label>`;
  return `<label>${label}<input name="${name}" type="${type}" value="${escapeHTML(value)}" ${req} ${extra.min!==undefined?`min="${extra.min}"`:""} ${extra.max!==undefined?`max="${extra.max}"`:""} placeholder="${extra.placeholder||""}"></label>`;
}
function openRecord(type,record=null) {
  if(!canEdit())return;
  activeStore=type; editingId=record?.id||null;
  const schemas={
    teachers:[field("Kod guru","code","text",record?.code||"",{required:true}),field("Nama penuh guru","name","text",record?.name||"",{required:true})],
    classes:[field("Tingkatan","form","select",record?.form||"1",{required:true,options:[1,2,3,4,5].map(n=>({value:n,label:"Tingkatan "+n}))}),field("Kod kelas","code","text",record?.code||"",{required:true}),field("Nama kelas","name","text",record?.name||"",{required:true})],
    subjects:[field("Kod subjek","code","text",record?.code||""),field("Nama mata pelajaran","name","text",record?.name||"",{required:true}),field("Tingkatan ditawarkan","forms","text",Array.isArray(record?.forms)?record.forms.join(","):record?.forms||"1,2,3,4,5",{required:true,placeholder:"Contoh: 1,2,3,4,5"}),field("Waktu seminggu","periods","number",record?.periods??0,{required:true,min:0,max:50})]
  };
  $("dialogTitle").textContent=(record?"Kemaskini ":"Tambah ")+({teachers:"guru",classes:"kelas",subjects:"mata pelajaran"}[type]);
  $("dialogFields").innerHTML=schemas[type].join(""); $("recordDialog").showModal();
}
$("addTeacher").onclick=()=>openRecord("teachers");
$("addClass").onclick=()=>openRecord("classes");
$("addSubject").onclick=()=>openRecord("subjects");

$("saveRecord").addEventListener("click",async e=>{
  e.preventDefault(); if(!canEdit())return;
  const form=$("recordForm"); if(!form.reportValidity())return;
  const data=Object.fromEntries(new FormData(form).entries());
  if(activeStore==="classes")data.form=Number(data.form);
  if(activeStore==="subjects"){data.periods=Number(data.periods);data.forms=data.forms.split(",").map(x=>x.trim()).filter(Boolean);}
  data.id=editingId||uid(); if(activeStore==="teachers")data.code=data.code.trim().toUpperCase();
  try{await saveRecord(activeStore,data);$("recordDialog").close();form.reset();await renderPage(activeStore);await renderDashboard();toast("Rekod berjaya disimpan ke Firestore");}
  catch(err){handleError(err);}
});
["teacherCsv","classCsv","subjectCsv"].forEach(id=>$(id).onclick=()=>{
  if(!canEdit())return;
  importTarget=id==="teacherCsv"?"teachers":id==="classCsv"?"classes":"subjects"; $("csvFile").click();
});
$("csvFile").onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try{
    const text=await file.text(), lines=text.replace(/^\uFEFF/,"").split(/\r?\n/).filter(Boolean);
    const parse=line=>{const out=[];let cur="",quoted=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'&&line[i+1]==='"'&&quoted){cur+='"';i++;}else if(ch==='"'){quoted=!quoted;}else if(ch===","&&!quoted){out.push(cur.trim());cur="";}else cur+=ch;}out.push(cur.trim());return out;};
    const header=parse(lines.shift()).map(x=>x.toLowerCase());let count=0;
    for(const line of lines){const vals=parse(line),row={id:uid()};header.forEach((h,i)=>row[h]=vals[i]??"");
      if(importTarget==="classes")row.form=Number(row.form);
      if(importTarget==="subjects"){row.periods=Number(row.periods||0);row.forms=(row.forms||"").split(/[;|]/).map(x=>x.trim()).filter(Boolean);}
      if(importTarget==="teachers"&&row.code)row.code=row.code.toUpperCase();
      if((importTarget==="teachers"&&row.code&&row.name)||(importTarget==="classes"&&row.form&&row.code&&row.name)||(importTarget==="subjects"&&row.name)){await saveRecord(importTarget,row);count++;}
    }
    await renderPage(importTarget);await renderDashboard();toast(count+" rekod diimport ke Firestore");
  }catch(err){handleError(err);}finally{e.target.value="";}
};
$("saveSettings").onclick=async()=>{
  if(!canEdit())return;
  const data={id:"school",key:"school",name:$("schoolName").value,year:Number($("schoolYear").value),days:Number($("schoolDays").value),firstDay:$("firstDay").value,slotsPerDay:Number($("slotsPerDay").value)||15,slotPriority:$("slotPriority").value,start:$("schoolStart").value,periodMinutes:Number($("periodMinutes").value)||null};
  try{await saveRecord("settings",data);toast("Tetapan sekolah disimpan ke Firestore");}catch(err){handleError(err);}
};
async function exportBackup(){
  if(!isAdmin())return;
  const data={app:"SMK Baling Jadual Waktu 2027",exportedAt:new Date().toISOString()};
  for(const store of stores)data[store]=await records(store);
  const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="SMK_Baling_JadualWaktu_2027_Backup.json";a.click();URL.revokeObjectURL(a.href);
}
$("backupBtn").onclick=()=>exportBackup().catch(handleError);
$("signOutBtn").onclick=()=>signOutUser().catch(handleError);
$("googleSignIn").onclick=async()=>{
  $("googleSignIn").disabled=true;setAuthMessage("Membuka log masuk Google...");
  try{await signInWithGoogle();}catch(err){setAuthMessage("Log masuk tidak berjaya: "+(err.message||err));}
  finally{$("googleSignIn").disabled=false;}
};
async function handleUser(user){
  currentUser=user;
  if(!user){profile=null;showGate("Log masuk menggunakan akaun Google yang diluluskan pentadbir.");return;}
  try{
    profile=await getMyAccess(user.uid);
    if(!profile)profile=await ensurePendingProfile(user);
    if(profile.status!=="approved"){
      showGate(profile.status==="rejected"?"Permohonan akses anda ditolak. Hubungi pentadbir sekolah.":"Akaun anda telah direkodkan. Sila tunggu kelulusan pentadbir SMK Baling.");
      return;
    }
    showApplication();await renderDashboard();showPage("dashboard");
  }catch(err){showGate("Tidak dapat menyemak kebenaran akaun. Semak Firestore Rules dan sambungan Internet.");handleError(err);}
}
function handleError(err){
  console.error(err);
  const msg=err?.code==="permission-denied"?"Akses ditolak. Semak status kelulusan akaun dan Firestore Rules.":(err?.message||"Ralat tidak diketahui.");
  toast(msg);
}
watchAuth(user=>handleUser(user));
if("serviceWorker" in navigator && location.protocol.startsWith("http")){
  navigator.serviceWorker.register("./sw.js").catch(err=>console.warn("Service worker:",err));
}

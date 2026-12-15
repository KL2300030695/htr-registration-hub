(() => {
"use strict";
// Public site intentionally contains NO real student data.
// Real records may be loaded only from a user-selected file into tab memory.
const DEMO = {
 dept:"CSE",group:"E",cluster:2,skill:"S2",practical:"S9",batch:"DEMO-01",
 notes:"This is fictional demo content. Project credits and C14 applicability require official verification.",
 courses:[
  ["C0","DEMO-CAPSTONE","Capstone Project (HTR)","S2 / S9",null,"Assigned project source"],
  ["C7",null,"Open Elective – 3","Choose from available options",3,"Pending source; section options only"],
  ["C3","DEMO-MGMT","Basics of Marketing for Engineers","Example section options",4,"Pending source; section options only"],
  ["C4","DEMO-VALUES","Human Values","Example section options",2,"Pending source; section options only"]
 ],
 verify:[["Demo values","Not actual student allocations"],["Project credits","Check official notification"]]
};
const practicalFaculty = {"S1":"Dr. Shanmughan","S2":"Dr. Nilu Singh","S3":"Dr. Devulapalli V.A. Rama Sastry","S4":"Dr. Kolluru Venkata Ratnam","S5":"Dr. Govind Divakaran","S6":"Dr. Manoharmayum Dolpriya Devi","S7":"Dr. Akhilesh Kumar Dubey","S8":"Dr. Vivekananthan Venkateswaran","S9":"Dr. Monoj Sutradhar","S10":"Mr. T T Rajeswar Rao","S11":"Mr. VENKATASAICHANDRAKANTH"};
const practicalLabel = v => practicalFaculty[v] ? v+" — "+practicalFaculty[v] : show(v);
const el = id => document.getElementById(id);
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g,ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const show = v => v == null || String(v).trim()==="" ? "Not specified" : String(v).trim();
const safeString = v => typeof v==="string" || typeof v==="number" ? String(v) : "";
const maskId = value => String(value).slice(0,3) + "•••" + String(value).slice(-4);
let erpReview=null;
let records=null, student=null, studentId="", demoMode=false, filter="all", ticks=new Set(), toastTimeout;
function notify(msg,error=false){
 const box=el("message");box.className="message"+(error?" error":"");box.textContent=msg;
}
function toast(msg){
 const box=el("toast");box.textContent=msg;box.classList.add("show");
 clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>box.classList.remove("show"),3000);
}
function validateDataset(data){
 if(!data||Array.isArray(data)||typeof data!=="object") throw Error("Expected an object keyed by 10-digit registration numbers.");
 const entries=Object.entries(data);
 if(entries.length<1||entries.length>10000) throw Error("Dataset must have 1–10,000 student records.");
 const output=Object.create(null);
 for(const [id,row] of entries){
  if(!/^\d{10}$/.test(id)||!row||typeof row!=="object"||!Array.isArray(row.courses)||row.courses.length>35||
   row.courses.some(c=>!Array.isArray(c)||c.length<4||c.length>10))
   throw Error("Invalid student or course row. Expected the HTR Portal JSON export.");
  output[id]=row;
 }
 return output;
}
function courseEntries(){
 return student.courses.map((a,index)=>({
  index, bucket:show(a[0]), code:safeString(a[1]), name:show(a[2]),
  sections:show(a[3]), credit:a[4]===null||a[4]===undefined||a[4]===""?null:Number(a[4]),
  basis:safeString(a[5]),
  project:String(a[0]).toUpperCase()==="C0"||/CAPSTONE|PROJECT/i.test(safeString(a[2]))
 }));
}
function sectionTokens(value){
 return escapeHTML(value).replace(/S\d+(?:\s*[–-]\s*S?\d+)?/g, m=>'<span class="section-token">'+m+'</span>');
}
function sectionDisplay(value){
 return String(value).split(" • ").map(line=>{
 const i=line.lastIndexOf(": ");
 return i>=0?'<div class="elective-row"><span class="elective-name">'+escapeHTML(line.slice(0,i))+'</span><div class="section-values">'+sectionTokens(line.slice(i+2))+'</div></div>':'<div class="section-values">'+sectionTokens(line)+'</div>';
 }).join("");
}
function projectSections(){
 return '<div class="capstone-sections"><div><strong>Skill Section</strong>'+sectionTokens(show(student.skill))+'</div><div><strong>Practical Section</strong>'+sectionTokens(show(student.practical))+'</div></div><div class="capstone-extra"><strong>Practical Faculty</strong><span>'+escapeHTML(practicalLabel(student.practical).replace(/^S\d+\s*—\s*/,''))+'</span><strong>Project Batch</strong><span>'+escapeHTML(show(student.batch))+'</span></div>';
}

const ERP_COURSE_RE=/\b(?:\d{2}[A-Z]{2,5}\d{4}[A-Z0-9]*|OE[A-Z]{2}\d{4}|[A-Z]{3,7}[A-Z0-9]*\d[A-Z0-9]*)\b/g;
function parseERPText(raw,expectedId){
 const text=String(raw||"");
 if(text.length<120||text.length>250000)throw Error("Paste the complete My CGPA summary and results table (up to 250,000 characters).");
 if(!/SEM END EXAM RESULT/i.test(text))throw Error("This does not look like the My CGPA results page. Include the heading and course table.");
 const awaiting=new Set(),passed=new Set(),other=new Set(),failed=new Set();
 const awaitingLine=text.match(/Result\s+Not\s+Yet\s+Declared\s*:\s*([^\r\n]*)/i);
 if(awaitingLine){for(const x of awaitingLine[1].toUpperCase().match(ERP_COURSE_RE)||[])awaiting.add(x);}
 let rowCount=0,matchedIdCount=0,otherStudent=false;
 for(const line of text.split(/\r?\n/)){
  const m=line.match(/^\s*\d{1,4}\s+(\d{10})\s+(.+)$/);
  if(!m)continue;
  if(m[1]!==expectedId){otherStudent=true;continue;}
  matchedIdCount++;
  const body=m[2].toUpperCase();
  for(const candidate of body.matchAll(ERP_COURSE_RE)){
   const code=candidate[0],tail=body.slice(candidate.index+code.length);
   const grade=tail.match(/\s+(O|A\+|A|B\+|B|C\+|C|D|DT|F(?:\([^)]*\))?|GP\/MP|P|AB)\s+\d{1,2}\s+\d+\s+(P|F|D|GP\/MP)\s+20\d{2}-20\d{2}\b/);
   if(!grade)continue;
   rowCount++;
   if(grade[2]==="P"&&!["F","AB"].includes(grade[1]))passed.add(code);
   else{other.add(code);if(["F","D","GP/MP"].includes(grade[2])||/^(F|DT|GP\/MP)/.test(grade[1]))failed.add(code);}
   break;
  }
 }
 if(otherStudent)throw Error("These results contain a different student ID. Clear the box and paste only your own ERP record.");
 if(matchedIdCount===0||rowCount===0)throw Error("Could not read graded course rows. Copy the entire My CGPA results table, including Grade, Credits and Promotion columns.");
 return {awaiting,passed,other,failed,rowCount,expectedId};
}
function courseReviewStatus(c){
 if(!erpReview)return null;
 const codes=[];
 if(c.code)codes.push(c.code.toUpperCase());
 if(c.bucket==="C7"||(c.bucket==="C8"&&!c.code)){
  for(const match of c.sections.matchAll(/\(([A-Z0-9]{7,15})\)/g))codes.push(match[1].toUpperCase());
 }
 if(codes.some(code=>erpReview.passed.has(code)&&erpReview.awaiting.has(code)))return "conflict";
 if(codes.some(code=>erpReview.passed.has(code)))return "passed";
 if(codes.some(code=>erpReview.failed?.has(code)))return "review";
 if(codes.some(code=>erpReview.awaiting.has(code)))return "awaiting";
 if(codes.some(code=>erpReview.other.has(code)))return "review";
 return "unverified";
}
function printERPResults(){
 if(!erpReview||!student)return;
 const courses=courseEntries();
 const counts={passed:0,awaiting:0,unverified:0,review:0,conflict:0};
 let potential=0,known=0;
 for(const c of courses){
  const st=courseReviewStatus(c);
  counts[st]=(counts[st]||0)+1;
  if(st==="unverified"||st==="review"||st==="conflict"){
   if(c.credit!==null&&Number.isFinite(c.credit))potential+=c.credit;
   else known++;
  }
 }
 const unknown=known?" + unconfirmed elective credits":"";
 const extra=Array.from(erpReview.awaiting).filter(code=>/^OE/.test(code)&&!courses.some(c=>c.code===code||c.sections.includes("("+code+")")));
 el("erp-results").innerHTML='<div class="erp-summary"><div><strong>'+counts.passed+'</strong><small>Passed in ERP</small></div><div><strong>'+counts.awaiting+'</strong><small>Results awaiting</small></div><div><strong>'+counts.unverified+'</strong><small>Not confirmed</small></div><div><strong>'+potential+escapeHTML(unknown)+'</strong><small>Credits needing review</small></div></div>'+
  '<p class="erp-result-note">Compared '+erpReview.rowCount+' declared-result rows with '+courses.length+' displayed candidate courses. Courses not found in this beta results table are <strong>not automatically pending</strong>. Awaiting results must not be treated as failed or unregistered. Results remain local to this browser tab.</p>'+
  (extra.length?'<div class="warning">Additional result-awaiting elective codes: '+escapeHTML(extra.join(", "))+'. Check whether any satisfy your C7 requirement with the faculty counsellor.</div>':'');
}

function makeCourse(c){
 const credit=c.credit===null||!Number.isFinite(c.credit)?"Verify credit":c.credit+" cr";
 const erpStatus=courseReviewStatus(c);
 const statusLabels={passed:"Passed in ERP",awaiting:"Result awaiting",unverified:"Not confirmed",review:"Check grade",conflict:"ERP data conflict"};
 const statusBadge=erpStatus?'<span class="erp-pill erp-'+erpStatus+'">'+statusLabels[erpStatus]+'</span>':'';
 const projectNote=c.project?(c.code==="23IE4058A"?"Student-wise project roster: skill, practical and batch allocations. Confirm with ERP.":"Student-wise project roster lists 23IE4057A; the general guide lists 23IE4058A. Confirm the course code on ERP with your counsellor."):"Candidate section option only — not a confirmed enrollment. Choose only one OE3 if applicable.";
 return '<article class="course '+(erpStatus?'course-erp-'+erpStatus:'')+'"><div class="course-main"><span class="bucket '+(c.project?'project':'')+'">'+escapeHTML(c.bucket)+'</span><div class="course-info"><h4>'+escapeHTML(c.name)+'</h4><p>'+escapeHTML(c.code||"Code not specified")+'</p></div><span class="credits">'+escapeHTML(credit)+'</span></div>'+
 statusBadge+'<div class="course-section">'+(c.project?projectSections():'<strong>Possible section options:</strong>'+sectionDisplay(c.sections))+'</div>'+
 '<p class="course-note">'+escapeHTML(projectNote)+'</p></article>';
}
const taskList=[
 ["review","Review your course requirements"],
 ["sections","Check section eligibility and availability"],
 ["project","Verify project skill and practical sections"],
 ["submit","Register on the official university portal"]
];
function updateProgress(){
 const pct=Math.round(ticks.size/taskList.length*100);
 el("progress-text").textContent=ticks.size+" of "+taskList.length+" reviewed";
 el("progress-percent").textContent=pct+"%";
 el("progress-fill").style.width=pct+"%";
}
function render(){
 if(!student)return;
 const courses=courseEntries();
 const available=courses.filter(c=>filter==="all"||(filter==="project"?c.project:!c.project));
 el("dash-title").textContent=demoMode?"Demo registration plan":"Your registration plan";
 el("dash-subtitle").textContent=(demoMode?"FICTIONAL STUDENT":"Student "+maskId(studentId))+" · Proposed options · Confirm pending subjects in ERP";
 el("stat-dept").textContent=show(student.dept);
 el("stat-cluster").textContent=show(student.cluster)+(Number(student.cluster)===1?" — Training required":" — Training not required")+(Number(student.cluster)===2?" / "+show(student.group):"");
 el("stat-courses").textContent=String(courses.length);
 const known=courses.filter(c=>c.credit!==null&&Number.isFinite(c.credit));
 const credits=known.reduce((sum,c)=>sum+c.credit,0);
 el("stat-credits").textContent=String(credits)+(known.length<courses.length?"+":"");
 el("course-count").textContent=courses.length+(courses.length===1?" course":" courses");
 el("skill").textContent=show(student.skill);el("practical").textContent=practicalLabel(student.practical);el("batch").textContent=show(student.batch);
 el("course-list").innerHTML=available.length?available.map(makeCourse).join(""):'<p class="footnote">No course entries in this category.</p>';
 el("verify-note").textContent=show(student.notes||"Check all information against official registration notices.");
 const notes=Array.isArray(student.verify)?student.verify.slice(0,40):[];
 el("verify-list").innerHTML=notes.length?notes.map(n=>'<div class="warning">⚠ '+escapeHTML(Array.isArray(n)?n.map(safeString).join(" — "):safeString(n))+'</div>').join(""):'<div class="warning">Confirm all requirements, credits and sections through the official portal.</div>';
 el("tasks").innerHTML=taskList.map(([key,label])=>'<label class="task"><input type="checkbox" data-task="'+key+'" '+(ticks.has(key)?"checked":"")+'><span>'+escapeHTML(label)+'</span></label>').join("");
 el("tasks").querySelectorAll("input").forEach(box=>box.addEventListener("change",()=>{
  if(box.checked)ticks.add(box.dataset.task);else ticks.delete(box.dataset.task);
  updateProgress();
 }));
 updateProgress();
 el("dashboard").hidden=false;
 window.dispatchEvent(new CustomEvent("htr:render",{detail:{student,studentId,courses:courseEntries(),erpReview}}));
}
function openRecord(row,id,demo){
 student=row;studentId=id;demoMode=demo;filter="all";ticks.clear();erpReview=null;
 if(el("erp-text"))el("erp-text").value="";if(el("erp-results"))el("erp-results").innerHTML="";
 document.querySelectorAll("[data-filter]").forEach(button=>{
  const active=button.dataset.filter==="all";button.classList.toggle("active",active);button.setAttribute("aria-pressed",String(active));
 });
 el("message").textContent="";el("message").className="";
 render();el("dashboard").scrollIntoView({behavior:"smooth",block:"start"});
}
function demo(){openRecord(DEMO,"DEMO",true);}
el("hero-demo")?.addEventListener("click",demo);el("demo-btn").addEventListener("click",demo);
el("search-form").addEventListener("submit",async e=>{
 e.preventDefault();const id=el("student-id").value.trim();
 if(!/^\d{10}$/.test(id))return notify("Enter a valid 10-digit registration number.",true);
 if(!records){try{const response=await fetch("registration.json",{cache:"no-store"});if(!response.ok)throw Error("Unavailable");records=validateDataset(await response.json());}catch{return notify("Registration list unavailable. Please retry.",true);}}
 if(!Object.prototype.hasOwnProperty.call(records,id)){
  el("dashboard").hidden=true;return notify("No matching record found in this file. Check your ID and source list.",true);
 }
 openRecord(records[id],id,false);
});
el("import-btn").addEventListener("click",()=>el("file-picker").click());
el("file-picker").addEventListener("change",async event=>{
 const file=event.target.files?.[0];if(!file)return;
 try{
  if(file.size>8*1024*1024)throw Error("File is larger than 8 MB.");
  const loaded=validateDataset(JSON.parse(await file.text()));
  records=loaded;student=null;ticks.clear();el("dashboard").hidden=true;
  el("source-name").textContent=Object.keys(records).length+" private student records";
  el("source-caption").textContent="Local memory only · cleared on refresh";
  el("clear-btn").hidden=false;notify("Private dataset loaded. Search by registration number.");toast("Dataset loaded locally");
 }catch(err){notify("Import failed: "+String(err.message||err),true);}
 event.target.value="";
});
el("clear-btn").addEventListener("click",()=>{
 records=null;student=null;ticks.clear();el("dashboard").hidden=true;el("clear-btn").hidden=true;el("student-id").value="";
 el("source-name").textContent="No private records loaded";
 el("source-caption").textContent="Your data stays on this device, in this tab.";
 notify("Private data cleared from this tab.");
});
document.querySelectorAll("[data-filter]").forEach(button=>button.addEventListener("click",()=>{
 filter=button.dataset.filter;
 document.querySelectorAll("[data-filter]").forEach(b=>{
  const active=b===button;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));
 });render();
}));
function textPlan(){
 return [
  "HTR HUB | UNOFFICIAL REGISTRATION PLAN",
  demoMode?"FICTIONAL DEMO":"Student "+maskId(studentId),
  "Department: "+show(student.dept),"Cluster: "+show(student.cluster),"Group: "+show(student.group),
  "Project skill: "+show(student.skill),"Project practical: "+practicalLabel(student.practical),"Project batch: "+show(student.batch),
  "",...courseEntries().map(c=>[c.bucket,c.name,c.code||"No code",c.sections,"Credits "+(c.credit??"unknown"),c.project?"Project allocation source":"Candidate section option"].join(" | ")),
  "","Verification: "+show(student.notes),
  ...(Array.isArray(student.verify)?student.verify.map(n=>Array.isArray(n)?n.map(safeString).join(" — "):safeString(n)):[]),
  "","NOT AN OFFICIAL REGISTRATION. Verify on the university portal."
 ].join("\n");
}
el("copy-btn").addEventListener("click",async()=>{
 if(!student)return;
 try{
  if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(textPlan());}
  else{const ta=document.createElement("textarea");ta.value=textPlan();document.body.appendChild(ta);ta.select();const ok=document.execCommand("copy");ta.remove();if(!ok)throw Error("Copy unavailable");}
  toast("Plan copied to clipboard");
 }catch{toast("Copy not available. Try Print / PDF.");}
});

el("erp-analyze").addEventListener("click",()=>{
 if(!student||demoMode){el("erp-results").textContent="Look up your own registration number first.";return;}
 try{
  const parsed=parseERPText(el("erp-text").value,studentId);
  erpReview=parsed;render();printERPResults();
 }catch(e){erpReview=null;render();el("erp-results").textContent=String(e.message||e);}
});
el("erp-clear").addEventListener("click",()=>{
 erpReview=null;el("erp-text").value="";el("erp-results").innerHTML="";
 if(student)render();toast("ERP data cleared from this tab");
});
el("print-btn").addEventListener("click",()=>{if(student)window.print();});
})();
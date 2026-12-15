(()=>{
"use strict";
const byId=id=>document.getElementById(id);
const escapeHTML=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const guideSections={"A":{"C5":"S51–S55","C6":"S51–S55","OEME0005":"S51–S55","OEME0006":"S51–S55"},"B":{"C5":"S56–S61","C6":"S57","OEME0005":"S58","OEME0006":"NA"},"C":{"C5":"S61–S68","C6":"S69","OEME0005":"S81–S83, S87, S91","OEME0006":"S72"},"D":{"C5":"S52–S53, S55, S57–S63, S65–S67, S75","C6":"S69","OEME0005":"S81–S83, S87, S91","OEME0006":"S72"},"E":{"C5":"S61","C6":"S69","OEME0005":"S81–S83, S87, S91","OEME0006":"S72"}};
const sourceGuideUrl="https://officeofregistrations-klef.vercel.app/option-selection";
const faculty={"S1":"Dr. Shanmughan","S2":"Dr. Nilu Singh","S3":"Dr. Devulapalli V.A. Rama Sastry","S4":"Dr. Kolluru Venkata Ratnam","S5":"Dr. Govind Divakaran","S6":"Dr. Manoharmayum Dolpriya Devi","S7":"Dr. Akhilesh Kumar Dubey","S8":"Dr. Vivekananthan Venkateswaran","S9":"Dr. Monoj Sutradhar","S10":"Mr. T T Rajeswar Rao","S11":"Mr. Venkata Sai Chandrakanth"};
let records=null,active=null,activeId="",loaded=false,toastTimer=null;
function tokens(value){return [...String(value||"").matchAll(/\bS\d+(?:\s*[–-]\s*S?\d+)?\b/gi)].map(m=>m[0].replace(/\s+/g,"")).filter((v,i,a)=>a.indexOf(v)===i)}
function chips(value){const matches=tokens(value);return matches.length?'<div class="tokens">'+matches.map(t=>'<span class="section-token">'+escapeHTML(t)+'</span>').join("")+'</div>':'<span class="section-pending">'+escapeHTML(value||"Confirm with faculty")+'</span>'}
function options(c){
 return String(c[3]||"").split(" • ").map(p=>p.match(/^\s*(.*?)\s+\(([A-Z0-9]{7,16})\)\s*:\s*(.+)$/i)).filter(Boolean).map(m=>({name:m[1],code:m[2],sections:m[3]}));
}
function verifyDataset(d){if(!d||typeof d!=="object"||Array.isArray(d)||Object.keys(d).length!==196)throw Error("Registration dataset unavailable");for(const [id,r] of Object.entries(d)){if(!/^\d{10}$/.test(id)||!r||!Array.isArray(r.courses)||!Array.isArray(r.verify))throw Error("Invalid registration data");}return d}
function coursesOf(r){return r.courses.filter(c=>c[0]!=="C0").slice().sort((a,b)=>Number(a[0].replace("C",""))-Number(b[0].replace("C","")))}
function sectionConflict(group,code,offered){
 const guide=guideSections[group]?.[code];
 if(!guide)return "";
 const normal=v=>String(v).replace(/\\s|[–-]/g,"").toUpperCase();
 if(normal(guide)===normal(offered))return "";
 return '<div class="source-conflict"><strong>Section lists differ</strong><span>Option form: '+escapeHTML(offered)+' · Registration guide: '+escapeHTML(guide)+'. Confirm the final section in the <a href="'+sourceGuideUrl+'" target="_blank" rel="noopener noreferrer">official faculty list</a>.</span></div>';
}
function renderCourse(c){
 const isElective=!!options(c).length;
 const g=Number(active?.cluster)===2?active.group:null;
 const directConflict=g&&(c[0]==="C5"||c[0]==="C6")?sectionConflict(g,c[0],c[3]):"";
 let body;
 if(isElective){const opts=options(c);body='<details class="elective"><summary>View '+opts.length+' course options and sections</summary>'+opts.map(o=>'<div class="elective-option"><div><strong>'+escapeHTML(o.name)+'</strong><small>'+escapeHTML(o.code)+'</small></div><div>'+chips(o.sections)+(g?sectionConflict(g,o.code,o.sections):"")+'</div></div>').join("")+'</details>'}
 else body='<div class="section-block"><span>Sections in option form</span>'+chips(c[3])+directConflict+'</div>';
 const credit=Number.isFinite(c[4])?c[4]+" cr":"Confirm credit";
 const name=c[2]==="ANY OE3"?"Open Elective 3 — choose one":c[2];
 const eligibility=c[0]==="C8"&&String(c[3]).includes("No eligible")?'<p class="item-eligibility">No C8 section is listed for this group. Do not select a different group without approval.</p>':"";
 return '<article class="course-card"><div class="course-top"><span class="bucket">'+escapeHTML(c[0])+'</span><div class="course-info"><h4>'+escapeHTML(name)+'</h4><small>'+escapeHTML(c[1]||"Elective course options")+'</small></div><span class="course-credit">'+escapeHTML(credit)+'</span></div>'+body+eligibility+'</article>'
}
function notesOf(r){
 const excluded=/^FUNDAMENTALS OF MATHEMATICS \(BI\.P\.C\)$/i;
 const notes=(r.verify||[]).filter(n=>!excluded.test(n[0])).filter(n=>!/SIL I.?III/.test(n[0])).filter(n=>!/Section sources differ/i.test(String(n[1]||"")));
 const result=[],seen=new Set();
 for(const n of notes){let title=String(n[0]||""),description=String(n[1]||"");let key=title+"|"+description;if(!seen.has(key)){seen.add(key);result.push([title,description])}}
 return result.slice(0,12);
}

const additionalRequirements=[
 {code:"23UC0026",name:"Human Values",bucket:"C4",credit:2,note:"If incomplete"},
 {code:"23UC0008",name:"Indian Constitution",bucket:"C5",credit:0,note:"If incomplete"},
 {code:"23UC0009",name:"Ecology & Environment",bucket:"C6",credit:0,note:"If incomplete"},
 {code:"22UC0021",name:"Social Immersive Learning I",bucket:"C13",credit:1,note:"SIL I must be completed"},
 {code:"22UC0022",name:"Social Immersive Learning II",bucket:"C13",credit:1,note:"SIL II must be completed"},
 {code:"22UC0023",name:"Social Immersive Learning III",bucket:"C13",credit:1,note:"SIL III must be completed"},
 {code:"23UC0017",name:"Vedic Mathematics",bucket:"C11",credit:0,note:"Verify degree applicability"},
 {code:"OEPY0001",name:"Advanced Organic Chemistry",bucket:"C9",credit:3,note:"Only if your department group permits it; not automatically required"},
 {code:"OEPY0002",name:"Regulatory Affairs",bucket:"C10",credit:3,note:"Only if your department group permits it; not automatically required"}
];
const logicCheck={codes:["23UC0013","23UC0014","23UC0032"],name:"Global Logic Practicum",bucket:"C12",note:"Check applicable course code"};
function extraRequirements(r){
 const listed=new Set(r.courses.map(c=>String(c[1]||"").toUpperCase()));
 const result=additionalRequirements.filter(item=>!listed.has(item.code) && (!(item.bucket==="C9"||item.bucket==="C10") || ["CSE","ECE"].includes(String(r.dept||"").toUpperCase())));
 if(!logicCheck.codes.some(c=>listed.has(c)))result.push({code:logicCheck.codes.join(" / "),name:logicCheck.name,bucket:logicCheck.bucket,credit:0,note:logicCheck.note});
 return result;
}
function renderExtraRequirements(r){
 const items=extraRequirements(r);
 const display=byId("additional-course-list");
 if(!items.length){display.innerHTML='<p class="no-extra-courses">All general checks are already in your HTR course plan.</p>';return;}
 display.innerHTML=items.map(item=>'<div class="additional-course"><div class="additional-head"><span class="extra-bucket">'+escapeHTML(item.bucket)+'</span><strong>'+escapeHTML(item.name)+'</strong></div><div class="additional-meta"><span>'+escapeHTML(item.code)+'</span><b>'+item.credit+' cr</b></div><p>'+escapeHTML(item.note)+' · Check your own ERP result</p></div>').join("");
}

function render(id,r){
 active=r;activeId=id;
 const project=r.courses.find(c=>c[0]==="C0");
 const other=coursesOf(r);
 byId("student-heading").textContent="Student "+id+" · Academic planning information";
 byId("cluster-display").textContent="Cluster "+r.cluster;
 byId("training-display").textContent=Number(r.cluster)===1?"Training required":"Training not required";
 byId("dept-display").textContent=r.dept||"Not listed";
 byId("group-display").textContent=Number(r.cluster)===2?(r.group||"Verify"):"—";
 byId("group-helper").textContent=Number(r.cluster)===2?"Group A–E where applicable":"Cluster 1 training allocation";
 byId("skill-section").textContent=r.skill||"Verify";
 byId("practical-section").textContent=r.practical||"Verify";
 byId("project-batch").textContent=r.batch||"Verify";
 byId("faculty-display").textContent=faculty[r.practical]||"Verify faculty with official list";
 byId("project-code").textContent=project?.[1]||"Verify";

 byId("course-list").innerHTML=other.length?other.map(renderCourse).join(""):'<p>No additional courses in this registration list. Check any outstanding requirements with your counsellor.</p>';
 byId("course-number").textContent=other.length+" course"+(other.length===1?"":"s");
 const known=r.courses.filter(c=>Number.isFinite(c[4])),sum=known.reduce((n,c)=>n+c[4],0);
 byId("credit-total").textContent=sum+(known.length<r.courses.length?"+":"")+" credits";
 const notes=notesOf(r);
 byId("note-count").textContent=notes.length?String(notes.length):"";
 byId("notes-list").innerHTML=notes.length?notes.map(n=>'<div class="note-item"><strong>'+escapeHTML(n[0])+'</strong> — '+escapeHTML(n[1])+'</div>').join(""):'<div class="note-item">Confirm course eligibility, credits and section availability with your faculty counsellor.</div>';
 renderExtraRequirements(r);
 byId("result").hidden=false;
 byId("message").textContent="";
 byId("result").scrollIntoView({behavior:"smooth",block:"start"});
}
async function lookup(id){
 if(!records){const resp=await fetch("registration.json",{cache:"no-store"});if(!resp.ok)throw Error("Could not load student records");records=verifyDataset(await resp.json());}
 if(!Object.prototype.hasOwnProperty.call(records,id))throw Error("Student ID not found in the HTR list. Verify the number.");
 render(id,records[id]);
}
const form=byId("search-form");
form.addEventListener("submit",async event=>{
 event.preventDefault();const id=byId("student-id").value.trim();
 const msg=byId("message");msg.className="message";
 if(!/^\d{10}$/.test(id)){msg.textContent="Please enter a valid 10-digit university student ID.";msg.classList.add("error");return;}
 const button=byId("search-btn");button.disabled=true;button.textContent="Looking up…";
 try{await lookup(id)}catch(e){msg.classList.add("error");msg.textContent=e.message||"Unable to load student details";byId("result").hidden=true}finally{button.disabled=false;button.innerHTML='Show my courses <span aria-hidden="true">→</span>'}
});
function planText(){
 if(!active)return "";
 const p=active.courses.find(c=>c[0]==="C0");
 return ["HTR REGISTRATION COURSE PLAN","Student: "+activeId,"Cluster: "+active.cluster+" · Training "+(active.cluster===1?"required":"not required"),"Department: "+active.dept+" · Group: "+(active.cluster===2?active.group:"N/A"),"","CAPSTONE (10 cr)","Course: "+(p?.[1]||"Verify"),"Skill section: "+active.skill,"Practical section: "+active.practical,"Practical faculty: "+(faculty[active.practical]||"Verify"),"Batch: "+active.batch,"","COURSES AND OPTIONS",
 ...coursesOf(active).map(c=>{const opts=options(c);return [c[0],c[2],c[1]||"",Number.isFinite(c[4])?c[4]+" cr":"credit to verify",opts.length?opts.map(o=>o.name+" ("+o.code+") "+o.sections).join(" / "):String(c[3])].join(" | ")}),"","ADDITIONAL R23 REQUIREMENTS TO VERIFY (NOT CONFIRMED PENDING)",...extraRequirements(active).map(x=>[x.bucket,x.name,x.code,x.credit+" cr",x.note].join(" | ")),"","Planning reference only. Check completed courses, awaiting results, eligibility and registration in official KL ERP. Confirm course codes and sections with your faculty counsellor."].join("\n");
}
function toast(message){const t=byId("toast");t.textContent=message;t.classList.add("visible");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("visible"),2700);}
byId("copy-plan").addEventListener("click",async()=>{if(!active)return;try{await navigator.clipboard.writeText(planText());toast("Course plan copied")}catch{toast("Copy unavailable — use Print / PDF")}});
byId("print-plan").addEventListener("click",()=>{if(active)window.print()});
})();
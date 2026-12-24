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
function isAIDS(r){return String(r.dept||"").toUpperCase()==="AI&DS"}
function aidRows(r){return [["23CS3202","Nature Inspired Soft Computing",4,r.category==="PS-2"?"Section yet to be announced":"S1–S6"],["23UC4040M","Lean and Six Sigma Green Belt Essentials",2,"S1–S6"]].map(([code,name,credit,sections])=>({code,name,credit,sections,registered:!!r.srcRegistered?.some(c=>c.code===code)}))}
function aidText(r){return aidRows(r).map(c=>c.code+" | "+c.name+" | "+c.credit+" cr | "+c.sections+" | "+(c.registered?"Registered in SRC":"Not shown in latest SRC; verify ERP"))}
function renderAIDS(r){const on=isAIDS(r);byId("aid-mandatory").hidden=!on;byId("aid-status").innerHTML=on?aidRows(r).map(c=>'<div class="aid-course"><div><b>'+escapeHTML(c.name)+'</b><small>'+escapeHTML(c.code)+' · '+c.credit+' credits · '+escapeHTML(c.sections)+'</small></div><span class="'+(c.registered?'aid-registered':'aid-check')+'">'+(c.registered?'Registered in SRC':'Check ERP / register')+'</span></div>').join(""):"";byId("science-list").hidden=on;byId("science-intro").textContent=on?"AI&DS students must register for Nature Inspired Soft Computing (23CS3202).":"Complete one of the following 4-credit courses where your regulation requires it — not all three.";byId("science-footnote").textContent=on?(r.category==="PS-2"?"PS-2: confirm the official NISC section allocation before registering.":"NISC: S1–S6. Retain existing registration and confirm the current section in ERP."):"If you passed any one of the three, do not register another for this requirement. If a result is awaited, check ERP before registering. NISC: Sections S1–S6; WSN (23EC2229F): Section S1, 4 credits as announced for this registration. Confirm WSN's equivalence and availability with faculty. PS-2 sections remain yet to be announced.";}
function coursesOf(r){return r.courses.filter(c=>c[0]!=="C0").map(c=>isAIDS(r)&&c[0]==="C8"?["C8","23CS3202","Nature Inspired Soft Computing (mandatory)",r.category==="PS-2"?"Yet to be announced":"S1–S6",4,"Mandatory for AI&DS; retain existing registration and confirm ERP."]:isAIDS(r)&&c[0]==="C14"?[...c.slice(0,2),"Lean and Six Sigma Green Belt Essentials (mandatory)",...c.slice(3)]:c).sort((a,b)=>Number(a[0].replace("C",""))-Number(b[0].replace("C","")))}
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
 if(c[3]==="Yet to be announced")body='<div class="section-block"><span>Section yet to be announced</span></div>';
 else if(isElective){const opts=options(c);body='<details '+(c[0]==="C8"?"open ":"")+'class="elective"><summary>View '+opts.length+' course options and sections</summary>'+opts.map(o=>'<div class="elective-option"><div><strong>'+escapeHTML(o.name)+'</strong><small>'+escapeHTML(o.code)+'</small></div><div>'+chips(o.sections)+(g?sectionConflict(g,o.code,o.sections):"")+'</div></div>').join("")+'</details>'}
 else body='<div class="section-block"><span>Sections in option form</span>'+chips(c[3])+directConflict+'</div>';
 const credit=Number.isFinite(c[4])?c[4]+" cr":"Confirm credit";
 const name=c[2]==="ANY OE3"?"Open Elective 3 — choose one":c[2];
 const courseMeta=c[6]?.ltps?'<p class="item-eligibility">L-T-P-S: '+escapeHTML(c[6].ltps)+' · Pre-requisite: '+escapeHTML(c[6].prerequisite)+'</p>':"";
 const eligibility=c[0]==="C8"?'<p class="item-eligibility">'+escapeHTML(c[5])+'</p>':"";
 return '<article class="course-card"><div class="course-top"><span class="bucket">'+escapeHTML(c[0])+'</span><div class="course-info"><h4>'+escapeHTML(name)+'</h4><small>'+escapeHTML(c[1]||"Elective course options")+'</small></div><span class="course-credit">'+escapeHTML(credit)+'</span></div>'+body+courseMeta+eligibility+'</article>'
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

const guidance=byId("section-guidance").textContent;
function renderPS(r){
 const panel=byId("ps-panel"), p=r.psOptions;
 panel.hidden=!p;
 if(!p)return;
 const sectionHTML=p.sections.map(s=>'<span class="section-token">'+escapeHTML(s.dept)+' · '+escapeHTML(s.section)+'</span>').join("");
 byId("ps-courses").innerHTML=p.courses.map(c=>'<article class="course-card"><div class="course-info"><h4>'+escapeHTML(c.name)+'</h4><small>'+escapeHTML(c.code)+'</small></div><div class="tokens" style="margin-top:10px">'+sectionHTML+'</div></article>').join("");
 byId("ps-note").textContent=(r.dept==="CSE"?"HTR comes under CSE-1: use S04 for the applicable PS course. ":"HTR is coordinated under CSE-1; your listed non-CSE branch follows its own official PS section. ")+ "Individual PS-2 course allocation and credits are not confirmed by this section list. Do not register all three courses. Do not select Research Capstone Project - Phase 2.";
}
function scienceAction(r){
 if(isAIDS(r))return "Mandatory for AI&DS: NISC and Lean and Six Sigma Green Belt Essentials (6 credits total). Do not substitute another science elective.";
 const c=r.courses.find(c=>c[0]==="C8");
 if(c && r.category==="PS-2")return "Your plan includes a science elective check. PS-2 allocation is pending; confirm your applicable course and section before registration.";
 if(c)return "Your plan includes C8: check your ERP and register one eligible option (NISC or WSN) only if the requirement is still incomplete.";
 return "No new science elective is suggested in your current plan. Verify your passed courses, any awaiting results and applicable equivalents in ERP; do not duplicate registration.";
}
function renderDeviation(r,id){
 const rows=DEVIATIONS?.[id]||[], panel=byId("deviation-panel");panel.hidden=!r.srcRegistered?.length;
 if(!DEVIATIONS){byId('deviation-status').textContent='No deviation report imported. Confirm actual registered sections with faculty.';byId('deviation-items').textContent='';return;}
 byId("deviation-status").textContent=rows.length?rows.length+" item(s) to verify with faculty. Do not change ERP sections until confirmed.":"No deviations detected against the portal option ranges in this SRC snapshot.";
 byId("deviation-items").innerHTML=rows.map(x=>'<article class="course-card"><div class="course-info"><h4>'+escapeHTML(x.name)+'</h4><small>'+escapeHTML(x.code)+' · '+escapeHTML(x.type)+'</small></div><div class="dev-values"><div><small>Registered</small><strong>'+escapeHTML(x.actual)+'</strong></div><div><small>Plan or action</small><strong>'+escapeHTML(x.expected)+'</strong></div></div>'+(x.alt?'<p class="credit-footnote">Registration guide lists: '+escapeHTML(x.alt)+'. Confirm which applies.</p>':'')+'</article>').join("");
}
let DEVIATIONS=null;
function renderSRC(r){
 const a=r.srcRegistered||[], has=a.length>0;
 byId("src-badge").textContent=has?"IN SRC EXPORT":"NOT IN SRC EXPORT";
 byId("src-badge").classList.toggle("src-confirmed",has);
 byId("src-status").textContent=has?a.length+" registered courses in the latest SRC list. These are your actual registered sections.":"No registration record in this 120-student snapshot. If you registered later, confirm in ERP.";
 byId("src-courses").innerHTML=a.map(c=>'<article class="course-card"><div class="course-top"><div class="course-info"><h4>'+escapeHTML(c.name)+'</h4><small>'+escapeHTML(c.code)+'</small></div><span class="src-registered-label">Registered</span></div><div class="src-components">'+c.components.map(v=>'<div><small>'+escapeHTML(({L:"Lecture",T:"Tutorial",P:"Practical",S:"Skill"})[v[0]]||v[0])+'</small><span class="section-token">'+escapeHTML(v[1])+'</span></div>').join("")+'</div></article>').join("");
}
function projectInstructions(r){return (r.icp||r.icpListed)?["Do not select Research Capstone by default.","More than 9 months: Industrial Project Phase 2 (course code to confirm; 23IE4052 is listed as Industrial Internship - Phase 2 in the earlier section notice).","3 months to below 9 months: Industrial Internship (23IE4042).","Below 3 months: Research Project Phase 2; registration MUST be in REGULAR category. Confirm exact course code and allocation.","Exactly 9 months or unknown duration: confirm with faculty before registering."]:["Do not select Research Capstone Project - Phase 2.","Register only the confirmed PS allocation; 23IE4052 Industrial Internship - Phase 2, 23IE4042 Industrial Internship, or 23IE4050 Practice School are earlier listed alternatives. Confirm applicability with faculty."];}
function renderProjectPolicy(r){const special=!!(r.icpListed||r.icp||r.category==="PS-2");byId("regular-project").hidden=special;byId("project-policy").hidden=!special;if(!special)return;byId("policy-title").textContent=(r.icp||r.icpListed)?"ICP · Internship duration determines project":"PS-2 · Confirm project allocation";byId("policy-body").innerHTML=projectInstructions(r).map(x=>'<p class="note-item">'+escapeHTML(x)+'</p>').join("")+'<p class="credit-footnote">Individual duration or allocation is not confirmed. No project credits included in the candidate total until confirmed.</p>';}
function proofMessage(r){return r.proofPending+" is not approved. Submit proof of your annual CTC (cost to company) to the coordinator and wait for approval. An SRC entry or section assignment does not grant permission."}
function render(id,r){
 byId("proof-alert").hidden=!r.proofPending;
 byId("proof-title").textContent=r.proofPending?r.proofPending+" pending approval · Annual CTC proof required":"";
 byId("proof-detail").textContent=r.proofPending?proofMessage(r):"";
 document.querySelector("#icp-panel strong").textContent=r.proofPending?"ICP pending approval":"ICP";
 const pending=r.category==="PS-2";
 byId("section-guidance").textContent=pending?"PS-2 department sections are listed above. Use Cluster 1 for academic courses. Confirm your individual PS-2 course and section with faculty.":guidance;
 active=r;activeId=id;
 const decisionEligible=!!(r.icp||r.icpListed||r.category==="PS-2");
 byId("decision-icp-ps").hidden=!decisionEligible;
 byId("decision-status").textContent=decisionEligible?(r.srcRegistered?.some(c=>c.code==="OECM0003M")?"Already registered in SRC. Retain your existing registration.":"Section S1 is recorded in SRC for ICP and PS students. Confirm availability before registration."):"";
 byId("oe-history").hidden=!r.oe3;
 byId("oe-name").textContent=r.oe3?.name||"";
 byId("oe-code").textContent=r.oe3?.code||"";
 byId("oe-status").textContent=r.oe3?.status||"";
 byId("oe-status").classList.toggle("done",r.oe3?.status==="Completed");
 renderSRC(r);
 renderDeviation(r,id);
 byId("icp-panel").hidden=!(r.icp||r.icpListed);
 byId("icp-company").textContent=r.company||(r.icpListed?"Company not provided":"");
 renderPS(r);
 renderProjectPolicy(r);
 const project=r.courses.find(c=>c[0]==="C0");
 const other=coursesOf(r);
 byId("courses-title").textContent=r.srcRegistered?.length?"Original planning options (reference only)":"Course and section options";
 byId("student-heading").textContent="Student "+id+" · Academic planning information";
 byId("cluster-display").textContent="Cluster "+r.cluster;
 byId("training-display").textContent=pending?"PS-2":(r.icp||r.icpListed)?"ICP":r.regular?"Regular":r.officialAllocation?"Official registration list":Number(r.cluster)===1?"Cluster 1 allocation":"Other students";
 if(r.proofPending)byId("training-display").textContent=r.proofPending+" pending approval";
 byId("dept-display").textContent=r.dept||"Not listed";
 renderAIDS(r);
 byId("group-display").textContent=Number(r.cluster)===2?(r.group||"Verify"):"—";
 byId("group-helper").textContent=pending?"Cluster 1 · PS-2":Number(r.cluster)===2?(r.groupOverride?"Coordinator correction":"Group A–E where applicable"):"Cluster 1 sections";
 byId("skill-section").textContent=r.skill||"Verify";
 byId("practical-section").textContent=r.practical||"Verify";
 byId("project-batch").textContent=r.batch||"Verify";
 byId("faculty-display").textContent=faculty[r.practical]||"Verify faculty with official list";
 byId("project-code").textContent=project?.[1]||"Verify";
 byId("project-title").textContent="Research Capstone Project - Phase 2";
 byId("project-reference").hidden=!(pending||r.srcRegistered?.length);
 byId("project-reference").textContent=pending?"Reference only — confirm whether Research Capstone applies to your PS-2 allocation.":r.srcRegistered?.length?"Original allocation — see actual registered sections above.":"";

 byId("course-list").innerHTML=other.length?other.map(renderCourse).join(""):'<p>No additional courses in this registration list. Check any outstanding requirements with your counsellor.</p>';
 byId("course-number").textContent=other.length+" course"+(other.length===1?"":"s")+(other.some(c=>c[0]==="C8")&&!isAIDS(r)?" incl. 1 elective check":"");
 const candidate=r.courses.filter(c=>!(r.projectPolicy&&c[0]==='C0')); const known=candidate.filter(c=>Number.isFinite(c[4])),sum=known.reduce((n,c)=>n+c[4],0);
 byId("credit-total").textContent=sum+(known.length<candidate.length||r.projectPolicy?"+":"")+" credits";
 const notes=notesOf(r);
 byId("note-count").textContent=notes.length?String(notes.length):"";
 byId("notes-list").innerHTML=notes.length?notes.map(n=>'<div class="note-item"><strong>'+escapeHTML(n[0])+'</strong> — '+escapeHTML(n[1])+'</div>').join(""):'<div class="note-item">Confirm course eligibility, credits and section availability with your faculty counsellor.</div>';
 byId("science-action").textContent=scienceAction(r);
 renderExtraRequirements(r);
 byId("result").hidden=false;
 byId("message").textContent="";
 byId("result").scrollIntoView({behavior:"smooth",block:"start"});
}
async function companyFor(id,record){
 if(!record.icp)return "";
 const bytes=Uint8Array.from(atob(record.icp),s=>s.charCodeAt(0));
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("HTR-ICP-"+id));
 const key=await crypto.subtle.importKey("raw",digest,"AES-GCM",false,["decrypt"]);
 return new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12)},key,bytes.slice(12)));
}
async function lookup(id){
 if(!records)throw Error("Import an authorized roster JSON first.");
 if(!Object.prototype.hasOwnProperty.call(records,id))throw Error("Student ID not found in the HTR list. Verify the number.");
 const r=records[id];
 const company=await companyFor(id,r).catch(()=>"Company unavailable. Please retry in a secure browser.");
 render(id,{...r,company});
}
byId("private-roster").addEventListener("change",async e=>{
 records=null;DEVIATIONS=null;active=null;byId("result").hidden=true;
 const status=byId("import-status"),f=e.target.files?.[0];if(!f){status.textContent="No roster loaded.";return;}
 try{if(f.size>25000000)throw Error("Use a JSON file under 25 MB.");const data=JSON.parse(await f.text());records=verifyDataset(data.records||data);
 DEVIATIONS=data.records&&data.deviations&&typeof data.deviations==="object"?data.deviations:null;
 status.textContent=Object.keys(records).length+" authorized records loaded in this tab only.";
 }catch(err){records=null;DEVIATIONS=null;status.textContent=err.message||"Invalid roster.";}
});
const form=byId("search-form");
form.addEventListener("submit",async event=>{
 event.preventDefault();const id=byId("student-id").value.trim();
 byId("result").hidden=true; const msg=byId("message");msg.className="message";
 if(!/^\d{10}$/.test(id)){msg.textContent="Please enter a valid 10-digit university student ID.";msg.classList.add("error");return;}
 const button=byId("search-btn");button.disabled=true;button.textContent="Looking up…";
 try{await lookup(id)}catch(e){msg.classList.add("error");msg.textContent=e.message||"Unable to load student details";byId("result").hidden=true}finally{button.disabled=false;button.innerHTML='Show my courses <span aria-hidden="true">→</span>'}
});
function planText(){
 if(!active)return "";
 const p=active.courses.find(c=>c[0]==="C0");
 return ["HTR REGISTRATION COURSE PLAN","Student: "+activeId,...(active.oe3?["Open Elective 3 | "+active.oe3.name+" | "+active.oe3.code+" | "+active.oe3.status]:[]),...(active.proofPending?["ANNUAL CTC PROOF REQUIRED",proofMessage(active)]:[]),active.category==="PS-2"?"PS-2 · Cluster: 1":"Cluster: "+active.cluster+" · "+((active.icp||active.icpListed)?(active.proofPending?"ICP pending approval":"ICP"):active.regular?"Regular":active.officialAllocation?"Official registration list":active.cluster===1?"Cluster 1 allocation":"Other students"),...(active.icp?["ICP registered company: "+active.company]:[]),"Department: "+active.dept+" · Group: "+(active.cluster===2?active.group:"N/A"),"",...(active.psOptions?["PS-2 DEPARTMENT SECTION OPTIONS",...active.psOptions.courses.map(c=>c.code+" | "+c.name+" | "+active.psOptions.sections.map(s=>s.dept+" "+s.section).join(" / ")),"Individual allocation and credits pending; confirm applicable course.",""] : []),...(active.projectPolicy?["OFFICIAL PROJECT REGISTRATION UPDATE",...projectInstructions(active),""]:["RESEARCH CAPSTONE PROJECT - PHASE 2 (10 cr)","Course: "+(p?.[1]||"Verify"),"Skill section: "+active.skill,"Practical section: "+active.practical,"Practical faculty: "+(faculty[active.practical]||"Verify"),"Batch: "+active.batch,""]),...(active.srcRegistered?.length?["ACTUAL SRC REGISTRATION — 24 DEC 2026",...active.srcRegistered.map(c=>c.code+" | "+c.name+" | "+c.components.map(v=>v.join(": ")).join(" / ")),"","ORIGINAL PLANNING OPTIONS (reference only)"]:["COURSES AND OPTIONS"]),
 ...coursesOf(active).map(c=>{const opts=options(c);return [c[0],c[2],c[1]||"",Number.isFinite(c[4])?c[4]+" cr":"credit to verify",opts.length?opts.map(o=>o.name+" ("+o.code+") "+o.sections).join(" / "):String(c[3])].join(" | ")+(c[0]==="C8"?" | "+c[5]:"")+(c[6]?.ltps?" | L-T-P-S: "+c[6].ltps+" | Pre-requisite: "+c[6].prerequisite:"")}),"",...(isAIDS(active)?["AI&DS MANDATORY REGISTRATION — BOTH COURSES (6 CR)",...aidText(active),scienceAction(active)]:["SCIENCE ELECTIVE — ONE 4-CREDIT COURSE IF REQUIRED","23CS3201 | Data Science and Statistics | 4 cr","23CS3202 | Nature Inspired Soft Computing | 4 cr","23CS3203 | Quantum Computing | 4 cr",scienceAction(active),"NISC S1–S6; WSN 23EC2229F S1 (4 cr as announced); confirm WSN equivalence. PS-2 sections await allocation."]),"","ADDITIONAL R23 REQUIREMENTS TO VERIFY (NOT CONFIRMED PENDING)",...extraRequirements(active).map(x=>[x.bucket,x.name,x.code,x.credit+" cr",x.note].join(" | ")),"","Planning reference only. Check completed courses, awaiting results, eligibility and registration in official KL ERP. Confirm course codes and sections with your faculty counsellor."].join("\n");
}
function toast(message){const t=byId("toast");t.textContent=message;t.classList.add("visible");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("visible"),2700);}
byId("copy-plan").addEventListener("click",async()=>{if(!active)return;try{await navigator.clipboard.writeText(planText());toast("Course plan copied")}catch{toast("Copy unavailable — use Print / PDF")}});
byId("print-plan").addEventListener("click",()=>{if(active)window.print()});
})();
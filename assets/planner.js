(()=>{
"use strict";
const $=id=>document.getElementById(id),E=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let current=null,erp=null,currentId="",filter="attention",choices=new Map();
const texts={need:"To register (your selection)",passed:"Completed / passed",awaiting:"Registered / awaiting result",unverified:"Needs requirement check",phase:"Verify Capstone phase",backlog:"Grade / backlog review",skip:"Not applicable (your selection)"};
function record(i){if(!choices.has(i))choices.set(i,{decision:"",elective:"",section:"",faculty:false,registered:false});return choices.get(i)}
function options(c){
 return c.sections.split(" • ").map(x=>x.match(/^\s*(.+?)\s+\(([A-Z0-9]{7,15})\):\s*(.+)$/)).filter(Boolean).map(m=>({name:m[1],code:m[2],sections:m[3]}));
}
function sections(s){
 const out=[];for(const m of String(s||"").matchAll(/\bS(\d{1,3})(?:\s*[–-]\s*S?(\d{1,3}))?\b/g)){let a=+m[1],b=m[2]?+m[2]:a;if(b<a||b-a>40)continue;for(let n=a;n<=b;n++){let x="S"+n;if(!out.includes(x))out.push(x)}}return out;
}
function status(c){
 const r=record(c.index);if(r.decision)return r.decision;
 if(!erp)return "unverified";
 if(c.bucket==="C0"){if(erp.passed.has("23IE4058A"))return "passed";if(erp.awaiting.has("23IE4058A"))return "awaiting";return "phase";}
 const codes=new Set([c.code||""]);options(c).forEach(o=>codes.add(o.code));
 if(c.bucket==="C3"){codes.add("23MB0001");codes.add("23MB0002")}
 if(c.bucket==="C8"){codes.add("23CS3202");codes.add("23EC2229F")}
 if([...codes].some(x=>erp.passed.has(x)))return "passed";
 if([...codes].some(x=>erp.failed?.has(x)))return "backlog";
 if([...codes].some(x=>erp.awaiting.has(x)))return "awaiting";
 if([...codes].some(x=>erp.other.has(x)))return "backlog";
 return "unverified";
}
function credit(c){if(c.bucket==="C8"){const x=record(c.index).elective;return x==="23CS3202"?4:x==="23EC2229F"?3:null}return Number.isFinite(c.credit)?c.credit:null;}
function selectedSections(c){const os=options(c),v=record(c.index).elective;return sections(os.length?(os.find(o=>o.code===v)?.sections||""):c.sections);}
function eligible(c){if(c.project)return true;const r=record(c.index),os=options(c);return (!os.length||os.some(o=>o.code===r.elective))&&selectedSections(c).includes(r.section)}
function visible(c){const s=status(c);return filter==="all"||filter==="need"&&s==="need"||filter==="awaiting"&&s==="awaiting"||filter==="passed"&&(s==="passed"||s==="skip")||filter==="attention"&&!["passed","awaiting","skip"].includes(s)}
function chooser(c){
 const r=record(c.index),os=options(c);let result="";
 if(os.length)result+='<label>Choose one '+(c.bucket==="C7"?"open elective":"course option")+'<select data-course="'+c.index+'" data-field="elective"><option value="">Choose course</option>'+os.map(o=>'<option value="'+E(o.code)+'"'+(r.elective===o.code?" selected":"")+'>'+E(o.name)+' ('+E(o.code)+')</option>').join("")+'</select></label>';
 const ss=selectedSections(c);
 result+='<label>Section<select data-course="'+c.index+'" data-field="section"'+(!ss.length?" disabled":"")+'><option value="">'+(ss.length?"Choose section":"Confirm with faculty")+'</option>'+ss.map(s=>'<option value="'+s+'"'+(r.section===s?" selected":"")+'>'+s+'</option>').join("")+'</select></label>';
 return result;
}
function card(c){
 const r=record(c.index),s=status(c),cr=credit(c);
 return '<article class="reg-course"><div class="reg-course-head"><span class="reg-bucket">'+E(c.bucket)+'</span><div class="reg-title"><h4>'+E(c.name)+'</h4><small>'+E(c.code||"Choose one course")+'</small></div><strong class="reg-credit">'+(cr===null?"Credit varies":cr+" cr")+'</strong></div>'+
 '<span class="reg-status reg-'+s+'">'+E(texts[s]||s)+'</span>'+
 '<label class="reg-status-select">My course status<select data-course="'+c.index+'" data-field="decision">'+[['','Use ERP evidence / verify'],['need','I need to register'],['passed','I already completed it'],['awaiting','Already registered / result awaiting'],['skip','Not applicable to me']].map(([value,label])=>'<option value="'+value+'"'+(r.decision===value?" selected":"")+'>'+E(label)+'</option>').join("")+'</select></label>'+
 (c.project?'<div class="reg-project"><div><small>Skill section</small><strong>'+E(current.student.skill)+'</strong></div><div><small>Practical section</small><strong>'+E(current.student.practical)+'</strong></div><div><small>Batch</small><strong>'+E(current.student.batch)+'</strong></div></div>':
 !["passed","awaiting","skip"].includes(s)?'<div class="reg-choosers">'+chooser(c)+'</div>':'')+
 (s==="need"?'<div class="reg-confirm"><label><input type="checkbox" data-course="'+c.index+'" data-field="faculty"'+(r.faculty?" checked":"")+'>Faculty confirmed course and section</label><label><input type="checkbox" data-course="'+c.index+'" data-field="registered"'+(r.registered?" checked":"")+'>I completed registration in official ERP</label></div>':'')+
 '<p class="reg-note">'+E(c.project?"Official guide lists 23IE4058A; project roster lists 23IE4057A for most students. Confirm phase and code.":c.bucket==="C7"?"Choose ONE eligible OE-3 course only.":c.bucket==="C8"?"Elective credits are 3 or 4, depending on selection.":"Candidate sections must be confirmed with faculty before registration.")+'</p></article>';
}
function statusTable(){
 const courses=current.courses,need=courses.filter(c=>status(c)==="need"),count=x=>courses.filter(c=>status(c)===x).length;
 const unknown=courses.filter(c=>["unverified","phase","backlog"].includes(status(c))).length,cr=need.reduce((s,c)=>s+(credit(c)||0),0),variable=need.some(c=>credit(c)===null);
 $("reg-stats").innerHTML=[[need.length,"To register (selected)"],[count("awaiting"),"Results awaiting"],[count("passed"),"Completed"],[unknown,"To verify"]].map(([n,label])=>'<div><strong>'+n+'</strong><span>'+label+'</span></div>').join("");
 $("reg-explainer").textContent=(erp?"Checked against "+erp.rowCount+" declared-result rows pasted in this tab. ":"Paste My CGPA results above or choose course status manually. ")+"Not found in ERP does not prove a course is required; awaiting result does not mean failed.";
 $("stat-credits").textContent=need.length?cr+(variable?"+":""):"—";
 const helper=$("stat-credits").parentElement.querySelector("span");if(helper)helper.textContent="Only courses marked for registration; not degree shortfall";
 $("reg-credits").textContent=need.length?cr+" selected credits"+(variable?" plus an elective with an unconfirmed credit value":""):"No courses selected. Mark a requirement as 'I need to register' to add it.";
 $("reg-progress").textContent=need.filter(c=>record(c.index).registered).length+" of "+need.length+" marked registered";
 $("reg-selected").innerHTML=need.length?need.map(c=>{const r=record(c.index),o=options(c).find(x=>x.code===r.elective),sec=c.project?"Skill "+current.student.skill+" / Practical "+current.student.practical:r.section||"Section not chosen";return '<div class="reg-picked"><span>'+E(c.bucket)+'</span><div><strong>'+E(o?.name||c.name)+'</strong><small>'+E(o?.code||c.code||"Course to select")+' · '+E(sec)+'</small></div><em>'+(r.registered?"Self-marked registered":r.faculty&&eligible(c)?"Faculty checked":"Needs confirmation")+'</em></div>'}).join(""):'<p class="plan-empty">No courses marked for registration yet.</p>';
}
function mandatory(){
 const check=[["23UC0026","Human Values"],["23UC0008","Indian Constitution"],["23UC0009","Ecology & Environment"],["22UC0021","SIL I"],["22UC0022","SIL II"],["22UC0023","SIL III"],["23UC0017","Vedic Mathematics"],["23UC0013","Global Logic Practicum I"],["23UC0014","Global Logic Practicum II"],["23UC0032","Global Logic Practicum III"],["23UC4040M","Lean Six Sigma (CSE-1 applicability)"]];
 $("reg-mandatory").innerHTML=check.filter(x=>x[0]!=="23UC4040M"||current.student.dept==="CSE").map(([code,name])=>{const s=erp?(erp.passed.has(code)?"Passed":erp.failed?.has(code)?"Grade review":erp.awaiting.has(code)?"Awaiting result":erp.other.has(code)?"Grade review":"Not found"):"Not checked";return '<div class="reg-mandatory-row"><strong>'+E(name)+'<small>'+code+'</small></strong><span>'+s+'</span></div>'}).join("");
}
function backlogs(){
 const area=$("reg-backlogs");if(!area)return;
 if(!erp?.failed?.size){area.innerHTML="";return;}
 const codes=[...erp.failed].filter(x=>!erp.passed.has(x));
 if(!codes.length){area.innerHTML="";return;}
 area.innerHTML='<div class="reg-backlog-title">Other unsuccessful / detained results to review</div><p>The ERP record includes non-passing results. These may require backlog or COE action, even when absent from this HTR registration list. A later pass may supersede an earlier result.</p><div class="reg-backlog-codes">'+codes.map(x=>'<span>'+E(x)+'</span>').join("")+'</div>';
}
function render(){
 if(!current)return;
 const shown=current.courses.filter(visible);
 $("course-list").innerHTML=shown.length?shown.map(card).join(""):'<p class="plan-empty">No courses in this category.</p>';
 $("course-count").textContent=shown.length+" shown of "+current.courses.length;
 document.querySelectorAll("[data-reg-filter]").forEach(b=>{b.classList.toggle("active",b.dataset.regFilter===filter);b.setAttribute("aria-pressed",String(b.dataset.regFilter===filter))});
 statusTable();mandatory();backlogs();
}
function output(){
 const n=current.courses.filter(c=>status(c)==="need"),lines=["HTR • STUDENT REGISTRATION CHECKLIST","Student ID: "+currentId,"Cluster: "+current.student.cluster+" · Group: "+current.student.group,"Skill: "+current.student.skill+" · Practical: "+current.student.practical+" · Batch: "+current.student.batch,"","COURSES SELECTED"];
 for(const c of n){const r=record(c.index),o=options(c).find(x=>x.code===r.elective);lines.push(c.bucket+" | "+(o?.name||c.name)+" | "+(o?.code||c.code||"verify code")+" | "+(c.project?"Skill "+current.student.skill+" / Practical "+current.student.practical:r.section||"SECTION NOT CHOSEN")+" | "+(credit(c)??"credit to verify")+" credits | Faculty confirmed: "+(r.faculty?"Yes":"No")+" | Registered (student reported): "+(r.registered?"Yes":"No"))}
 lines.push("","STUDENT-PREPARED PLANNING LIST — not official registration.","Confirm all requirements, course codes, sections and fee clearance with university.");return lines.join("\n");
}
window.addEventListener("htr:render",e=>{if(!e.detail?.student)return;if(currentId!==e.detail.studentId){currentId=e.detail.studentId;choices.clear();filter="attention"}current=e.detail;erp=e.detail.erpReview;render()});
document.addEventListener("change",e=>{const t=e.target;if(!current||!t.dataset?.field)return;const idx=Number(t.dataset.course),v=record(idx);if(t.dataset.field==="decision"){v.decision=t.value;v.faculty=false;v.registered=false}else if(t.dataset.field==="elective"){v.elective=t.value;v.section="";v.faculty=false}else if(t.dataset.field==="section"){v.section=t.value;v.faculty=false}else if(["faculty","registered"].includes(t.dataset.field))v[t.dataset.field]=t.checked;render()});
document.addEventListener("click",e=>{const b=e.target.closest("[data-reg-filter]");if(b){filter=b.dataset.regFilter;render();return}if(e.target.closest("#reg-download")&&current){const blob=new Blob([output()],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="HTR_Registration_"+currentId+".txt";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}});
document.addEventListener("click",async e=>{
 const button=e.target.closest("#copy-btn");if(!button||!current)return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 try{await navigator.clipboard.writeText(output());button.textContent="Checklist copied";setTimeout(()=>button.textContent="⧉ Copy selected plan",1600)}
 catch{window.alert("Clipboard unavailable. Use Download checklist instead.")}
},true);
})();
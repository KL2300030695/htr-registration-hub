'use strict';
const $=id=>document.getElementById(id);
const clean=x=>String(x??'').trim(), key=x=>clean(x).toLowerCase().replace(/[^a-z0-9]/g,'');
const fail=m=>{throw Error(m)};
const srcHeader=['Student ID','Course Code','Course Name','Section','Student Name','ICP','PSM'];
const formHeader=['Student ID','ICP','PSM','Degree','Semester','Course Code','Course Name','Result'];
function download(name,rows){
 const escape=x=>'"'+clean(x).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['\ufeff',rows.map(r=>r.map(escape).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function csv(text){
 const rows=[];let row=[],v='',quoted=false;
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n';
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'){if(quoted&&text[i+1]==='"'){v+=c;i++}else quoted=!quoted}
  else if(!quoted&&(c===','||c==='\n')){row.push(v.trim());v='';if(c==='\n'){rows.push(row);row=[]}}
  else v+=c;
 }
 if(quoted)fail('Unclosed CSV quote.');return rows;
}
// Read standard Excel ZIP entries locally. Only workbook, relationships, strings and selected sheets are expanded.
async function workbook(file){
 if(file.size>25000000)fail('Use a file under 25 MB.');
 if(/\.csv$/i.test(file.name))return {CSV:async()=>csv(await file.text())};
 const buf=await file.arrayBuffer(),view=new DataView(buf),u=i=>view.getUint32(i,true),s=i=>view.getUint16(i,true);
 let end=buf.byteLength-22;
 while(end>=0&&u(end)!==0x06054b50)end--;
 if(end<0)fail('Save the workbook as .xlsx or CSV.');
 const entries=new Map(),decoder=new TextDecoder();
 for(let i=0,p=u(end+16);i<s(end+10);i++){
  if(u(p)!==0x02014b50)fail('Invalid workbook directory.');
  const name=decoder.decode(buf.slice(p+46,p+46+s(p+28)));
  entries.set(name,p);p+=46+s(p+28)+s(p+30)+s(p+32);
 }
 async function xml(name){
  const p=entries.get(name);if(p===undefined)fail('Missing workbook part. Try CSV.');
  const h=u(p+42),start=h+30+s(h+26)+s(h+28);
  let stream=new Blob([buf.slice(start,start+u(p+20))]).stream();
  if(s(p+10)===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
  const reader=stream.getReader();let n=0,raw='';
  for(;;){const {value,done}=await reader.read();if(done)break;
   if((n+=value.length)>40000000){await reader.cancel();fail('Worksheet too large. Use CSV.')}
   raw+=decoder.decode(value,{stream:true});
  }
  const doc=new DOMParser().parseFromString(raw+decoder.decode(),'application/xml');
  if(doc.querySelector('parsererror'))fail('Unable to read worksheet XML.');
  return doc;
 }
 const all=(el,tag)=>Array.from(el.getElementsByTagNameNS('*',tag));
 const strings=entries.has('xl/sharedStrings.xml')?all(await xml('xl/sharedStrings.xml'),'si').map(x=>x.textContent):[];
 const links=new Map(all(await xml('xl/_rels/workbook.xml.rels'),'Relationship').map(x=>[x.getAttribute('Id'),x.getAttribute('Target')]));
 const sheets=Object.create(null);
 for(const tab of all(await xml('xl/workbook.xml'),'sheet')){
  const target=links.get(tab.getAttribute('r:id'));if(!target?.endsWith('.xml'))continue;
  sheets[tab.getAttribute('name')]=async()=>all(await xml(target.startsWith('/')?target.slice(1):'xl/'+target),'row').map(row=>{
   const values=[];
   for(const cell of all(row,'c')){
    let col=0;for(const c of cell.getAttribute('r').match(/^[A-Z]+/)[0])col=26*col+c.charCodeAt(0)-64;
    const t=cell.getAttribute('t'),v=all(cell,'v')[0]?.textContent;
    values[col-1]=clean(t==='s'?strings[v]:t==='inlineStr'?cell.textContent:v);
   }
   return values;
  });
 }
 return sheets;
}
const aliases={id:'studentid studentidno studentnumber regnumber regdno regno registrationno registrationnumber universityid universiyid universityidno idnumber idno rollno htno',name:'studentname name',code:'coursecode subjectcode',title:'coursename subjectname coursetitle subject',section:'section sectionno sectionnumber sec secno',status:'registrationstatus regstatus status',icp:'icp icpstatus',psm:'psm psmstatus',bucket:'bucketgroup',promotion:'promotion',sem:'regsem',year:'regacademicyear'};
function records(rows){
 const start=rows.slice(0,30).findIndex(r=>r.some(x=>aliases.id.split(' ').includes(key(x))));
 if(start<0)fail('Student ID header missing. Use the template or select another worksheet.');
 const header=rows[start].map(key),cols={};
 for(const [field,names] of Object.entries(aliases))cols[field]=header.findIndex(x=>names.split(' ').includes(x));
 return {header,items:rows.slice(start+1).filter(r=>r.some(clean)).map(r=>Object.fromEntries(Object.entries(cols).map(([k,i])=>[k,clean(r[i])])))};
}
let plans={},privateData=null;
let icpRoster=new Set(),roster=new Set(),src=null,historyRows=new Map(),responses=new Map(),sheets={},visible=[],version=0;
const add=(map,id,value)=>{if(!map.has(id))map.set(id,[]);map.get(id).push(value)};
const unique=arr=>[...new Set(arr.filter(Boolean))];
const columns=['Student ID','Group','ICP','Registration','Course plan & section options','SRC courses & sections','PSM','Declared courses','Degree course history','Student name','ICP company'];
function render(){
 const n=src?.size;
 for(const opt of $('filter').options||[]){
  opt.disabled=(!src&&['Registered','Not in SRC'].includes(opt.value))||(!historyRows.size&&!responses.size&&['Minor','Major','Failed degree courses'].includes(opt.value))||(!responses.size&&opt.value==='Missing responses')||(!src&&!responses.size&&opt.value==='PSM');
  if(opt.disabled&&opt.selected)$('filter').value='All';
 }
 $('counts').textContent=src?n+' registered · '+(roster.size-n)+' not in SRC':roster.size+' students · HTR course plans';
 const q=clean($('query').value).toLowerCase(),filter=$('filter').value;
 visible=[];
 $('save').disabled=false;
 for(const id of roster){
  const plan=plans[id],group='Cluster '+plan.cluster;
  const options=(plan.oe3?"Open Elective 3 · "+plan.oe3.name+" · "+plan.oe3.code+" · "+plan.oe3.status+"\n":"")+plan.courses.filter(c=>!(plan.projectPolicy&&c[0]==="C0")).map(c=>[c[1],c[2],c[3]].filter(Boolean).join(' · ')).join('\n');
  const r=src?.get(id)||[],h=historyRows.get(id)||[],f=responses.get(id)||[];
  const flag=(k,i)=>{const a=unique([k==='icp'&&icpRoster.has(id)?'Yes':'',...r.map(x=>x[k]),...f.map(x=>x[i])].map(key).filter(x=>x&&x!=='unknown').map(x=>['y','yes','1','true',k].includes(x)?'Yes':['n','no','0','false'].includes(x)?'No':'Check'));return a.length>1?'Conflict':a[0]||'Unknown'};
  const displayId=privateData||f.length||h.length||q===id?id:'••••••'+id.slice(-4);
  const row=[displayId,group,plans[id]?.proofPending==='ICP'?'Pending CTC proof':flag('icp',1),!src?'Unverified':r.length?'Registered':'Not in SRC',options,
   unique(r.map(x=>[[x.code,x.title].filter(Boolean).join(' · ')||'Course unavailable',x.section?'Section '+x.section:'Section unavailable'].join(' — '))).join('\n'),
   plans[id]?.proofPending==='Practice School'?'Pending CTC proof':plan.category==='PS-2'?'Yes':flag('psm',2),unique(f.map(x=>x.slice(3).filter(Boolean).join(' · '))).join('\n'),
   h.map(x=>[x.bucket,x.code,x.title,x.year,x.sem,({P:'Passed',F:'Failed'})[x.promotion]||'Unconfirmed'].join(' · ')).join('\n'),
   r[0]?.name||h[0]?.name||privateData?.names[id]||'',privateData?.companies[id]||''];
  if(!row.join(' ').toLowerCase().includes(q))continue;
  if(filter!=='All'&&filter!==row[1]&&filter!==row[3]&&!({'PS-2':plan.category==='PS-2','ICP':['Yes','Pending CTC proof'].includes(row[2]),'PSM':['Yes','Pending CTC proof'].includes(row[6]),'Missing responses':!f.length,'Failed degree courses':h.some(x=>x.promotion==='F'),'Minor':h.some(x=>key(x.bucket)==='minors')||f.some(x=>x[3].includes('Minor')),'Major':h.some(x=>key(x.bucket)==='doublemajorpc')||f.some(x=>x[3].includes('Major'))})[filter])continue;
  visible.push(row);
 }
 $('total').textContent=visible.length+' of '+roster.size+' students · '+(privateData?'Private coordinator copy. Names, ICP companies and degree history included.':'Enter a full ID to view its plan. Names, companies and results are in the private copy.')+' PSM status is unconfirmed.';
 if(!visible.length)$('total').textContent+=(!src&&['Registered','Not in SRC'].includes(filter))?' No current SRC confirmation available.':(!historyRows.size&&['Minor','Major','Failed degree courses'].includes(filter))?' See the private copy for individual course history.':'';
 $('body').replaceChildren();
 const show=[0,1,2,3,4];
 if(src)show.push(5);
 if(src||responses.size)show.push(6);
 if(responses.size)show.push(7);
 if(historyRows.size)show.push(8);
 if(privateData||src||historyRows.size)show.push(9);
 if(privateData)show.push(10);
 $('head').replaceChildren();
 const header=document.createElement('tr');$('head').append(header);
 for(const i of show){const th=document.createElement('th');th.textContent=columns[i];header.append(th)}
 for(const row of visible){
  const tr=$('body').insertRow();
  for(const i of show){
   const cell=tr.insertCell();
   if(i===4&&row[i]){
    const box=document.createElement('details'),label=document.createElement('summary'),info=document.createElement('p');
    label.textContent='View course options';info.textContent=row[i];box.open=q.length>0&&visible.length===1;
    box.append(label,info);cell.append(box);
   }else cell.textContent=row[i]||'—';
  }
 }
}
async function compare(){
 const token=++version;src=null;render();$('notice').textContent='Reading worksheet…';
 try{
  const {header,items}=records(await sheets[$('sheet').value]());
  if(token!==version)return;
  if((header.includes('brach')&&header.includes('dept'))||header.some(x=>['bucketgroup','cgpa','pendingcourse1','registeredcredits'].includes(x)))fail('This appears to be history or planning data. Select the current registered-student export.');
  const next=new Map(),other=new Set();let invalid=0,excluded=0;
  for(const r of items){
   if(!/^\d{10}$/.test(r.id)){invalid++;continue}
   if(!roster.has(r.id)){other.add(r.id);continue}
   if(header.some(x=>aliases.status.split(' ').includes(x))&&!['registered','complete','completed','success','successful','yes','y','1','registrationcompleted'].includes(key(r.status))){excluded++;continue}
   add(next,r.id,r);
  }
  if(!next.size)fail('No registered HTR IDs matched. Check the semester, IDs and registration status column.');
  src=next;
  $('notice').textContent=next.size+' unique HTR IDs · '+other.size+' outside roster · '+invalid+' invalid rows · '+excluded+' rows excluded by registration status.\nNot in SRC means absent from this upload. Verify the file is complete before following up.';
  render();
 }catch(e){if(token===version)$('notice').textContent=e.message}
}
$('src').onchange=async e=>{
 const token=++version;src=null;render();$('sheet').replaceChildren();$('sheet').disabled=true;
 try{
  const book=await workbook(e.target.files[0]);if(token!==version)return;
  sheets=book;for(const name of Object.keys(book))$('sheet').add(new Option(name,name));
  $('sheet').disabled=Object.keys(book).length<2;await compare();
 }catch(e){$('notice').textContent=e.message}
};
$('sheet').onchange=compare;
$('cgpa').onchange=async e=>{
 historyRows=new Map();render();
 try{
  const book=await workbook(e.target.files[0]),read=book['Course Detail'];
  if(!read)fail('Course Detail worksheet missing.');
  const next=new Map();
  for(const r of records(await read()).items)if(roster.has(r.id)&&['minors','doublemajorpc'].includes(key(r.bucket)))add(next,r.id,r);
  historyRows=next;$('feedback').textContent=next.size+' students with degree course records.';render();
 }catch(e){$('feedback').textContent=e.message}
};
$('forms').onchange=async e=>{
 responses=new Map();render();
 try{
  const next=new Map();
  for(const file of e.target.files){
   const [header,...rows]=csv(await file.text());
   if(header.join()!==formHeader.join())fail('Choose only downloaded option forms.');
   for(const r of rows.filter(x=>x.some(Boolean))){
    if(!roster.has(r[0])||r.length!==8)fail('Invalid response in '+file.name);
    add(next,r[0],r);
   }
  }
  responses=next;$('feedback').textContent=next.size+' student responses loaded.';render();
 }catch(e){$('feedback').textContent=e.message}
};
$('add').onclick=()=>{
 const div=document.createElement('div');div.className='row';
 div.innerHTML='<label>Semester<select required><option value="">Select</option>'+Array.from({length:8},(_,i)=>'<option>Sem '+(i+1)+'</option>').join('')+'</select></label><label>Course code<input required pattern=".*\\S.*"></label><label>Course name<input required pattern=".*\\S.*"></label><label>Result<select><option>Registered</option><option>Passed</option><option>Failed</option><option>Awaiting result</option><option>Planned</option></select></label><button type="button" class="secondary">Remove</button>';
 div.querySelector('button').onclick=()=>div.remove();$('rows').append(div);
};
$('student').onsubmit=e=>{
 e.preventDefault();const base=['sid','icp','psm','track'].map(k=>$(k).value);
 if(!roster.has(base[0]))return $('message').textContent='Enter an ID from the HTR roster.';
 const lines=Array.from($('rows').children,r=>Array.from(r.querySelectorAll('input,select'),x=>clean(x.value)));
 if(!lines.length&&base[3]!=='None')return $('message').textContent='Add at least one degree course.';
 if(!lines.length)lines.push(['','','','']);
 download('HTR-'+base[0],[formHeader,...lines.map(x=>base.concat(x))]);$('message').textContent='Response downloaded. Share it privately with your coordinator.';
};
$('save').onclick=()=>download('HTR-review',[columns,...visible]);
$('template').onclick=()=>download('SRC-template',[srcHeader]);
$('filter').onchange=$('query').oninput=render;
function proofWarning(){const p=plans?.[$('sid').value]?.proofPending;const el=$('proof-warning');el.hidden=!p;el.textContent=p?p+" is not approved. Submit annual CTC proof to the coordinator and wait for approval. This form does not grant permission.":""}
$('sid').oninput=()=>{proofWarning();$('icp').value=icpRoster.has($('sid').value)?'Yes':'Unknown';$('message').textContent=''};
$('src').disabled=$('cgpa').disabled=$('forms').disabled=true;
$('private-roster').onchange=async e=>{
 plans={};roster=new Set();icpRoster=new Set();src=null;historyRows=new Map();responses=new Map();$('src').disabled=$('cgpa').disabled=$('forms').disabled=true;
 try{const f=e.target.files?.[0];if(!f)fail('Import current HTR roster.');if(f.size>25000000)fail('Use a JSON file under 25 MB.');const parsed=JSON.parse(await f.text()),data=parsed.records||parsed;
 if(!data||Object.keys(data).length!==196||Object.entries(data).some(([id,r])=>!/^\\d{10}$/.test(id)||!r||!Array.isArray(r.courses)||!Array.isArray(r.verify)))fail('Check HTR roster.');
 plans=data;if(Object.values(data).some(r=>Array.isArray(r.srcRegistered)))src=new Map(Object.entries(data).filter(([,r])=>r.srcRegistered?.length).map(([id,r])=>[id,r.srcRegistered.map(c=>({code:c.code,title:c.name,section:c.components.map(x=>x.join(' ')).join(' / ')}))]));icpRoster=new Set(Object.keys(data).filter(id=>data[id].icp||data[id].icpListed));roster=new Set(Object.keys(data));proofWarning();$('src').disabled=$('cgpa').disabled=$('forms').disabled=false;render();
 }catch(err){render();$('counts').textContent=err.message||'Roster unavailable.';}
};

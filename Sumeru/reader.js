"use strict";

const find = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const menu = find(".hamburger");
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", open);
  menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
}
menu.onclick = () => toggleMenu(menu.getAttribute("aria-expanded") !== "true");
document.addEventListener("click", e => { if (!menu.contains(e.target)) toggleMenu(false); });
document.addEventListener("keydown", e => {
  if(e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    toggleMenu(false);
    menu.focus();
  }
});

const links = all('nav a[href^="#"]');
function markPosition(){
  const nearEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 12;
  const here = nearEnd ? links.at(-1) : links.filter(link => find(link.hash).getBoundingClientRect().top <= 130).at(-1);
  for(const link of links){
    if(link === here) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", markPosition, {passive:true});
markPosition();

const model = "Sumeru-4B";
const subjects = ["FrontierScience-Olympiad", "FrontierScience-Research", "HiPhO", "Humanity’s Last Exam", "IMO-ProofBench", "AIME 2025", "AMO-Bench", "SciCode"];
const broader = ["ZebraLogic", "BBEH Mini", "FinanceReasoning Hard", "MedXpertQA", "MuSR", "LEXam"];
const select = find("#baseline");
const plot = find("#plot");
const show = find("#show-all");
const groups = {
  science: {labels:subjects, baseline:"Qwen3.5-4B", note:"Each dot shows a benchmark score. HiPhO averages 13 exam scores. We average four responses per question without tools or retrieval."},
  teachers: {labels:subjects, baseline:"Self-teacher", note:"The self-teacher is the frozen ER-OPD initialization. The four specialists share its 4B architecture and tokenizer."},
  general: {labels:broader, baseline:"Qwen3.5-4B", note:"The same checkpoint leads all nine compact baselines on these six benchmarks. Changes are relative to the selected model."}
};
let group = "science";
let full = false;
let sortIndex = -1;
let descending = true;
const fmt = value => value.toFixed(2);
const diff = (a,b) => {
  const change = Math.round((a-b)*100)/100;
  return (change>0 ? "+" : change<0 ? "−" : "") + fmt(Math.abs(change));
};
function draw(){
  const {labels,note} = groups[group];
  const rows = scores[group];
  const ref = select.value;
  const ours = rows[model], other = rows[ref];
  show.setAttribute("aria-pressed",full);
  show.querySelector("span").textContent = full ? "Compare two" : "Full table";
  find(".legend").hidden = full;
  find(".chart-top").classList.toggle("table-mode",full);
  find("#table-key").hidden=!full;
  find("#unsort").hidden=sortIndex<0;
  find("#metric-note").textContent = full ? "Select a benchmark to sort all models. Scores use each benchmark’s own scale." : note;
  if(full){
    const models = [model,...Object.keys(rows).filter(key=>key!==model)];
    if(sortIndex >= 0) models.sort((a,b)=>(rows[b][sortIndex]-rows[a][sortIndex])*(descending ? 1 : -1));
    const short = group==="general" ? labels : ["FS-O","FS-R","HiPhO","HLE","ProofBench","AIME ’25","AMO-Bench","SciCode"];
    const peaks=labels.map((_,i)=>Math.max(...models.map(name=>rows[name][i])));
    const block=(names,title="")=>`<tbody>${title?`<tr class="section-row"><th scope="rowgroup">${title}</th><td colspan="${labels.length}"></td></tr>`:""}
      ${names.map(name=>`<tr class="${name===model?"student":""}"><th scope="row">${name}</th>${rows[name].map((v,i)=>
        `<td class="${v===peaks[i]?"best":""} ${sortIndex===i?"sorted":""}"><span>${fmt(v)}</span></td>`).join("")}</tr>`).join("")}</tbody>`;
    const body=group==="science" && sortIndex<0
      ? block([model,...models.slice(8)],"Compact · ≤ 4B")+block(models.slice(1,8),"Larger · 8–40B")
      : block(models);
    plot.innerHTML = `<div class="wide" tabindex="0" role="region" aria-label="Scrollable benchmark table">
      <table><thead><tr><th scope="col">Model <small>${models.length}</small></th>${short.map((s,i)=>
        `<th scope="col" aria-sort="${sortIndex!==i ? "none" : descending ? "descending" : "ascending"}"><button data-sort="${i}" title="${labels[i]}" aria-label="Sort by ${labels[i]}">${s}<svg viewBox="0 0 12 16" aria-hidden="true"><path d="m2 6 4-4 4 4"/><path d="m2 10 4 4 4-4"/></svg></button></th>`).join("")}</tr></thead>${body}</table></div>`;
    return;
  }
  plot.innerHTML = `<div class="dot-header"><span>Benchmark</span><div><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div><span>Ours</span><span>Reference</span><span>Change</span></div>`+
    labels.map((label,i)=>{
      const a=ours[i], b=other[i], delta=diff(a,b);
      return `<div class="dot-row"><span class="name">${label}</span>
        <div class="scale" aria-hidden="true" style="--a:${a}%;--b:${b}%"><u></u><i></i><b></b></div>
        <strong><span class="sr">Sumeru-4B </span>${fmt(a)}</strong>
        <span class="base-score"><span class="sr">${ref} </span>${fmt(b)}</span>
        <span class="difference ${a<b?"loss":""}"><span class="sr">Change </span>${delta}</span></div>`;
    }).join("");
}
function choose(key){
  group=key;
  sortIndex=-1;
  descending=true;
  all("[data-suite]").forEach(button=>button.setAttribute("aria-pressed",button.dataset.suite===key));
  const names=Object.keys(scores[group]).filter(name=>name!==model);
  select.replaceChildren();
  const sections=group==="science" ? [["Compact models",names.slice(7)],["Larger reference models",names.slice(0,7)]] : [["",names]];
  for(const [name,list] of sections){
    const parent=name ? document.createElement("optgroup") : select;
    if(name) {parent.label=name;select.append(parent);}
    for(const key of list) parent.append(new Option(key,key));
  }
  select.value=groups[group].baseline;
  draw();
}
all("[data-suite]").forEach(button=>button.onclick=()=>choose(button.dataset.suite));
select.onchange=draw;
find("#unsort").onclick=()=>{sortIndex=-1;draw();find(".wide").focus({preventScroll:true})};
show.onclick=()=>{full=!full;draw()};
plot.onclick=event=>{
  const header=event.target.closest("[data-sort]");
  if(!header)return;
  const next=Number(header.dataset.sort), left=find(".wide").scrollLeft;
  descending = next!==sortIndex || !descending;
  sortIndex=next;
  draw();
  find(".wide").scrollLeft=left;
  find(`[data-sort="${next}"]`).focus({preventScroll:true});
};
find("#download").onclick=()=>{
  const rows=[["Model", ...groups[group].labels], ...Object.entries(scores[group]).map(([name,values])=>[name,...values.map(fmt)])];
  const csv=rows.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(",")).join("\r\n");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));
  a.download="Sumeru-4B-"+group+".csv";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
choose("science");

const plates={
  "framework":["The training pipeline","Each student trajectory is supervised by one of the four specialists or the frozen self-teacher."],
  "domain-training":["Specialist training","From top to bottom, the three runs cover physics and mathematics, chemistry and biology, and scientific coding."],
  "entropy-scaling":["Entropy regularization at two scales","At update 400, ER-OPD raises the four-suite mean from 25.29% to 29.19% at 4B and from 29.37% to 31.60% at 35B."],
  "teacher-complementarity":["Unique contributions by teacher","A question counts toward unique coverage if exactly one teacher succeeds on at least eight of 16 attempts."]
};
const dialog=find("dialog");
all("[data-figure]").forEach(button=>{
  button.setAttribute("aria-haspopup","dialog");
  button.onclick=()=>{
    const key=button.dataset.figure;
    const [title,caption]=plates[key];
    find("#figure-title").textContent=title;
    find("#caption").textContent=caption;
    find("#graphic").alt=title;
    find("#graphic").src="./assets/"+key+".svg";
    dialog.showModal();
    find(".zoom").scrollTo(0,0);
  };
});
find("dialog button").onclick=()=>dialog.close();
dialog.addEventListener("click",e=>{
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});
let timer;
find("#bib").onclick=async()=>{
  const code=find("#citation-text"), label=find("#bib span");
  try {
    await navigator.clipboard.writeText(code.textContent);
    label.textContent="Copied";
  } catch {
    const selection=getSelection();
    selection.selectAllChildren(code);
    try {label.textContent=document.execCommand("copy")?"Copied":"Select and copy";}
    catch {label.textContent="Select and copy";}
  }
  clearTimeout(timer);timer=setTimeout(()=>label.textContent="Copy BibTeX",2000);
};

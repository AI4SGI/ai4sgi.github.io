"use strict";
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const cover = find(".cover"), lake = find("#lake");
  const ctx = lake.getContext("2d");
  let still = reduced.matches, visible = true, frame, start = performance.now();
  let last = 0, width, height, span, boat, offset = 0, target = 0;
  let rings = [];
  function sizeLake() {
    const rect = lake.getBoundingClientRect(), photo = find(".landscape img").getBoundingClientRect();
    width = rect.width; height = rect.height;
    const ratio = Math.min(1.5, devicePixelRatio);
    lake.width = Math.round(width * ratio); lake.height = Math.round(height * ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    span = photo.height;
    boat = height - span * .052;
  }
  new ResizeObserver(sizeLake).observe(cover);
  sizeLake();
  function animate(time) {
    frame = requestAnimationFrame(animate);
    if (time - last < 32) return;
    last = time;
    const t = (time - start)/1000;
    offset += (target - offset) * .05;
    cover.style.setProperty("--drift", offset.toFixed(2)+"px");
    ctx.clearRect(0,0,width,height);
    const scale = Math.max(.55,Math.min(width/1350,1.6));
    function ripple(x,y,age,radius) {
      ctx.strokeStyle = "rgba(28,58,71," + (.4*Math.sin(Math.PI*age)*(1-age)) + ")";
      ctx.lineWidth = .9;
      ctx.beginPath();
      ctx.ellipse(x,y, radius*age+3, (radius*age+3)*.105, 0, .05, Math.PI*1.92);
      ctx.stroke();
    }
    for(let i=0;i<3;i++) ripple(width/2+offset,boat,(t/5+i/3)%1,124*scale);
    rings = rings.filter(r => time-r.time < 2600);
    for(const r of rings) if(time>=r.time) ripple(r.x,r.y,(time-r.time)/2600,105*scale);
    // A small flight of ink strokes over the distant ridge.
    for(let i=0;i<5;i++){
      const p=(t/51+i*.037)%1, x=width*(.064+p*.174);
      const y=height-span*(.64+p*.13+.025*Math.cos(i*3)) + 4*Math.sin(t*.75+i);
      const wing=(4+2*Math.sin(t*2+i)) * scale;
      ctx.beginPath();ctx.moveTo(x-7*scale,y-wing);
      ctx.quadraticCurveTo(x-2*scale,y-wing,x,y);
      ctx.quadraticCurveTo(x+3*scale,y-wing,x+7*scale,y-wing*.83);
      ctx.strokeStyle="rgba(27,52,62,"+(.58*Math.sin(p*Math.PI))+")";ctx.stroke();
    }
  }
  function setMotion() {
    cancelAnimationFrame(frame);
    cover.classList.toggle("still",still || !visible);
    if(visible && !still && !document.hidden) frame=requestAnimationFrame(animate);
  }
  cover.addEventListener("pointermove",e=>{
    if(e.pointerType==="mouse" && !still) target=(e.clientX/width-.5)*12;
  });
  cover.addEventListener("pointerleave",()=>target=0);
  cover.addEventListener("pointerdown",e=>{
    if(still || e.target.closest("button,a"))return;
    const box=lake.getBoundingClientRect();
    for(const delay of [0,350,690]) rings.push({x:e.clientX-box.left,y:e.clientY-box.top,time:performance.now()+delay});
    rings=rings.slice(-18);
  });
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;setMotion()}).observe(cover);
  setMotion();

  const chapters = [
    ["Learning to construct proofs","Qwen3.5-4B learns from about 10,000 mathematical proofs. We freeze the resulting proof-SFT model as a teacher.","framework","See the full method"],
    ["Keeping other solutions in reach","A fresh copy of Qwen3.5-4B generates solutions. The proof teacher scores each token, while entropy regularization at β = 0.5 preserves alternative continuations.","entropy-scaling","Compare OPD and ER-OPD"],
    ["Three RL runs, four specialists","Physics RL yields an early physics teacher and a later math teacher. The other runs use rubrics for chemistry and biology, and executable tests for code.","domain-training","View training curves"],
    ["Matching each prompt to one teacher","One teacher scores the student’s own response token by token. We match prompts to each specialist’s strengths and use the frozen ER-OPD model for proofs.","teacher-complementarity","Compare teacher coverage"]
  ];
  const roles=[
    ["Physics","Physics","An earlier checkpoint from physics RL reaches strong physics accuracy with relatively short solutions.",2],
    ["Math","Math","The same physics run continues training. Its later checkpoint produces longer derivations and is especially strong on mathematics.",4],
    ["Chemistry & Biology","Chem & Bio","Rubric rewards give credit for individual steps in an open-ended scientific answer, including solutions with different wording.",1],
    ["Scientific coding","SciCode","The coding specialist learns from running generated programs against executable tests.",7],
    ["Self-teacher","Self","A frozen copy of the ER-OPD model guides the student on proof prompts. This path does not require another RL run.",5]
  ];
  const icons=[
    '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    '<path d="M6 3h12v18H6zM9 7h6M9 11h4M10 16l1.5 1.5L15 14"/>',
    '<path d="M2 18c4 0 6-12 10-12s6 12 10 12M3 18c6 0 5-8 9-8s4 8 9 8"/>',
    '<ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-45 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(45 12 12)"/><circle cx="12" cy="12" r="1"/>',
    '<path d="M18 7V4H6l8 8-8 8h12v-3"/>',
    '<path d="M9 3h6M10 3v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8"/>',
    '<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
    '<rect x="4" y="4" width="12" height="12" rx="3"/><path d="M9 19v1h11V9h-1"/>'
  ];
  const map=find(".map"), river=find(".rivers"), nodes=find("#nodes"), story=find("#story-copy");
  const evidence=find("#evidence"), compare=find("#compare-teacher");
  const stageButtons=all("[data-step]"), journey=find("#journey");
  const labels=["Qwen3.5-4B","Proof-SFT","ER-OPD",...roles.map(r=>r[1]),"Sumeru-4B"];
  const colors=["#3a5262","#516976","#275b5e","#2c637b","#916024","#47816d","#695a89","#647780","#b4412b"];
  nodes.innerHTML=labels.map((label,i)=>`<button class="node" style="--tint:${colors[i]}" aria-label="${roles[i-3]?.[0] || label}" aria-pressed="false">
    <span class="orb">${i===8?'<img src="assets/summit.svg" alt="">':'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[i]+'</svg>'}</span><span class="model-label">${label}</span></button>`).join("");
  const buttons=all(".node");
  let stage=-1, teacher=-1, elapsed=0, prev=0, raf, onScreen=false;
  const lesson=find("#lesson");
  const prompts=["Oscillation period","Mathematical reasoning","Orbital symmetry","Mesh segmentation","Proof construction"];
  const samples=[
    ["Prove for positive a, b, c", `<math display="block"><munderover><mo>∑</mo><mtext>cyc</mtext><mrow/></munderover><mfrac><mrow><mi>a</mi><mi>b</mi></mrow><mrow><mi>a</mi><mo>+</mo><mi>b</mi></mrow></mfrac><mo>≤</mo><mfrac><mrow><mn>3</mn><mo>(</mo><mi>a</mi><mi>b</mi><mo>+</mo><mi>b</mi><mi>c</mi><mo>+</mo><mi>c</mi><mi>a</mi><mo>)</mo></mrow><mrow><mn>2</mn><mo>(</mo><mi>a</mi><mo>+</mo><mi>b</mi><mo>+</mo><mi>c</mi><mo>)</mo></mrow></mfrac></math>`],
    ["Top 20 + tail entropy · nats", `<div class="bars" title="Mean entropy on matched prefixes (nats)"><span>Proof-SFT</span><i style="--w:48.905%"></i>0.134<span>ER-OPD</span><i style="--w:100%"></i>0.274</div>`],
  ];
  // The physics run supplies both the early physics and later math checkpoints.
  const check=`<svg class="verified" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" pathLength="1"/></svg>`;
  const runs=[
    {start:0, teachers:[0,1], title:"Physics · verify the period",
      visual:`<div class="oscillation">
        <svg viewBox="0 0 38 46" aria-hidden="true"><path d="M5 3h28M19 3v19"/><rect x="9" y="22" width="20" height="17" rx="2" fill="var(--paper)"/></svg>
        <span>F = βℓ²</span><math><mi>T</mi><mo>=</mo><mn>2</mn><mi>π</mi><msqrt><mfrac><mi>M</mi><mrow><mn>2</mn><mi>β</mi><msub><mi>ℓ</mi><mn>0</mn></msub></mrow></mfrac></msqrt></math>${check}
      </div>`},
    {start:1900, teachers:[2], title:"Chem & Bio · rubric checks",
      visual:`<div class="rubric">
        <div><svg viewBox="0 0 48 42" aria-hidden="true" class="water">
          <path d="M7 32L24 16L41 32" pathLength="1"/>
          <circle cx="24" cy="16" r="9"/><circle cx="7" cy="32" r="5"/><circle cx="41" cy="32" r="5"/>
        </svg><span>H₂O orbitals<b>ϕ₁ : A₁</b></span>${check}</div>
        <div><svg viewBox="0 0 38 44" aria-hidden="true" class="leaf">
          <path d="M7 36Q-2 16 32 4Q38 39 7 36ZM4 41L26 14M14 28L14 21M14 28L23 27" pathLength="1"/>
        </svg><span>Dole effect<b>¹⁸O rises</b></span>${check}</div>
      </div>`},
    {start:4500, teachers:[3], title:"SciCode · test mesh labels",
      visual:`<div class="mesh-test">
        <svg viewBox="0 0 80 48" role="img" aria-label="Split mesh vertices by the sign of the Fiedler vector">
          <g class="halves"><path d="M3 20L21 4L40 11V37L21 44Z"/><path d="M40 11L59 4L77 28L59 44L40 37Z"/></g>
          <path d="M3 20L40 11L21 44V4L40 37L59 4V44L40 11L77 28L40 37" pathLength="1"/>
          <path class="cut" d="M40 1V47"/>
        </svg>
        <div><code>labels = v2 &gt; 0</code><span>${check} Segmentation test</span></div>
      </div>`}
  ];
  let runIndex=-1;
  function showRun(index){
    if(runIndex===index)return;
    runIndex=index;
    const run=runs[index];
    lesson.innerHTML=`<div class="run-note" style="--accent:${colors[run.teachers[0]+3]}"><small>${run.title}</small>${run.visual}</div>`;
    if(teacher<0)highlightStage();
  }
  function annotate(n,i){
    const [label,content]=samples[n]||["Prompt matching", ""];
    if(i<0){
      lesson.innerHTML=`<div><small>${label}</small>${content}</div>`;
      return;
    }
    lesson.innerHTML=`<div style="--accent:${colors[i+3]}"><small>Example match · ${roles[i][1]}</small>
      <div class="match"><svg viewBox="0 0 24 24">${icons[i+3]}</svg>${prompts[i]}</div></div>`;
  }
  const durations=[5500,6000,6500,7500];
  let activeRoute=-1;
  function route(i){
    if(activeRoute===i)return;
    activeRoute=i;
    if(i>=0)annotate(3,i);
    buttons.slice(3,8).forEach((b,k)=>b.classList.toggle("teaching",k===i));
    all('.flow[data-part="3"]').forEach(g=>{
      g.classList.toggle("waiting",i>=0 && Number(g.dataset.person)!==i);
    });
  }
  // Each link records its teaching stage; the final five routes are alternatives per prompt.
  const links=[[0,1,0],[0,2,1],[1,2,1],...[3,4,5,6,7].map(i=>[2,i,i===7?3:2]),...[3,4,5,6,7].map(i=>[i,8,3])];
  function layout(){
    const w=map.clientWidth, h=map.clientHeight;
    if(!w || !h) return;
    const portrait=matchMedia("(max-width:777px)").matches;
    const coords=portrait
      ? [[17,13],[81,13],[50,35],[10,60],[30,60],[50,60],[70,60],[90,60],[50,84]]
      : [[7,48],[22,20],[37,48],[62,10],[62,29],[62,48],[62,67],[62,86],[91,48]];
    const xy=coords.map(([x,y])=>[x*w/100,y*h/100]);
    buttons.forEach((b,i)=>{
      b.style.left=coords[i][0]+"%";
      b.style.top=coords[i][1]+"%";
    });
    river.setAttribute("viewBox","0 0 "+w+" "+h);
    river.innerHTML=links.map(([a,b,s],index)=>{
      const [x,y]=xy[a], [end,ey]=xy[b];
      const dx=end-x, dy=ey-y;
      const id=b===8?a:b;
      function path(k){
        // Physics and math share one RL trajectory before the two checkpoints.
        if (a===2 && (b===3 || b===4) && !portrait) {
          const branchX=x+dx*.54, branchY=h*.197;
          return `M${x},${y} C${x+dx*.28},${y+k} ${x+dx*.22},${branchY+k*.55} ${branchX},${branchY+k*.45} S${end-dx*.23},${ey+k*.5} ${end},${ey}`;
        }
        if(portrait && index===0)return `M${x},${y} Q${w/2},${y-h*.11+k} ${end},${ey}`;
        if(portrait)return `M${x},${y} C${x+k},${y+dy*.55} ${end-k},${y+dy*.39} ${end},${ey}`;
        return `M${x},${y} C${x+dx*.51},${y+k} ${end-dx*.48},${ey+k*.6} ${end},${ey}`;
      }
      const d=path(0), ink=colors[id];
      const wisps=Array.from({length:9},(_,i)=>`<path d="${path((i-4)*(portrait?2.8:4.8))}" opacity="${.29-Math.abs(i-4)*.04}"/>`).join("");
      return `<g class="flow" data-part="${s}" data-person="${id-3}" style="color:${ink}">
        ${wisps}<path d="${d}" stroke-width="1.5" opacity=".75"/>
        <path class="run" d="${d}" pathLength="100" stroke-width="2.4"/>
        <circle r="3.1" fill="currentColor" stroke="none"><animateMotion dur="${2.6+index%4*.28}s" begin="-${(index%5)*.62}s" repeatCount="indefinite" path="${d}"/></circle>
      </g>`;
    }).join("");
    highlightStage();
    const saved=activeRoute;activeRoute=-1;route(saved);
    sync();
  }
  function highlightStage(){
    const focus=teacher<0 && stage===2 ? runs[runIndex]?.teachers : null;
    const relevant=focus ? [2,...focus.map(i=>i+3)] : stage<0 ? labels.map((_,i)=>i)
      : teacher>=0 ? [2,teacher+3,8] : [[0,1],[0,1,2],[2,3,4,5,6],[3,4,5,6,7,8]][stage];
    buttons.forEach((b,i)=>{
      b.classList.toggle("training-now",Boolean(focus?.includes(i-3)));
      b.classList.toggle("quiet",!relevant.includes(i));
      b.setAttribute("aria-pressed",teacher>=0?i===teacher+3:stage>=0&&[1,2,-1,8][stage]===i);
    });
    all(".flow").forEach(g=>{
      const live = focus ? g.dataset.part==="2" && focus.includes(Number(g.dataset.person)) : teacher>=0 ? Number(g.dataset.person)===teacher
        : stage<0 || Number(g.dataset.part)===stage;
      g.classList.toggle("quiet",!live);
      g.classList.toggle("lit",live && stage>=0);
    });
  }
  function setStage(n,expert=-1){
    stage=n;teacher=expert;elapsed=0;
    route(-1);
    stageButtons.forEach((b,i)=>{
      b.setAttribute("aria-pressed",i===n);
      b.style.setProperty("--progress",i<n?"100%":"0%");
    });
    runIndex=-1;
    if(n===2)showRun(expert<0?0:runs.findIndex(r=>r.teachers.includes(expert)));
    else if(n===3 && expert<0)route(0);
    else annotate(n,expert);
    compare.hidden=expert<0;
    let [title,text,key,caption]=chapters[n]||["","","domain-training","Specialist training curves"];
    if(expert>=0){
      const [name,,explanation,index]=roles[expert];
      title=name==="Self-teacher"?name:name+" teacher";
      text=explanation;
      key=expert===4?"framework":"teacher-complementarity";caption=expert===4?"Full method":"Teacher coverage";
      const t=scores.teachers;
      compare.textContent="Compare all scores";
      story.innerHTML=`<h3>${title}</h3><p>${text}</p>
        <p class="sample"><strong>${subjects[index]}</strong> &nbsp; Teacher ${fmt(t[name][index])} &nbsp; / &nbsp; Sumeru-4B ${fmt(t[model][index])}</p>`;
    }else{
      story.innerHTML=`<h3>${title}</h3><p>${text}</p>`;
    }
    evidence.hidden=key==="framework";
    evidence.parentElement.hidden=evidence.hidden && compare.hidden;
    evidence.dataset.figure=key;
    evidence.textContent=caption;
    story.getAnimations().forEach(a=>a.cancel());
    if(!reduced.matches) story.animate([{opacity:.3,transform:"translateY(5px)"},{opacity:1,transform:"none"}],{duration:360});
    highlightStage();
  }
  function tick(now){
    const duration=teacher>=0?10000:durations[stage];
    elapsed+=Math.max(0,now-prev);prev=now;
    stageButtons[stage].style.setProperty("--progress",Math.min(100,100*elapsed/duration)+"%");
    if(stage===2 && teacher<0)showRun(runs.findLastIndex(r=>elapsed>=r.start));
    // One teacher supervises each response, not an average of all five.
    if(stage===3 && teacher<0)route(Math.min(4,Math.floor(5*elapsed/duration)));
    if(elapsed>=duration)setStage((stage+1)%chapters.length);
    raf=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(raf);
    const active=onScreen && !document.hidden && !dialog.open;
    const move=active && !reduced.matches;
    if(move)river.unpauseAnimations();else river.pauseAnimations();
    map.classList.toggle("motionless",!move);
    map.classList.toggle("paused",!move);
    if(move){prev=performance.now();raf=requestAnimationFrame(tick)}
  }
  function showStage(n,i=-1){
    setStage(n,i);
    if(journey.getBoundingClientRect().top>innerHeight*.19) journey.scrollIntoView({block:"start"});
  }
  stageButtons.forEach((b,i)=>b.onclick=()=>showStage(i));
  buttons.forEach((b,i)=>b.onclick=()=>{
    if(i>=3 && i<=7) showStage(i===7?3:2,i-3);
    else showStage(i<2?0:i===2?1:3);
  });
  compare.onclick=()=>{
    if(teacher<0)return;
    full=false;
    choose("teachers");
    select.value=roles[teacher][0];draw();
    select.focus({preventScroll:true});
    find("#results").scrollIntoView();
  };
  new ResizeObserver(layout).observe(map);
  new IntersectionObserver(([entry])=>{ onScreen=entry.isIntersecting;sync() },{threshold:.15}).observe(map);
  document.addEventListener("visibilitychange",()=>{sync();setMotion()});
  new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:["open"]});
  reduced.addEventListener("change",()=>{still=reduced.matches;setMotion();sync()});
  setStage(0);
  layout();
})();

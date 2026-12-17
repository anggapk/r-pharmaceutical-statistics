"use strict";
const $=id=>document.getElementById(id);
const colors=["#007f83","#c18e31","#517ea2"], ink="#163543", muted="#596f75", line="#d9e5e3";
const names={home:"Beranda",r:"Mengenal R",stats:"Statistika",opt:"Optimasi formulasi",release:"Evaluasi rilis",quiz:"Kuis pengetahuan",resources:"Materi & skrip"};
const modules=["r","stats","opt","release"];
let completed=new Set();
try{const saved=JSON.parse(localStorage.getItem("pharmastats-progress-v1")||"[]");completed=new Set(saved.filter(v=>modules.includes(v)));}catch{}
function updateProgress(){
  $("progressLabel").textContent=completed.size+"/4";
  $("progressBar").style.width=(completed.size/4*100)+"%";
  document.querySelectorAll("[data-done]").forEach(el=>el.textContent=completed.has(el.dataset.done)?"✓":"");
  document.querySelectorAll("[data-complete]").forEach(btn=>{btn.textContent=completed.has(btn.dataset.complete)?"Selesai ✓":"Tandai selesai";btn.setAttribute("aria-pressed",String(completed.has(btn.dataset.complete)));});
}
function closeMenu(){$("sidebar").classList.remove("open");$("menuBtn").setAttribute("aria-expanded","false");}
function go(name, replace=false){
  if(!names[name])name="home";
  document.querySelectorAll("[data-section]").forEach(el=>el.classList.toggle("active",el.dataset.section===name));
  document.querySelectorAll("[data-page]").forEach(el=>{let active=el.dataset.page===name;el.classList.toggle("active",active);if(active)el.setAttribute("aria-current","page");else el.removeAttribute("aria-current");});
  $("crumb").textContent=names[name];document.title=names[name]+" | R for Pharmaceutical Statistics";
  closeMenu();
  if(location.hash!=="#"+name){if(replace)history.replaceState(null,"","#"+name);else history.pushState(null,"","#"+name);}
  if(name==="stats")calculateStats();if(name==="opt")updateOpt();if(name==="release")calculateF2();
  window.scrollTo({top:0,behavior:"instant"});
}
document.querySelectorAll("[data-page]").forEach(btn=>btn.addEventListener("click",()=>go(btn.dataset.page)));
document.querySelectorAll("[data-go]").forEach(btn=>btn.addEventListener("click",()=>go(btn.dataset.go)));
document.querySelectorAll("[data-complete]").forEach(btn=>btn.addEventListener("click",()=>{let name=btn.dataset.complete;if(completed.has(name))completed.delete(name);else completed.add(name);try{localStorage.setItem("pharmastats-progress-v1",JSON.stringify([...completed]));}catch{}updateProgress();}));
$("menuBtn").addEventListener("click",()=>{let open=$("sidebar").classList.toggle("open");$("menuBtn").setAttribute("aria-expanded",String(open));});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMenu();});
window.addEventListener("popstate",()=>go(location.hash.slice(1),true));
window.addEventListener("hashchange",()=>go(location.hash.slice(1),true));
let toastTimer;
function toast(message){let el=document.querySelector(".toast");if(!el){el=document.createElement("div");el.className="toast";el.setAttribute("role","status");document.body.append(el);}el.textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.remove(),2200);}
document.querySelectorAll("[data-copy]").forEach(btn=>btn.addEventListener("click",async()=>{const content=$(btn.dataset.copy).textContent;try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(content);else {const ta=document.createElement("textarea");ta.value=content;ta.style.position="fixed";ta.style.opacity="0";document.body.append(ta);ta.select();if(!document.execCommand("copy"))throw Error("copy");ta.remove();}toast("Kode disalin.");}catch{toast("Tidak dapat menyalin otomatis. Pilih teks kode untuk menyalin.");}}));
$("runBasics").addEventListener("click",()=>{$("basicOutput").textContent="> mean(x)\n[1] 7\n> sd(x)\n[1] 2\n> length(x)\n[1] 3\n> x[2]\n[1] 7";});
const fmt=(x,d=2)=>Number(x).toLocaleString("id-ID",{minimumFractionDigits:d,maximumFractionDigits:d});
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
const sd=x=>{let m=mean(x);return Math.sqrt(x.reduce((a,b)=>a+(b-m)**2,0)/(x.length-1))};
const median=x=>{let a=x.slice().sort((a,b)=>a-b),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2};
function parse(s,label,min=2,max=500){const raw=s.trim();if(!raw)throw Error(label+": masukkan data.");const tokens=raw.split(/[\s,;]+/).filter(Boolean);if(tokens.length<min||tokens.length>max)throw Error(label+": jumlah nilai harus "+min+"–"+max+".");const values=tokens.map(v=>{if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?$/.test(v))throw Error(label+": nilai tidak valid ("+v+"). Gunakan titik desimal.");const n=Number(v);if(!Number.isFinite(n))throw Error(label+": nilai tidak berhingga.");return n;});return values;}
function chartCtx(id,h){const canvas=$(id);const w=canvas.clientWidth;if(w<50)return null;const scale=Math.min(window.devicePixelRatio||1,2);canvas.style.height=h+"px";canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);const ctx=canvas.getContext("2d");ctx.scale(scale,scale);ctx.clearRect(0,0,w,h);ctx.fillStyle="#fff";ctx.fillRect(0,0,w,h);return {ctx,w,h};}
function label(ctx,t,x,y,align="left",c=muted,bold=false,sz=12){ctx.fillStyle=c;ctx.font=(bold?"bold ":"")+sz+"px Arial, sans-serif";ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillText(t,x,y);}
function stroke(ctx,x1,y1,x2,y2,c=line,width=1){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function dot(ctx,x,y,c,r=4.5){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
const defaultStats=["6.8, 7.2, 7.5, 7.1, 6.9, 7.6, 7.0, 7.4","8.1, 8.7, 8.2, 8.9, 8.4, 8.6, 8.0, 8.5","9.0, 9.6, 9.3, 9.8, 9.1, 9.7, 9.4, 9.2"];
let statsData=[];
function calculateStats(){
 try{statsData=["A","B","C"].map(x=>parse($("stat"+x).value,"Formula "+x));
  if(statsData.flat().some(v=>v<0||v>1e6))throw Error("Waktu hancur harus bernilai 0 hingga 1.000.000 menit.");
  $("statError").textContent="";
  $("statResults").innerHTML="";
  statsData.forEach((a,i)=>{const tr=document.createElement("tr");["ABC"[i],a.length,fmt(mean(a)),fmt(sd(a)),fmt(median(a))].forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td);});$("statResults").append(tr);});
  let ranked=statsData.map((v,i)=>({m:mean(v),n:"ABC"[i]})).sort((a,b)=>b.m-a.m);
  $("statInsight").textContent="Rerata tertinggi: Formula "+ranked[0].n+" ("+fmt(ranked[0].m)+" menit). Perbedaan deskriptif belum membuktikan signifikansi statistik.";
  $("statsCode").textContent=statsData.map((v,i)=>"f"+("ABC"[i])+" <- c("+v.join(", ")+")").join("\n")+"\n\nringkas <- function(x) c(n=length(x), mean=mean(x),\n  sd=sd(x), median=median(x))\nsapply(list(A=fA, B=fB, C=fC), ringkas)";
  drawStats();
 }catch(e){$("statError").textContent=e.message;$("statResults").innerHTML="";$("statInsight").textContent="Perbaiki input untuk menampilkan hasil."; $("statsCode").textContent="# Data belum valid";statsData=[];const a=chartCtx("statsChart",260);if(a)label(a.ctx,"Data belum valid",a.w/2,a.h/2,"center");}
}
function drawStats(){const a=chartCtx("statsChart",260);if(!a||!statsData.length)return;const{ctx,w,h}=a, x0=76,x1=w-20,y0=22,y1=h-42;const flat=statsData.flat();let min=Math.min(...flat),max=Math.max(...flat),pad=(max-min)*.10||.5;min=Math.max(0,min-pad);max+=pad;if(max===min)max=min+1;const px=v=>x0+(v-min)/(max-min)*(x1-x0);for(let j=0;j<=4;j++){let v=min+(max-min)*j/4,x=px(v);stroke(ctx,x,y0,x,y1);label(ctx,fmt(v,max-min<2?2:1),x,y1+15,"center");}
statsData.forEach((group,i)=>{const y=y0+(i+.5)*(y1-y0)/3;label(ctx,"Formula "+"ABC"[i],x0-7,y,"right",ink,true,12);stroke(ctx,px(Math.min(...group)),y,px(Math.max(...group)),y,colors[i],2);group.forEach((v,j)=>dot(ctx,px(v),y+((j%3)-1)*10,colors[i],4.2));stroke(ctx,px(mean(group)),y-18,px(mean(group)),y+18,ink,3);});label(ctx,"Waktu hancur (menit)",(x0+x1)/2,h-8,"center",ink,false,12);}
$("calcStats").addEventListener("click",calculateStats);
$("resetStats").addEventListener("click",()=>{["A","B","C"].forEach((v,i)=>$("stat"+v).value=defaultStats[i]);calculateStats();});
function predict(hpmc,force){const x=(hpmc-20)/5,y=(force-8)/2;const q1=31.2083333333333-5.8333333333333*x-2.25*y+2.875*x*x+.625*y*y+1.5*x*y;const q8=87.0625-4.9166666666667*x-3*y-3.1875*x*x-1.9375*y*y-x*y;const d1=Math.max(0,1-Math.abs(q1-30)/5),d8=Math.min(1,Math.max(0,(q8-85)/10));return {q1,q8,d1,d8,D:Math.sqrt(d1*d8),x,y};}
let optimum=null;function findOptimum(){let best=null;for(let j=0;j<=200;j++){for(let i=0;i<=200;i++){let h=15+i*.05,f=6+j*.02,r=predict(h,f);if(!best||r.D>best.D)best={h,f,...r};}}return best;}
function mix(a,b,t){return a.map((v,i)=>Math.round(v+(b[i]-v)*t));}
function heatColor(v){const low=[230,243,237],mid=[115,191,180],high=[0,111,115];const t=Math.max(0,Math.min(1,v/.45));const c=t<.5?mix(low,mid,t*2):mix(mid,high,(t-.5)*2);return "rgb("+c.join(",")+")";}
function drawHeat(hpmc,force){const a=chartCtx("heatChart",290);if(!a)return;const {ctx,w,h}=a,x0=46,x1=w-22,y0=12,y1=h-65,cols=60,rows=45;
for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){let H=15+(i+.5)/cols*10,F=10-(j+.5)/rows*4;ctx.fillStyle=heatColor(predict(H,F).D);ctx.fillRect(x0+i*(x1-x0)/cols,y0+j*(y1-y0)/rows,(x1-x0)/cols+1,(y1-y0)/rows+1);}
ctx.strokeStyle="#b1cbc7";ctx.strokeRect(x0,y0,x1-x0,y1-y0);
[15,17.5,20,22.5,25].forEach(v=>label(ctx,fmt(v,v%1?1:0),x0+(v-15)/10*(x1-x0),y1+16,"center"));
[6,7,8,9,10].forEach(v=>label(ctx,String(v),x0-9,y1-(v-6)/4*(y1-y0),"right"));
const px=x0+(hpmc-15)/10*(x1-x0),py=y1-(force-6)/4*(y1-y0);ctx.beginPath();ctx.arc(px,py,8,0,Math.PI*2);ctx.fillStyle="#e6b85e";ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=2.3;ctx.stroke();
label(ctx,"HPMC (% b/b)",(x0+x1)/2,y1+33,"center",ink);ctx.save();ctx.translate(10,(y0+y1)/2);ctx.rotate(-Math.PI/2);label(ctx,"Gaya tekan (kN)",0,0,"center",ink);ctx.restore();
const lw=130, lx=x0+(x1-x0-lw)/2, ly=h-12;for(let i=0;i<lw;i++){ctx.fillStyle=heatColor(i/(lw-1)*.45);ctx.fillRect(lx+i,ly-5,1,10);}label(ctx,"0",lx-8,ly,"right");label(ctx,"0,45",lx+lw+8,ly,"left");}
function updateOpt(){let H=Number($("hpmc").value),F=Number($("force").value),r=predict(H,F);
 $("hpmcVal").textContent=fmt(H)+"%";$("forceVal").textContent=fmt(F)+" kN";
 $("q1").textContent=fmt(r.q1)+"%";$("q8").textContent=fmt(r.q8)+"%";$("desir").textContent=fmt(r.D,3);
 $("optInsight").textContent=r.D===0?"Skor 0: minimal satu respons tidak memenuhi batas desirability simulasi.": "Skor gabungan "+fmt(r.D,3)+". d₁ = "+fmt(r.d1,3)+" dan d₈ = "+fmt(r.d8,3)+". Pilih kandidat lalu konfirmasi secara eksperimental.";
 $("optCode").textContent="# Gunakan m1 dan m8 dari skrip praktikum Part II\nbaru <- data.frame(x1="+r.x.toFixed(2)+", x2="+r.y.toFixed(2)+")\nQ1 <- predict(m1, newdata=baru)\nQ8 <- predict(m8, newdata=baru)\nd1 <- pmax(0, 1-abs(Q1-30)/5)\nd8 <- pmin(1, pmax(0,(Q8-85)/10))\nsqrt(d1*d8)";
 drawHeat(H,F);
}
["hpmc","force"].forEach(x=>$(x).addEventListener("input",updateOpt));
$("findOpt").addEventListener("click",()=>{optimum=optimum||findOptimum();$("hpmc").value=optimum.h.toFixed(2);$("force").value=optimum.f.toFixed(2);updateOpt();toast("Kandidat optimum dalam grid simulasi ditemukan.");});
$("resetOpt").addEventListener("click",()=>{$("hpmc").value="20";$("force").value="8";updateOpt();});
$("heatChart").addEventListener("click",e=>{const b=e.target.getBoundingClientRect(),x0=46,x1=b.width-22,y0=12,y1=b.height-65;let x=e.clientX-b.left,y=e.clientY-b.top;if(x<x0||x>x1||y<y0||y>y1)return;let H=15+(x-x0)/(x1-x0)*10,F=10-(y-y0)/(y1-y0)*4;$("hpmc").value=(Math.round(H*20)/20).toFixed(2);$("force").value=(Math.round(F*50)/50).toFixed(2);updateOpt();});
const defaultF2=["5, 10, 15, 20, 30, 45","20, 40, 58, 73, 88, 96","18, 37, 55, 69, 86, 95"];
let releaseData=null;
function f2calc(t,R,T){if(t.length!==R.length||R.length!==T.length)throw Error("Jumlah waktu dan nilai kedua profil harus sama.");if(t.some((v,i)=>v<=0||i>0&&v<=t[i-1]))throw Error("Waktu harus positif dan meningkat tanpa duplikasi.");if([...R,...T].some(v=>v<0||v>100))throw Error("Nilai disolusi harus berada dalam rentang 0–100%.");let cutoff=R.findIndex((v,i)=>v>85||T[i]>85);let n=cutoff===-1?R.length:cutoff+1;if(n<3)throw Error("Kurang dari 3 titik sebelum/hingga pertama kali salah satu rerata melampaui 85%. Evaluasi kriteria metode lain.");const mse=R.slice(0,n).reduce((s,r,i)=>s+(r-T[i])**2,0)/n;return {n,v:50*Math.log10(100/Math.sqrt(1+mse))};}
function calculateF2(){try{let t=parse($("times").value,"Waktu",3,50),R=parse($("ref").value,"Referensi",3,50),T=parse($("test").value,"Uji",3,50),{n,v}=f2calc(t,R,T);releaseData={t,R,T,n,v};$("f2Error").textContent="";$("f2Val").textContent=fmt(v,2);$("f2Round").textContent="Pembulatan: "+Math.round(v);$("f2N").textContent=n+" / "+t.length;$("f2Time").textContent="Hingga "+fmt(t[n-1],0)+" menit";
$("f2Insight").textContent="f₂ "+(v>=50?"≥ 50, menunjukkan kemiripan numerik ilustratif.":"< 50, tidak mencapai ambang kemiripan numerik ilustratif.")+" Kelayakan regulatori belum dinilai (data antarunit tidak tersedia).";
$("f2Code").textContent="waktu <- c("+t.join(", ")+")\nR <- c("+R.join(", ")+")\nT <- c("+T.join(", ")+")\nidx <- seq_len("+n+")\nf2 <- 50*log10(100/sqrt(1+mean((R[idx]-T[idx])^2)))\nf2";
drawRelease();}catch(e){releaseData=null;$("f2Error").textContent=e.message;$("f2Val").textContent="–";$("f2Round").textContent="–";$("f2N").textContent="–";$("f2Time").textContent="–";$("f2Insight").textContent="Perbaiki input untuk menghitung f₂.";$("f2Code").textContent="# Data belum valid";let a=chartCtx("releaseChart",260);if(a)label(a.ctx,"Data belum valid",a.w/2,a.h/2,"center");}}
function drawRelease(){const a=chartCtx("releaseChart",260);if(!a||!releaseData)return;const {ctx,w,h}=a,{t,R,T,n}=releaseData,x0=43,x1=w-16,y0=36,y1=h-40;const min=0,max=Math.max(...t);const px=v=>x0+(v-min)/(max-min)*(x1-x0),py=v=>y1-v/100*(y1-y0);
if(n<t.length){ctx.fillStyle="#f1f3f2";ctx.fillRect(px(t[n-1]),y0,x1-px(t[n-1]),y1-y0);}
for(let j=0;j<=5;j++){let v=j*20;stroke(ctx,x0,py(v),x1,py(v));label(ctx,v+"%",x0-7,py(v),"right");}
const tickCount=Math.min(6,t.length);for(let j=0;j<=tickCount;j++){const v=max*j/tickCount;label(ctx,fmt(v,v%1?1:0),px(v),y1+14,"center");}
[R,T].forEach((arr,k)=>{ctx.strokeStyle=colors[k];ctx.lineWidth=2.4;ctx.beginPath();arr.forEach((v,i)=>{const x=px(t[i]),y=py(v);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);});ctx.stroke();arr.forEach((v,i)=>dot(ctx,px(t[i]),py(v),colors[k],i<n?4.4:3));});
stroke(ctx,x0,y1,x1,y1,muted);label(ctx,"Waktu (menit)",(x0+x1)/2,h-5,"center",ink);
dot(ctx,x0,13,colors[0]);label(ctx,"Referensi",x0+9,13,"left",ink);dot(ctx,x0+109,13,colors[1]);label(ctx,"Uji",x0+118,13,"left",ink);
if(n<t.length){stroke(ctx,px(t[n-1]),y0,px(t[n-1]),y1,muted,1.4);label(ctx,"Batas titik f₂",Math.min(x1-62,px(t[n-1])+3),y0+9,"left",muted,false,10);}
}
$("calcF2").addEventListener("click",calculateF2);
$("resetF2").addEventListener("click",()=>{["times","ref","test"].forEach((x,i)=>$(x).value=defaultF2[i]);calculateF2();});
const questions=[
{q:"Apa fungsi utama RStudio dalam analisis statistik?",a:["Mesin statistik pengganti R","IDE untuk menulis, menjalankan, dan mengelola kode R","Paket yang hanya membuat grafik"],correct:1,why:"R adalah bahasa dan mesin komputasi. RStudio memudahkan pengguna berinteraksi dengan R."},
{q:"Jika tiga formula diproduksi dalam delapan batch independen per formula dan setiap batch diuji beberapa tablet, apa unit analisis yang tepat?",a:["Setiap tablet selalu independen","Setiap waktu pengukuran","Batch, jika batch merupakan unit eksperimen"],correct:2,why:"Batch adalah unit independen dalam rancangan ini; tablet dalam batch merupakan subsampel."},
{q:"Apa arti simpangan baku (SD) waktu hancur antarbatch?",a:["Ukuran sebaran pengamatan","Bukti bahwa rerata berbeda","Peluang hipotesis nol benar"],correct:0,why:"SD mengukur sebaran nilai, bukan signifikansi statistik."},
{q:"Metode awal untuk membandingkan rerata tiga kelompok independen numerik dengan asumsi ANOVA terpenuhi?",a:["Fisher exact test","ANOVA satu arah, diikuti perbandingan lanjut jika relevan","Korelasi Spearman"],correct:1,why:"ANOVA menguji kesamaan rerata beberapa kelompok; post-hoc mengidentifikasi pasangan sesuai tujuan."},
{q:"Jika d₁ = 0 dan d₈ = 0,9, berapa desirability gabungan √(d₁ × d₈)?",a:["0","0,45","0,9"],correct:0,why:"Bila satu respons memperoleh skor nol, hasil kali dan akar kuadratnya juga nol."},
{q:"Apa interpretasi yang tepat jika f₂ simulasi = 76?",a:["Produk pasti bioekuivalen secara klinis","Kedua profil memenuhi kemiripan numerik ilustratif; syarat regulatori tetap harus diperiksa","Profil harus ditolak karena bukan 100"],correct:1,why:"Nilai f₂ memberi ukuran kemiripan profil, tetapi bukan bukti bioekuivalensi atau validasi metode."}
];
function makeQuiz(){const root=$("quizArea");root.innerHTML="";questions.forEach((q,i)=>{let card=document.createElement("fieldset");card.className="quiz-card";let legend=document.createElement("legend");legend.className="quiz-legend";legend.textContent=(i+1)+". "+q.q;card.append(legend);q.a.forEach((v,j)=>{let lab=document.createElement("label");lab.className="choice";let input=document.createElement("input");input.type="radio";input.name="q"+i;input.value=String(j);lab.append(input,document.createTextNode(v));card.append(lab);});let p=document.createElement("p");p.className="feedback";card.append(p);root.append(card);});$("quizScore").textContent="";}
$("submitQuiz").addEventListener("click",()=>{let count=0,answered=0;document.querySelectorAll(".quiz-card").forEach((card,i)=>{let checked=card.querySelector("input:checked");const q=questions[i];card.querySelectorAll(".choice").forEach((l,j)=>{l.classList.remove("correct","incorrect");if(j===q.correct)l.classList.add("correct");if(checked&&Number(checked.value)===j&&j!==q.correct)l.classList.add("incorrect");});if(checked){answered++;if(Number(checked.value)===q.correct)count++;}card.querySelector(".feedback").textContent=(checked?(Number(checked.value)===q.correct?"Benar. ":"Belum tepat. "):"Belum dijawab. ")+q.why;});$("quizScore").textContent=count+" dari "+questions.length+" benar"+(answered<questions.length?" ("+(questions.length-answered)+" belum dijawab).":".");});
$("resetQuiz").addEventListener("click",makeQuiz);
let resizeTimer;window.addEventListener("resize",()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{let page=document.querySelector(".page.active")?.dataset.section;if(page==="stats")drawStats();if(page==="opt")drawHeat(Number($("hpmc").value),Number($("force").value));if(page==="release")drawRelease();},120);});
makeQuiz();updateProgress();go(location.hash.slice(1)||"home",true);

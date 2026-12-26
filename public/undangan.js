const $=i=>document.getElementById(i),still=matchMedia('(prefers-reduced-motion:reduce)'),DATA=JSON.parse($('data').textContent);
let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;
const ring=(n,f,o=0)=>Array.from({length:n},(_,i)=>f(i*360/n+o)).join('');
const kirim=(url,isi)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(isi)}).then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.galat||'Belum terkirim. Coba lagi sebentar.');return d},()=>{throw new Error('Tidak ada koneksi. Periksa internet Anda, lalu kirim lagi.')});

/* bunga: melati, mawar, kantil, daun, kuncup */
const petal=(a,k,c,d)=>`<g transform="rotate(${a}) scale(${k})"><path fill="${c}" stroke="#e6c8bf" stroke-width="1" d="M0 0C-17-12-23-40 0-62 23-40 17-12 0 0Z"/><path fill="${d}" d="M0 0C17-12 23-40 0-62 8-38 6-16 0 0Z"/></g>`;
const lobe=(a,r,o,c,d)=>`<g transform="rotate(${a})"><circle cy="${-o}" r="${r}" fill="${c}"/><path d="M${-r*.92} ${-o-r*.38}A${r} ${r} 0 0 1 ${r*.92} ${-o-r*.38} ${r*1.15} ${r*1.15} 0 0 0 ${-r*.92} ${-o-r*.38}Z" fill="${d}"/></g>`;
const F={
 melati:ring(6,a=>petal(a,1,'#fff8f4','#f3d3cc'))+ring(5,a=>petal(a,.66,'#fffaf7','#f8e2dc'),22)+'<circle r="7" fill="#f1e3a4"/><circle r="3.500" fill="#b98f4e"/>',
 mawar:ring(6,a=>lobe(a,28,33,'#dd9896','#eebdb7'))+ring(5,a=>lobe(a,24,22,'#e3a5a1','#f3cbc4'),20)+ring(4,a=>lobe(a,18,13,'#d98c8d','#edb5af'),50)+ring(3,a=>lobe(a,12,6,'#f3cbc4','#cd7a80'),10)+'<path d="M-7 1a7 7 0 1 1 7 7 4.500 4.500 0 1 1 2-8" fill="none" stroke="#bb636c" stroke-width="2.200" stroke-linecap="round"/>',
 kantil:'<path fill="#ecdcb8" d="M0 58C-20 34-17-14 0-60 17-14 20 34 0 58Z"/><path fill="#fbf4dc" d="M0 58C-20 34-17-14 0-60-6-12-8 30 0 58Z"/><path fill="#d2bb88" d="M0 58C20 38 18 4 10-28 12 8 10 36 0 58Z"/><path fill="#8b9064" d="M-10 48Q0 40 10 48L4 66H-4Z"/>',
 daun:'<path fill="#8b9064" d="M0 0C-26-24-24-70 0-104 24-70 26-24 0 0Z"/><path fill="#747a4e" d="M0 0C26-24 24-70 0-104Z"/><path d="M0 0V-94M0-24l-13-13M0-46l-14-14M0-66l-10-11M0-24l13-13M0-46l14-14M0-66l10-11" stroke="#b4b88f" stroke-width="1.500" fill="none"/>',
 kuncup:'<path fill="#fff8f4" stroke="#e6c8bf" stroke-width="2" d="M0 44C-24 26-20-14 0-30 20-14 24 26 0 44Z"/><path fill="#f3d6ce" d="M0 44C24 26 20-14 0-30 9-6 10 24 0 44Z"/><path fill="#8b9064" d="M-9-22Q0-40 9-22 0-14-9-22Z"/>'};
/* di latar terang, tutup hijau kuncup terlihat seperti bintik, jadi untuk tirai dibuat merah muda */
F.untai=F.kuncup.replace('#8b9064','#eebdb7').replace('#fff8f4','#fdeee9').replace('#f3d6ce','#f3cbc4');
/* warna di berkas ini memakai palet Anggrek, lalu diterjemahkan ke tema undangan (lib/tema.js) */
const w=t=>t.replace(/#[0-9a-f]{6}/g,c=>DATA.warna[c]||c);
for(const k in F)F[k]=w(F[k]);
$('defs').innerHTML=Object.entries(F).map(([k,v])=>`<g id="${k}">${v}</g>`).join('');
const use=(k,x,y,z,a=0)=>`<use href="#${k}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)}) scale(${z.toFixed(2)})"/>`;

/* karangan bunga */
{let o='';const at=(d,r)=>[Math.cos(d*Math.PI/180)*r,Math.sin(d*Math.PI/180)*r];
 for(let i=0;i<54;i++){const d=i*360/54,[x,y]=at(d,150);o+=use('daun',x,y,.34+R()*.2,d+90+(i%2?-52:48)+R()*20)}
 o+='<circle r="146" fill="#fffdf8"/>';
 const big=[135,315],mid=[108,162,288,342];
 for(let i=0;i<30;i++){const d=i*12+R()*5,[x,y]=at(d,152+R()*8);o+=use(['kuncup','kantil','melati'][i%3],x,y,[.3,.32,.3][i%3]+R()*.06,d+(i%3==2?0:-90)+R()*50)}
 for(const c of mid)for(const [q,k,z] of [[-10,'melati',.44],[0,'mawar',.4],[11,'melati',.38]]){const[x,y]=at(c+q,154+R()*8);o+=use(k,x,y,z,R()*90)}
 for(const c of big)for(const[q,k,z,r]of[[-13,'melati',.52,162],[13,'melati',.5,160],[0,'mawar',.6,166]]){const[x,y]=at(c+q,r);o+=use(k,x,y,z,R()*60)}
 document.querySelector('#krans svg').innerHTML=o}

/* ilustrasi pengganti foto */
const tile=(bg,items)=>`<rect x="-200" width="800" height="400" fill="${w(bg)}"/>`+items.map(a=>use(...a)).join('');
const T=[
 tile('#d9d9bd',[['daun',70,330,2,-34],['daun',230,350,2.1,30],['daun',150,250,1.7,4],['kantil',84,150,1.1,-18],['kantil',222,128,1.05,20],['kuncup',150,86,.9,8],['melati',90,268,1.15,10],['melati',214,276,1.25,30],['mawar',152,226,1.2,0],['melati',150,352,.95,14]]),
 tile('#f4ddd5',[['daun',60,300,2,-46],['daun',246,300,2,44],['daun',150,170,1.5,0],['mawar',92,250,1.15,20],['mawar',214,232,1.3,60],['melati',150,160,1.2,8],['melati',160,318,1.35,28],['kuncup',60,150,.85,-24],['kuncup',244,120,.9,18],['kantil',150,66,.8,4]]),
 tile('#cfd0ae',[['melati',60,70,1.2,0],['melati',232,46,.9,20],['melati',160,186,1.8,12],['melati',30,250,1,34],['melati',268,300,1.3,8],['melati',110,352,1.1,26]]),
 tile('#e8e4d3',[['daun',-120,420,3,24],['daun',20,420,3.4,-6],['daun',190,420,3,14],['daun',330,420,3.4,-14],['daun',450,420,3,10],['mawar',-60,190,1.2,0],['mawar',170,150,1.5,40],['mawar',370,200,1.2,20],['melati',60,260,1.1,0],['melati',280,280,1.1,24]]),
 tile('#d9d9bd',Array.from({length:35},(_,i)=>['kuncup',20+(i%5)*65,30+(i/5|0)*62,.78,i%2?9:-9]).concat([['mawar',150,215,1.55,0]])),
 tile('#fffaf4',[['daun',-60,230,2.6,72],['daun',360,190,2.6,-72],['mawar',30,210,1.5,10],['melati',150,200,1.7,0],['mawar',272,200,1.5,50],['kantil',150,60,.9,90],['kantil',150,340,.9,-90]])];
document.querySelectorAll('#mempelai svg').forEach(e=>e.innerHTML=T[e.dataset.t]);
const rel=$('rel');
if(rel){
 if(!DATA.slug)rel.innerHTML=T.slice(2).map((t,i)=>`<figure><button aria-label="Perbesar ilustrasi ${i+1}"><svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${t}</svg></button></figure>`).join('');
 const geser=d=>rel.scrollBy({left:d*rel.clientWidth*.7,behavior:still.matches?'auto':'smooth'});
 $('prev').onclick=()=>geser(-1);$('next').onclick=()=>geser(1);
 rel.onkeydown=e=>{if(/Arrow(Left|Right)/.test(e.key)){e.preventDefault();geser(e.key=='ArrowLeft'?-1:1)}};
 const besar=$('besar');
 rel.onclick=e=>{const b=e.target.closest('button');if(!b)return;besar.firstElementChild.replaceChildren(b.firstElementChild.cloneNode(true));besar.showModal()};
 besar.onclick=e=>{if(e.target==besar)besar.close()};
}
/* tali roncean untuk cerita */
$('cerita')?.style.setProperty('--ronce',`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 132"><g transform="translate(45 33) rotate(24)">${F.kuncup}</g><g transform="translate(45 99) rotate(-24)">${F.kuncup}</g></svg>`)}")`);

/* tirai roncean melati */
const img=k=>new Promise(r=>{const m=new Image;m.onload=()=>r(m);m.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="-70 -70 140 140">${F[k]}</svg>`)});
Promise.all(['untai','melati','mawar','kantil'].map(img)).then(([ku,me,ma,ka])=>{
 const seg=document.createElement('canvas');seg.width=90;seg.height=132;
 {const c=seg.getContext('2d');for(let i=0;i<3;i++){c.save();c.translate(45,24+i*36);c.rotate(i%2?.42:-.42);c.drawImage(ku,-39,-39,78,78);c.restore()}}
 const gantung=(cv,panjang,interaktif)=>{
  const c=cv.getContext('2d');let W,H,S=[],raf=0,tampak=true,t0=0,p=0;
  const ukur=()=>{const d=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0);
   const sp=Math.max(17,W/50),n=Math.ceil(W/sp)+1;s=11;S=Array.from({length:n},(_,i)=>{const x=(i-(n-1)/2)*sp+W/2,u=Math.min(1,Math.abs(x-W/2)/(W/2));return{x,u,L:panjang(u,W)*H*(.95+R()*.1),f:R()*6.3,k:i%3}})};
  const gambar=t=>{
   if(t0)p=still.matches?1:Math.min(1,(t-t0)/2600);
   c.clearRect(0,0,W,H);const z=Math.max(1,Math.min(1.35,W/900)),h=24*z;
   for(const q of S){
    const e=Math.max(0,Math.min(1,p*1.35-(q.u)*.35)),k=1-(1-e)**3,sisi=q.x<W/2?0:W,x0=q.x+(sisi+(q.x-sisi)*(W<700?.17:.24)-q.x)*k,L=q.L+(H*(.62+.22*Math.abs(Math.sin(q.f*3)))-q.L)*k;
    const amp=(still.matches?0:7+Math.sin(p*Math.PI)*46),arah=q.x<W/2?1:-1;const o=-6-q.f/6.3*h;let px=x0,py=o;
    const n=Math.round((L-o)/h);
    for(let i=1;i<=n;i++){const v=i/n,x=x0+Math.sin(t/1500+q.f*.25+q.x/170-v*1.3)*amp*v*v+arah*Math.sin(p*Math.PI)*-30*v,y=i*h+o;
     c.save();c.translate(px,py);c.rotate(Math.atan2(px-x,y-py));c.drawImage(seg,-10*z,-2,20*z,29.300*z);c.restore();px=x;py=y}
    const m=[ma,me,ka][q.k],g=[40,34,38][q.k]*z;c.save();c.translate(px,py+g*.3);if(q.k==2)c.rotate(Math.PI);c.drawImage(m,-g/2,-g/2,g,g);c.restore();
   }
   raf=tampak&&!(still.matches&&(!t0||p==1))?requestAnimationFrame(gambar):0};
  const jalan=()=>{if(!raf)raf=requestAnimationFrame(gambar)};
  const ro=new ResizeObserver(()=>{ukur();jalan()});ro.observe(cv);
  const io=new IntersectionObserver(e=>{tampak=e[0].isIntersecting;if(tampak)jalan()});io.observe(cv);
  if(interaktif)return()=>{t0=performance.now();jalan()}};
 const sibak=gantung($('tirai'),(u,W)=>W<600?.36+.5*u**6:.36+.54*u**2.4,true);
 gantung($('rumbai'),u=>.28+.5*u**2,false);
if(document.body.classList.contains('open'))sibak();
 addEventListener('sibak',sibak);
});
$('bukaBtn').onclick=()=>{document.body.classList.add('open');document.documentElement.classList.remove('kunci');if(DATA.tamu)kirim('/api/buka',{slug:DATA.tamu.slug}).catch(()=>{});dispatchEvent(new Event('sibak'));musik(true)};

/* musik gamelan lembut, dibuat langsung di peramban */
let ac,jeda,nada=4,n=0;const skala=[196,225,259,297,341,392,450,518,594,682];
const pukul=(f,v,l)=>{for(const[m,g]of[[1,1],[2.76,.22],[5.4,.06]]){const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;o.frequency.value=f*m;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v*g,t+.012);a.gain.exponentialRampToValueAtTime(.0001,t+l/m**.5);o.connect(a).connect(ac.destination);o.start();o.stop(t+l)}};
let lagu;
const musik=async on=>{clearInterval(jeda);lagu?.pause();$('bunyi').setAttribute('aria-pressed',on);if(!on)return;
 try{
  if(DATA.musik){lagu??=Object.assign(new Audio(DATA.musik),{loop:true});await lagu.play();return}
  ac??=new AudioContext;ac.resume()
 }catch{$('bunyi').setAttribute('aria-pressed',false);return}
 jeda=setInterval(()=>{if(document.hidden)return;if(n%16==0)pukul(98,.1,6);if(n%4==0||Math.random()<.6){nada=Math.max(0,Math.min(9,nada+Math.floor(Math.random()*5)-2));pukul(skala[nada],.05,2.8)}n++},430)};
$('bunyi').onclick=()=>musik($('bunyi').getAttribute('aria-pressed')!='true');
document.addEventListener('visibilitychange',()=>{if(lagu&&$('bunyi').getAttribute('aria-pressed')=='true')document.hidden?lagu.pause():lagu.play().catch(()=>{})});

/* hitung mundur */
if(DATA.mulai&&$('hitung')){const kotak=document.querySelectorAll('#hitung b');let jam;const detak=()=>{const d=(new Date(DATA.mulai)-Date.now())/1e3;
 if(d<=0){clearInterval(jam);$('hitung').hidden=true;$('judulHitung').textContent='Hari bahagia kami';$('judulHitung').style.marginBottom='48px';return}
 [d/86400,d/3600%24,d/60%60,d%60].forEach((v,i)=>kotak[i].textContent=v|0)};jam=setInterval(detak,1e3);detak()}

/* menu bawah menandai bagian yang sedang dilihat */
{const io=new IntersectionObserver(es=>es.forEach(e=>{const a=document.querySelector(`#menu a[href="#${e.target.id}"]`);e.isIntersecting?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')}),{rootMargin:'-45% 0px -54% 0px'});
document.querySelectorAll('#menu a').forEach(a=>io.observe(document.querySelector(a.getAttribute('href'))))}

/* salin rekening dan alamat */
document.querySelectorAll('[data-salin]').forEach(b=>{const asli=b.textContent;b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.salin);b.textContent='Tersalin'}catch{b.textContent='Tekan lama teksnya untuk menyalin'}setTimeout(()=>b.textContent=asli,2500)}});

/* ucapan */
const waktu=new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'long',year:'numeric'});
const kartu=u=>{const li=document.createElement('li'),b=document.createElement('b'),n=document.createElement('p'),p=document.createElement('p'),k=document.createElement('span'),w=document.createElement('time');
 li.dataset.id=u.id;b.textContent=u.nama;p.className='isi';p.textContent=u.pesan;n.className='note';k.textContent=u.hadir?'Insyaallah hadir':'Belum bisa hadir';w.textContent=waktu.format(new Date(u.dibuat));n.append(k,w);li.append(b,n,p);return li};
const pesanKosong=t=>{$('kosong').textContent=t;$('kosong').hidden=!t};
let akhir='';
const muat=async()=>{$('lagi').disabled=true;try{const r=await fetch(`/api/ucapan?u=${encodeURIComponent(DATA.slug)}&to=${encodeURIComponent(DATA.tamu?.slug||'')}&sebelum=${akhir}`);if(!r.ok)throw 0;const d=await r.json();
  $('daftar').append(...d.ucapan.filter(u=>!document.querySelector(`#daftar [data-id="${u.id}"]`)).map(kartu));akhir=d.ucapan.at(-1)?.id??akhir;$('lagi').hidden=!d.lagi;$('lagi').textContent='Muat ucapan lainnya';
  pesanKosong($('daftar').children.length?'':'Belum ada ucapan. Jadilah yang pertama mendoakan.')
 }catch{pesanKosong('Ucapan belum bisa dimuat.');$('lagi').hidden=false;$('lagi').textContent='Muat ulang'}$('lagi').disabled=false};
$('lagi').onclick=muat;
if(DATA.slug)muat();else{pesanKosong('');$('daftar').append(...[['Keluarga Wibowo',true,'Semoga menjadi keluarga yang sakinah, mawaddah, warahmah.'],['Dian dan Arif',true,'Selamat, Raka dan Laras. Kami pasti datang.'],['Nadia',false,'Maaf belum bisa hadir, doa terbaik dari Surabaya.']].map(([nama,hadir,pesan],i)=>kartu({id:-i,nama,hadir,pesan,dibuat:Date.now()})))}

/* konfirmasi */
const hadir=()=>document.querySelector('[name=hadir]:checked')?.value;
const aturJumlah=()=>$('wadahJumlah').hidden=hadir()!='1';aturJumlah();
document.querySelectorAll('[name=hadir]').forEach(r=>r.onchange=aturJumlah);
$('rsvp').onsubmit=async e=>{e.preventDefault();const h=$('hasil'),t=$('kirim'),asli=t.textContent;h.textContent='';
 if(!DATA.slug){h.dataset.jenis='';h.textContent='Ini undangan contoh, jadi konfirmasi tidak disimpan.';return}
 t.disabled=true;t.textContent='Mengirim';
 try{const d=await kirim('/api/ucapan',{u:DATA.slug,slug:DATA.tamu?.slug,nama:$('nama').value,hadir:hadir()=='1',jumlah:+$('jumlah').value,pesan:$('ucapan').value,situs:$('situs').value});
  h.dataset.jenis='';h.textContent=hadir()=='1'?'Tersimpan. Sampai jumpa di hari bahagia kami.':'Tersimpan. Terima kasih atas doa Anda.';
  dispatchEvent(new CustomEvent('rayakan',{detail:t}));
  if(d.ucapan){document.querySelector(`#daftar [data-id="${d.ucapan.id}"]`)?.remove();if(d.ucapan.pesan){const k=kartu(d.ucapan);k.className='baru';$('daftar').prepend(k)}pesanKosong($('daftar').children.length?'':'Belum ada ucapan. Jadilah yang pertama mendoakan.')}
  if(DATA.tamu)t.textContent='Perbarui konfirmasi';else{t.textContent=asli;$('ucapan').value=''}
 }catch(x){h.dataset.jenis='galat';h.textContent=x.message;t.textContent=asli}
 t.disabled=false};

/* gulir otomatis: berhenti begitu tamu menyentuh layar atau sampai di akhir */
{const b=$('otomatis');let jalan=0,y=0,lalu=0;
const henti=()=>{cancelAnimationFrame(jalan);jalan=0;b.setAttribute('aria-pressed','false')};
const maju=t=>{y+=Math.min(50,t-lalu)*.06;lalu=t;scrollTo({top:y,behavior:'instant'});if(y>=document.documentElement.scrollHeight-innerHeight)return henti();jalan=requestAnimationFrame(maju)};
b.onclick=()=>{if(jalan)return henti();y=scrollY;lalu=performance.now();b.setAttribute('aria-pressed','true');jalan=requestAnimationFrame(maju)};
for(const x of['wheel','pointerdown','keydown'])addEventListener(x,e=>{if(jalan&&(x=='wheel'||!b.contains(e.target)))henti()},{passive:true})}

new IntersectionObserver(e=>document.body.classList.toggle('mengisi',e[0].isIntersecting),{rootMargin:'-55% 0px 0px 0px'}).observe($('rsvp'));

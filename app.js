// ===== Computer World Bhind – demo booking logic (stores data in localStorage) =====
const STORE_KEY = 'cw_bookings';
const SLOT_CAPACITY = 3; // bookings allowed per slot per branch
const SLOTS = ['10:30','11:30','12:30','13:30','14:30','15:30','16:30','17:30','18:30','19:30'];
const BRANCHES = {
  service: { name: 'Service Centre – Gwalior Road', phone: '919513445311' },
  store:   { name: 'Store – Nawada Bhag, Ater Road', phone: '919907070513' }
};
const PRODUCTS = [
  { name:'Epson EcoTank L1250', img:'images/l1250.jpg', tags:['Colour','Print','Wi-Fi'], f:['colour'] },
  { name:'Epson EcoTank L4260', img:'images/l4260.jpg', tags:['Colour','Print·Scan·Copy','Duplex','Wi-Fi'], f:['colour'] },
  { name:'Epson EcoTank L6460', img:'images/l6460.jpg', tags:['Colour','ADF','Duplex','Wi-Fi'], f:['colour'] },
  { name:'Epson EcoTank L8050', img:'images/l8050.jpg', tags:['Photo','6-colour','Wi-Fi'], f:['colour'] },
  { name:'Epson EcoTank L15150', img:'images/l15150.jpg', tags:['A3','Colour','Fax·ADF','Wi-Fi'], f:['colour','a3'] },
  { name:'Epson EcoTank M1100', img:'images/m1100.jpg', tags:['Mono','Print'], f:['mono'] },
  { name:'Epson EcoTank M2140', img:'images/m2140.jpg', tags:['Mono','Print·Scan·Copy','Duplex'], f:['mono'] },
  { name:'Epson EcoTank M15180', img:'images/m15180.jpg', tags:['A3','Mono','ADF','Wi-Fi'], f:['mono','a3'] },
];

const load = () => JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
const save = b => localStorage.setItem(STORE_KEY, JSON.stringify(b));
const pad = n => String(n).padStart(2,'0');
const isoDate = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const fmtDate = s => new Date(s+'T00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
const fmtSlot = s => { const [h,m]=s.split(':').map(Number); return `${((h+11)%12)+1}:${pad(m)} ${h<12?'AM':'PM'}`; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---- Open / closed badge ----
function updateOpenStatus(){
  const el = document.getElementById('openStatus'); if(!el) return;
  const now = new Date(), mins = now.getHours()*60+now.getMinutes();
  const open = now.getDay()!==1 && mins>=630 && mins<1230;
  el.innerHTML = now.getDay()===1 ? '<span class="closed">Closed today (Monday)</span>'
    : open ? '<span class="open">● Open now</span> · till 8:30 PM' : '<span class="closed">● Closed</span> · opens 10:30 AM';
}

// ---- Products ----
function renderProducts(filter='all'){
  const g = document.getElementById('productGrid'); if(!g) return;
  g.innerHTML = PRODUCTS.filter(p=>filter==='all'||p.f.includes(filter)).map(p=>`
    <div class="card prod">
      <img src="${p.img}" alt="${p.name}" loading="lazy">
      <h3>${p.name}</h3>
      <div class="tags">${p.tags.map(t=>`<span>${t}</span>`).join('')}</div>
      <a class="btn btn-sm btn-ghost" target="_blank"
         href="https://wa.me/919907070513?text=${encodeURIComponent('Hi, please share price & offers for '+p.name)}">Ask Price on WhatsApp</a>
    </div>`).join('');
}

// ---- Booking form ----
function setupForm(){
  const form = document.getElementById('bookingForm'); if(!form) return;
  const dateIn = form.date, slotSel = form.slot, branchSel = form.branch;
  const today = new Date(), max = new Date(); max.setDate(max.getDate()+30);
  dateIn.min = isoDate(today); dateIn.max = isoDate(max);
  // default to next open day
  const d = new Date();
  if(d.getHours()*60+d.getMinutes() >= 19*60+30) d.setDate(d.getDate()+1); // last slot gone
  if(d.getDay()===1) d.setDate(d.getDate()+1); // closed Mondays
  dateIn.value = isoDate(d);

  function refreshSlots(){
    const date = dateIn.value, branch = branchSel.value;
    const all = load().filter(b=>b.date===date && b.branch===branch && b.status!=='Cancelled');
    const now = new Date(), isToday = date===isoDate(now);
    const monday = date && new Date(date+'T00:00').getDay()===1;
    slotSel.innerHTML = monday ? '<option value="">Closed on Monday – pick another day</option>' :
      SLOTS.map(s=>{
        const used = all.filter(b=>b.slot===s).length;
        const [h,m]=s.split(':').map(Number);
        const past = isToday && (h*60+m) <= now.getHours()*60+now.getMinutes();
        const full = used>=SLOT_CAPACITY;
        const label = `${fmtSlot(s)}${full?' – Full':past?' – Passed':` (${SLOT_CAPACITY-used} left)`}`;
        return `<option value="${s}" ${full||past?'disabled':''}>${label}</option>`;
      }).join('');
    const first = [...slotSel.options].find(o=>!o.disabled && o.value);
    if(first) first.selected = true; else if(!monday) slotSel.innerHTML += '<option value="" selected>No slots left – pick another day</option>';
  }
  dateIn.addEventListener('change', refreshSlots);
  branchSel.addEventListener('change', refreshSlots);
  refreshSlots();

  form.addEventListener('submit', e=>{
    e.preventDefault();
    const err = document.getElementById('formErr'); err.textContent='';
    const f = Object.fromEntries(new FormData(form));
    if(!f.name.trim()) return err.textContent='Please enter your name.';
    if(!/^[6-9]\d{9}$/.test(f.phone)) return err.textContent='Please enter a valid 10-digit Indian mobile number.';
    if(!f.date) return err.textContent='Please choose a date.';
    if(!f.slot) return err.textContent='Please choose an available time slot.';
    const booking = {
      id: 'CW-' + Math.random().toString(36).slice(2,8).toUpperCase(),
      ...f, pickup: !!f.pickup, status: 'Confirmed', created: new Date().toISOString()
    };
    const all = load(); all.push(booking); save(all);
    showConfirmation(booking);
    form.reset(); dateIn.value = f.date; branchSel.value = f.branch; refreshSlots();
  });
}

function bookingSummary(b){
  return `<div><b>Name:</b> ${esc(b.name)} (${esc(b.phone)})</div>
    <div><b>Branch:</b> ${BRANCHES[b.branch].name}</div>
    <div><b>Service:</b> ${esc(b.service)}${b.model?' – '+esc(b.model):''}</div>
    <div><b>When:</b> ${fmtDate(b.date)}, ${fmtSlot(b.slot)}</div>
    ${b.pickup?'<div><b>Home pickup requested</b></div>':''}`;
}

function showConfirmation(b){
  document.getElementById('bid').textContent = b.id;
  document.getElementById('bsummary').innerHTML = bookingSummary(b);
  const msg = `[Website demo] Hello Computer World, I would like an appointment.\nBooking ID: ${b.id}\nName: ${b.name}\nService: ${b.service}${b.model?' ('+b.model+')':''}\nDate: ${fmtDate(b.date)} ${fmtSlot(b.slot)}\nProblem: ${b.issue||'-'}`;
  document.getElementById('waLink').href = `https://wa.me/${BRANCHES[b.branch].phone}?text=${encodeURIComponent(msg)}`;
  document.getElementById('modal').hidden = false;
}
function closeModal(){ document.getElementById('modal').hidden = true; }

// ---- Track / cancel ----
function setupTrack(){
  const form = document.getElementById('trackForm'); if(!form) return;
  const out = document.getElementById('trackResult');
  function search(){
    const q = document.getElementById('trackInput').value.trim().toUpperCase();
    if(!q){ out.innerHTML=''; return; }
    const res = load().filter(b=>b.id===q || b.phone===q).sort((a,b)=>b.created.localeCompare(a.created));
    out.innerHTML = res.length ? res.map(b=>`
      <div class="card bk">
        <div class="bk-head"><b>${b.id}</b><span class="status s-${b.status.replace(' ','-')}">${b.status}</span></div>
        ${bookingSummary(b)}
        ${b.status==='Confirmed'?`<div style="margin-top:8px"><button class="btn btn-danger" data-cancel="${b.id}">Cancel booking</button></div>`:''}
      </div>`).join('') : '<p class="sub">No booking found. Check the ID or mobile number.</p>';
  }
  form.addEventListener('submit', e=>{ e.preventDefault(); search(); });
  out.addEventListener('click', e=>{
    const id = e.target.dataset.cancel; if(!id) return;
    if(!e.target.dataset.sure){ e.target.dataset.sure='1'; e.target.textContent='Tap again to cancel'; return; }
    const all = load(); const b = all.find(x=>x.id===id); b.status='Cancelled'; save(all); search();
  });
}

document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{
  document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));
  t.classList.add('active'); renderProducts(t.dataset.f);
}));
document.querySelectorAll('.links a').forEach(a=>a.addEventListener('click',()=>document.body.classList.remove('menu-open')));
document.getElementById('modal')?.addEventListener('click', e=>{ if(e.target.id==='modal') closeModal(); });

updateOpenStatus(); setInterval(updateOpenStatus, 60000);
renderProducts(); setupForm(); setupTrack();

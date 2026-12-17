
const $ = s => document.querySelector(s);
let state = {page:"dashboard",user:null,customers:[],items:[],employees:[],stores:[],bills:[],expenses:[],deliveries:[],batches:[],oldStock:[],factoryDispatches:[],stats:{},activity:[],deliveryNotes:[],deliveryTempNote:null,nextInvoiceNo:"",stockSummary:null,myAttendance:null,myAttendanceError:"",attendanceAdminData:null,attendanceAdminError:"",attendanceMonthData:null,attendanceMonthError:""};
let discountLock=false;
state.masterTab="stores"; state.dashboardMetrics=null; state.reportData=null;

const menus = [
  ["dashboard","⌂","Dashboard","both"],
  ["billing","▣","Billing / POS","both"],
  ["dispatch","📤","Factory Dispatch","both"],
  ["dispatch-records","📋","Stocks Sent Out","both"],
  ["supermarkets","🏪","Supermarkets","delivery"],
  ["customers","◉","Customers","owner"],
  ["master","◈","Manage Master","owner"],
  ["stock","▤","Manage Stock","owner"],
  ["payments","₹","Payments","owner"],
  ["expense","↗","Expenses","owner"],
  ["attendance","◷","Manage Attendance","owner"],
  ["reports","▥","Reports","owner"],
];

function formatDuration(v){const n=Math.max(0,Number(v||0));const h=Math.floor(n/3600),m=Math.floor((n%3600)/60);return h?`${h}h ${m}m`:`${m}m`; }
function money(n){return "₹"+Number(n||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});}
function num(n){return Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:2});}
function esc(v){return String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[m]));}
function today(){return new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);}
function displayDate(v){if(!v)return "—";const d=new Date(String(v).length===10?String(v)+"T00:00:00":v);return Number.isNaN(d.getTime())?String(v):`${String(d.getDate()).padStart(2,"0")}-${String(d.getMonth()+1).padStart(2,"0")}-${d.getFullYear()}`;}
function displayDateTime(v){if(!v)return "—";const d=new Date(String(v).replace(" ","T"));return Number.isNaN(d.getTime())?String(v):`${displayDate(d)} ${d.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",hour12:true})}`;}
function productionItemKind(name){const value=String(name||"").toLowerCase().replace(/[^a-z]/g,"");if(value.includes("taftoon"))return "taftoon";if(value.includes("lavash")||value.includes("lavaash"))return "lavash";return "other";}
function productionTotalsForDate(date=""){
  const totals={taftoon:{produced:0,oldStock:0},lavash:{produced:0,oldStock:0}};
  (state.batches||[]).forEach(b=>{if(date&&String(b.produced_on||"").slice(0,10)!==date)return;const kind=productionItemKind(b.item_name);if(totals[kind])totals[kind].produced+=Number(b.quantity||0);});
  (state.oldStock||[]).forEach(x=>{if(date&&String(x.stock_date||"").slice(0,10)!==date)return;const kind=productionItemKind(x.item_name);if(totals[kind])totals[kind].oldStock+=Number(x.quantity||0);});
  return totals;
}
function toast(t){const x=$("#toast");x.textContent=t;x.classList.add("show");setTimeout(()=>x.classList.remove("show"),2200);}
let __changeAlertTimer=null;
function loadSessionAlerts(){try{const raw=sessionStorage.getItem("izm-homa-change-alerts");return raw?JSON.parse(raw):[];}catch{return [];}}
function saveSessionAlerts(list){try{sessionStorage.setItem("izm-homa-change-alerts",JSON.stringify(list.slice(0,5)));}catch{}}
function showChangeAlert(title,detail){
  const by=state.user?.display_name||state.user?.username||"User";
  const time=new Date().toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:true});
  const entry={title:String(title||"CHANGE RECORDED").toUpperCase(),detail:String(detail||"Action completed successfully."),by,time,ts:Date.now()};
  const list=[entry,...loadSessionAlerts()].slice(0,5);
  saveSessionAlerts(list);
  state.lastChangeAlert=entry;
  const box=$("#bigChangeAlert");
  if(box){
    box.innerHTML=`<div class="big-red-alert-inner"><span class="big-red-alert-icon" aria-hidden="true">🚨</span><div class="big-red-alert-body"><strong>${esc(entry.title)}</strong><p>${esc(entry.detail)}</p><small>Done by <b>${esc(entry.by)}</b> at ${esc(entry.time)}</small></div><button type="button" class="big-red-alert-close" id="closeBigRedAlert" aria-label="Dismiss alert">✕</button></div>`;
    box.classList.remove("hidden");
    box.classList.add("show");
    $("#closeBigRedAlert")?.addEventListener("click",()=>{box.classList.remove("show");box.classList.add("hidden");clearTimeout(__changeAlertTimer);});
    clearTimeout(__changeAlertTimer);
    __changeAlertTimer=setTimeout(()=>{box.classList.remove("show");box.classList.add("hidden");},7000);
  }
  const dashHost=$("#dashboardChangeAlertHost");
  if(dashHost){dashHost.innerHTML=renderDashboardChangeAlert();$("#dismissDashboardAlert")?.addEventListener("click",clearDashboardAlerts);}
}
function clearDashboardAlerts(){
  saveSessionAlerts([]);
  state.lastChangeAlert=null;
  const box=$("#bigChangeAlert");
  if(box){box.classList.remove("show");box.classList.add("hidden");}
  const dashHost=$("#dashboardChangeAlertHost");
  if(dashHost) dashHost.innerHTML="";
}
function renderDashboardChangeAlert(){
  const alerts=loadSessionAlerts();
  if(!alerts.length) return "";
  const latest=alerts[0];
  const others=alerts.slice(1,4);
  return `<div class="dashboard-red-alert-box" role="alert"><div class="dashboard-red-alert-head"><div class="dashboard-red-alert-title"><span aria-hidden="true">🚨</span><div><strong>TOOL CHANGE ALERT — ${esc(latest.title)}</strong><p>${esc(latest.detail)}</p><small>Updated by <b>${esc(latest.by)}</b> at ${esc(latest.time)}</small></div></div><button type="button" class="dashboard-red-alert-dismiss" id="dismissDashboardAlert">✕ Dismiss</button></div>${others.length?`<div class="dashboard-red-alert-recent">${others.map(a=>`<span>• <b>${esc(a.title)}:</b> ${esc(a.detail)} <small>(${esc(a.time)})</small></span>`).join("")}</div>`:""}</div>`;
}
async function api(path,opts={}){
  const r=await fetch(path,{credentials:"same-origin",headers:{"content-type":"application/json",...(opts.headers||{})},...opts});
  const t=await r.text();let j={};try{j=JSON.parse(t)}catch{}
  if(!r.ok)throw new Error(j.error||`Request failed (${r.status})`);
  return j;
}
async function loadData(){
  const j=await api("/api/bootstrap");
  state.dashboardMetrics=null;state.reportData=null;
  state.user=j.user;state.customers=j.customers||[];state.items=j.items||[];state.employees=j.employees||[];
  state.stores=j.stores||[];state.bills=j.bills||[];state.expenses=j.expenses||[];state.deliveries=j.deliveries||[];state.batches=j.batches||[];state.oldStock=j.oldStock||[];state.factoryDispatches=j.factoryDispatches||[];state.stats=j.stats||{};state.deliveryNotes=j.deliveryNotes||[];state.deliveryTempNote=j.deliveryTempNote||null;state.nextInvoiceNo=j.nextInvoiceNo||"";
}

function outlineEditorFields(root){
  if(!root)return;
  root.querySelectorAll(".compact-editor .field > label, .form.editor .field > label").forEach(label=>{
    if(label.classList.contains("outlined-field-label"))return;
    const control=[...label.children].find(el=>/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName));
    if(!control)return;
    const text=[...label.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join(" ").trim();
    [...label.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).forEach(n=>n.remove());
    if(text){const cap=document.createElement("span");cap.className="outlined-label-text";cap.textContent=text;label.insertBefore(cap,control);}
    label.classList.add("outlined-field-label");
  });
}

function table(head,rows,extra=""){return `<div class="table-filter"><input class="table-filter-input" aria-label="Filter table" placeholder="Filter these records…" type="search"><span>${rows.length} records</span></div><div class="table-wrap"><table ${extra}><thead><tr>${head.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.length?rows.join(""):`<tr><td colspan="${head.length}" class="empty">No records found.</td></tr>`}</tbody></table></div>`;}
function card(t,v,l,k=""){return `<div class="stat"><small>${t}</small><strong>${v}</strong><span class="${k}">${l}</span></div>`;}
function go(p){state.page=p;render();window.scrollTo({top:0,behavior:"smooth"});}
window.go=go;

function nav(){
  const effectiveRole=state.user?.role==="manager"?"owner":state.user?.role;const allowed=m=>m[3]==="both"||m[3]===effectiveRole;
  let list=menus.filter(allowed);
  if(state.user?.role==="delivery") list=[["dashboard","⌂","Dashboard","delivery"],["billing","▣","Billing","delivery"],["supermarkets","🏪","Supermarkets","delivery"],["customers","◉","Customers","delivery"],["delivery-notes","📝","Permanent Delivery Notes","delivery"],["attendance-check","◷","Check In / Check Out","delivery"],["attendance-leave","＋","Request Leave","delivery"],["attendance-history","▤","My History","delivery"]];
  if(state.user?.role==="dispatch") list=[["dispatch","📤","Dispatch Entry","dispatch"],["dispatch-records","📋","Stocks Sent Out","dispatch"]];
  $("#nav").innerHTML=list.map(m=>`<button class="${state.page===m[0]?"active":""}" data-p="${m[0]}">${m[1]} <span>${m[2]}</span></button>`).join("");
  document.querySelectorAll("#nav button").forEach(b=>b.onclick=()=>{go(b.dataset.p);closeMobileNav();});
}
function closeMobileNav(){document.body.classList.remove("nav-open");const b=$("#menuToggle");if(b)b.setAttribute("aria-expanded","false");}
function toggleMobileNav(){document.body.classList.toggle("nav-open");const b=$("#menuToggle");if(b)b.setAttribute("aria-expanded",String(document.body.classList.contains("nav-open")));}

function render(){
  const curMenu = menus.find(x=>x[0]===state.page);
  $("#title").textContent = curMenu ? curMenu[2] : (state.page==="supermarkets"?"Supermarkets":state.page==="delivery-notes"?"Permanent Delivery Notes":state.page==="dispatch"?"Factory Dispatch":state.page==="dispatch-records"?"Stocks Sent Out":state.page==="attendance-check"?"Check In / Check Out":state.page==="attendance-leave"?"Request Leave":state.page==="attendance-history"?"My History":"Dashboard");
  nav();
  let c="";
  if(state.page==="dashboard"){
    if(state.user?.role==="dispatch") c=dispatchPage();
    else if(state.user?.role==="delivery") c=deliveryStaffPage();
    else c=dashboardPage();
  }
  if(state.page==="billing")c=billingPage();
  if(state.page==="supermarkets")c=deliverySupermarketsPage();
  if(state.page==="delivery-notes")c=deliveryNotesPage();
  if(state.page==="dispatch")c=dispatchPage();
  if(state.page==="dispatch-records")c=dispatchRecordsPage();
  if(state.page==="customers")c=customersPage();
  if(state.page==="master")c=masterPage();
  if(state.page==="stock")c=stockPage();
  if(state.page==="payments")c=paymentsPage();
  if(state.page==="reports")c=reportsPage();
  if(state.page==="expense"||state.page==="expenses")c=expensePage();
  if(state.page==="attendance")c=attendanceAdminPage();
  if(state.page==="attendance-check")c=attendanceCheckPage();
  if(state.page==="attendance-leave")c=attendanceLeavePage();
  if(state.page==="attendance-history")c=attendanceHistoryPage();
  $("#content").innerHTML=c;bindPage();
}

function dashboardPage(){
  if(state.user.role==="delivery") return deliveryStaffPage();
  const s=state.stats, m=state.dashboardMetrics||{date:today(),month:today().slice(0,7),dailySales:0,monthSales:0,monthExpenses:0,averageStatus:"average"};
  const dateLabel=new Date(m.date+"T00:00:00").toLocaleDateString("en-GB",{day:"2-digit",month:"long",year:"numeric"});
  const monthLabel=new Date(m.month+"-01T00:00:00").toLocaleDateString("en-GB",{month:"long",year:"numeric"}); const expensesMonthLabel=new Date((m.expensesMonth||m.month)+"-01T00:00:00").toLocaleDateString("en-GB",{month:"long",year:"numeric"});
  const avgLabel=m.averageStatus==="above"?"Above average":m.averageStatus==="below"?"Below average":"Around average";
  return `<div id="dashboardChangeAlertHost">${renderDashboardChangeAlert()}</div><div class="hero hero-compact"><div class="hero-copy"><small>OWNER CONTROL CENTRE</small><h2>Billing first. Operations connected.</h2><p>Supermarket billing, direct customers, stock, payments and delivery — all in one workspace.</p></div><button class="hero-create" onclick="go('billing')"><span>＋</span><b>Create New Bill</b></button></div>
  <div class="stats dashboard-metric-grid"><div class="stat metric-date-card"><div class="metric-top"><small>${esc(dateLabel)} Sales${m.date===today()?" (Today)":""}</small><label title="Choose sales date"><span>▦</span><input id="salesDateFilter" type="date" value="${esc(m.date)}" aria-label="Choose sales date"></label></div><strong>${money(m.dailySales)}</strong><span>Paid sales on selected date</span></div><div class="stat metric-date-card"><div class="metric-top"><small>${esc(monthLabel)} Sales</small><label title="Choose sales month"><span>▦</span><input id="salesMonthFilter" type="month" value="${esc(m.month)}" aria-label="Choose sales month"></label></div><strong>${money(m.monthSales)}</strong><span>Paid sales for selected month</span></div><div class="stat metric-date-card"><div class="metric-top"><small>${esc(expensesMonthLabel)} Expenses</small><label title="Choose expenses month"><span>▦</span><input id="expensesMonthFilter" type="month" value="${esc(m.expensesMonth||m.month)}" aria-label="Choose expenses month"></label></div><strong>${money(m.monthExpenses)}</strong><span>Expenses for selected month</span></div><div class="stat"><small>SALES VS DAILY AVERAGE</small><strong class="average-status ${m.averageStatus}">${avgLabel}</strong><span>Selected day: ${money(m.dailySales)} · daily average: ${money(m.averageDailySales||0)}</span></div></div>
  <section class="shared-delivery-notes"><h3>Delivery Team Permanent Notes</h3><p class="muted">Notes saved by delivery staff, shared with the owner.</p>${renderDeliveryNotes()}</section><div class="stats secondary-stats">${card("LOW STOCK",s.lowStock||0,s.lowStock?"Reorder required":"Stock healthy",s.lowStock?"warn":"green")}${card("CUSTOMERS",s.customers||state.customers.length,"Direct customer accounts","green")}${card("STORES",s.stores||state.stores.length,"Supermarket locations","green")}${card("DELIVERY PERSONS",s.deliveryBoys||state.employees.filter(e=>e.active!==0).length,"Active delivery staff","green")}</div>
  <div class="section-head"><div><h2>Recent Bills</h2></div></div>${table(["Invoice","Type","Customer","Store","Date","Total","Status"],state.bills.slice(0,8).map(b=>`<tr><td><b>${esc(b.invoice_no)}</b></td><td>${b.store_name?"Supermarket":"Direct Customer"}</td><td>${esc(b.customer_name||"—")}</td><td>${b.store_name?`<span class="supermarket-name-box">${esc(b.store_name)}</span>`:esc("Direct Customer")}</td><td>${esc(displayDate(b.invoice_date))}</td><td>${money(b.grand_total)}</td><td><span class="badge ${b.status==="Cancelled"?"warn":"ok"}">${esc(b.status)}</span></td></tr>`))}<div id="activityPanel"></div>`;
}

function activeStores(){return state.stores.filter(s=>s.active!==0);}
function cities(){return [...new Set(activeStores().map(s=>s.city))].sort();}
function areas(city){return [...new Set(activeStores().filter(s=>s.city===city).map(s=>s.area))].sort();}
function stores(city,area){return activeStores().filter(s=>s.city===city&&s.area===area).sort((a,b)=>a.name.localeCompare(b.name));}
function storeById(id){return activeStores().find(s=>Number(s.id)===Number(id));}
function deliveryAreaCodes(){return String(state.user?.assigned_areas||"").split(",").map(code=>code.trim().toUpperCase()).filter(Boolean);}
function deliveryStoreMatchesArea(store,code){
  if(code==="LUL")return /bengaluru|bangalore/i.test(String(store.city||""))&&/lulu/i.test(String(store.name||""));
  return String(store.batch_no||"").toUpperCase().startsWith(code);
}
function deliveryBillingStores(areaCode){
  const allowed=activeStores();
  if(areaCode==="__others__")return allowed.filter(store=>!deliveryAreaCodes().some(code=>deliveryStoreMatchesArea(store,code)));
  return allowed.filter(store=>deliveryStoreMatchesArea(store,areaCode));
}
function deliveryAreaLabel(code){
  const labels={LUL:"LuLu",YEL:"Yelahanka",SAR:"Sarjapur",WFD:"Whitefield"};
  return labels[code]||code;
}
function itemMargin(item,entity){if(!item||!entity)return 0;const map=entity.item_margins||{};const value=map[item.id];return value===undefined?Number(entity.margin_pct||0):Number(value||0);}
function rateFor(item,entity){if(!item||!entity)return 0;return Math.round(Number(item.mrp||0)*(1-itemMargin(item,entity)/100)*100)/100;}
function cityOptions(selected=""){return `<option value="">Select city</option>${cities().map(x=>`<option ${x===selected?"selected":""}>${esc(x)}</option>`).join("")}`;}

function billingPage(){
  return `<div class="pagehead billing-pagehead"><div><h2>Billing / POS</h2><p class="muted">Select a code or batch/customer; stored pricing and GST rates are applied automatically. Choose Paid or Not Paid before saving.</p></div><div class="toolbar billing-toolbar"><button class="secondary" id="refreshBills">↻ Refresh</button><button class="primary small-btn" id="newBillBtn">＋ New Bill</button><label class="bill-date-toolbar-pill" for="billDate" title="Bill Date (Enter First)"><span class="bill-date-pill-cap">📅 Bill Date *</span><input id="billDate" form="billForm" type="date" value="${today()}" required></label></div></div>
  <div class="billing-layout"><div class="bill-editor">${billEditor()}</div><div class="bill-history"><div class="history-head"><div><h3>Recent Bills</h3><span class="muted">Search, print or cancel invoices.</span></div><input id="billSearch" placeholder="Invoice / customer / store"></div><div class="date-range-filter"><label class="mobile-date-field"><div class="date-label-row"><span>From</span><span class="mobile-format-badge">dd/mm/yyyy</span></div><div class="date-input-wrap"><input id="billHistoryFrom" type="date" placeholder="dd/mm/yyyy"><span class="date-watermark" id="fromWatermark">dd/mm/yyyy</span></div></label><label class="mobile-date-field"><div class="date-label-row"><span>To</span><span class="mobile-format-badge">dd/mm/yyyy</span></div><div class="date-input-wrap"><input id="billHistoryTo" type="date" value="${today()}" placeholder="dd/mm/yyyy"><span class="date-watermark" id="toWatermark">dd/mm/yyyy</span></div></label></div><div id="billHistoryTable"></div></div></div><section class="edited-bills-panel"><div class="section-head"><div><h3>Edited Bills & Payment Updates</h3><p class="muted">Bills with saved edits, showing the latest payment status, date and mode.</p></div></div><div id="editedBillsTable"></div></section>`;
}
function billEditor(){
  const customers=state.customers.map(c=>`<option value="${c.id}">${esc(c.batch_no||"No batch")} — ${esc(c.name)}${c.phone?` — ${esc(c.phone)}`:""}</option>`).join("");
  const isDelivery=state.user.role==="delivery";
  const deliveryAreas=deliveryAreaCodes();
  const deliveryAreaField=isDelivery?`<div class="field"><label>Area *<select id="billArea" required><option value="">Select billing area</option>${deliveryAreas.map(code=>`<option value="${esc(code)}">${esc(deliveryAreaLabel(code))}</option>`).join("")}<option value="__others__">Others</option></select></label></div>`:`<div class="field"><label>Area<select id="billArea" disabled><option>Select city first</option></select></label></div>`;
  const deliveryCityField=isDelivery?"":`<div class="field"><label>City<select id="billCity">${cityOptions()}</select></label></div>`;
  const deliveryBatchOptions=isDelivery?`<option value="">Select area first</option>`:`<option value="">Select batch</option>${activeStores().map(x=>`<option value="${esc(x.batch_no||"")}">${esc(x.batch_no||"—")} — ${esc(x.name)}</option>`).join("")}`;
  const deliveryBatchDisabled=isDelivery?"disabled":"";
  const employees=state.employees.filter(e=>e.active!==0).map(e=>`<option value="${e.id}" ${state.user.role==="delivery"&&Number(e.id)===Number(state.user.employee_id)?"selected":""}>${esc(e.name)} (${esc(e.assigned_areas||"No areas")})</option>`).join("");
  const billers=[`<option value="Owner" selected>Owner</option>`,...state.employees.filter(e=>e.active!==0).map(e=>`<option value="${esc(e.name)}">${esc(e.name)}</option>`)].join("");
  const defaultVehicle=state.user.role==="delivery"?(state.user.vehicle_no||state.employees.find(e=>Number(e.id)===Number(state.user.employee_id))?.vehicle_no||""):"";
  const defaultBillNo=state.nextInvoiceNo||"";
  return `<form id="billForm">
    <div class="sale-type-switch"><label class="sale-type-card active" id="supermarketCard"><input type="radio" name="saleType" id="saleSupermarket" value="supermarket" checked><span>🏪</span><div><b>Supermarket</b><small>Store batch and supermarket pricing</small></div></label><label class="sale-type-card" id="directCard"><input type="radio" name="saleType" id="saleDirect" value="direct"><span>👤</span><div><b>Direct Customer</b><small>Customer account and customer pricing</small></div></label></div>
    <section class="billing-mode-panel" id="supermarketPanel"><h3>Supermarket Bill Details</h3><div class="bill-top-grid"><div class="field code-batch-field"><label>ID No. (optional)<input id="billCode" list="storeCodeOptions" placeholder="e.g. S0001"><datalist id="storeCodeOptions">${activeStores().map(x=>`<option value="${esc(x.code_no || ('S' + String(x.id).padStart(4,"0")))}">${esc(x.name)}</option>`).join("")}</datalist></label></div><div class="field batch-field"><label>Batch No. *<select id="billBatch" ${deliveryBatchDisabled}>${deliveryBatchOptions}</select></label></div>${deliveryAreaField}${deliveryCityField}<div class="field store-field-wrap"><label>Store Name<select id="billStore" class="store-name-select" disabled><option>Select area first</option></select></label></div><div class="field"><label>Supermarket PO / Reference<input id="billRef" placeholder="Optional"></label></div></div></section>
    <section class="billing-mode-panel hidden" id="directPanel"><h3>Direct Customer Bill Details</h3><div class="bill-top-grid"><div class="field"><label>ID No. (optional)<input id="customerCode" list="customerCodeOptions" placeholder="e.g. C0001"><datalist id="customerCodeOptions">${state.customers.map(x=>`<option value="C${String(x.id).padStart(4,"0")}">${esc(x.name)}</option>`).join("")}</datalist></label></div><div class="field"><label>Direct Customer *<select id="billCustomer"><option value="">Select customer</option>${customers}</select></label></div><div class="field"><label>Customer Batch No.<input id="billCustomerBatch" readonly placeholder="Auto-filled"></label></div></div></section>
    <section class="billing-mode-panel shared-bill-panel"><h3>Invoice & Delivery Details</h3><div class="bill-top-grid"><div class="field"><label>Invoice Number *<input id="billInvoiceNo" value="${esc(defaultBillNo)}" data-default-no="${esc(defaultBillNo)}" placeholder="e.g. IH-000001" required></label></div><div class="field"><label>Bill No<input id="billManualNo" placeholder="Enter bill number (optional)"></label></div><div class="field"><label>Order Type<select id="orderType"><option>Delivery</option><option>Walk-in</option><option>Takeaway</option><option>Online</option></select></label></div><div class="field"><label>Delivery By<select id="deliveryBoy"><option value="">Not assigned</option>${employees}</select></label></div><div class="field"><label>Kilometer Reading<input id="billKmReading" type="number" min="0" step="0.1" placeholder=""></label></div><div class="field"><label>Vehicle No.<input id="billVehicleNo" value="${esc(defaultVehicle)}" data-auto-filled="${defaultVehicle?"1":"0"}" placeholder="Vehicle number"></label></div><div class="field"><label>Landmark<input id="billLandmark" placeholder="Near landmark"></label></div><div class="field"><label>Bill By<select id="billBy">${billers}</select></label></div><div class="field"><label>Bill To GSTIN<input id="billGst" placeholder="Auto-filled where available"></label></div><div class="field full"><label>Invoice Note<input id="billNote" placeholder="Optional"></label></div></div></section>
    <section class="shared-delivery-notes"><h3>Delivery Permanent Notes</h3><p class="muted">Shared permanent notes — visible to the assigned delivery person and owner.</p><div id="billingDeliveryNotes">${renderDeliveryNotes()}</div></section><div class="bill-items-head"><div><h3>Bill Items</h3><span class="muted">Qty = physical units. R-Qty = replacement. G-Qty = gift. Net Qty = Qty − R-Qty − G-Qty. Rates and GST are applied by selected item.</span></div><button type="button" class="primary add-item-btn" id="addRow">＋ Add Item</button></div>
    <div class="bill-table-wrap"><table class="bill-table"><thead><tr><th>#</th><th>Item</th><th>Unit</th><th>MRP</th><th>Rate</th><th>Qty</th><th>R-Qty</th><th>G-Qty</th><th>Net Qty</th><th>Before GST</th><th>GST% (in Rupees)</th><th>Total</th><th></th></tr></thead><tbody id="billRows"></tbody></table></div>
    <div class="bill-bottom"><div class="notes-box"><label>Invoice Notes<textarea id="invoiceNotes" rows="4" placeholder="Delivery instructions / notes"></textarea></label></div><div class="totals-box"><div><span>Gross Amount</span><b id="grossTotal">₹0.00</b></div><div><span>Discount %</span><input id="discountPct" type="number" min="0" max="100" step="0.01" value="0"></div><div><span>Discount Amount</span><input id="discountAmtInput" type="number" min="0" step="0.01" value="0"></div><div><span>GST (item-wise)</span><b id="gstTotal">₹0.00</b></div><div class="grand"><span>Grand Total</span><strong id="grandTotal">₹0.00</strong></div></div></div>
    <div class="payment-strip"><div><label>Payment Mode<select id="paymentMode"><option value="">Select payment mode</option><option>Cash</option><option>UPI</option><option>Card</option><option>Bank Transfer</option><option>QR Code</option><option>UPI ID</option></select></label></div><div><label>Payment Reference<input id="paymentRef" placeholder="UPI / transaction no."></label></div><div class="paid-badge"><label for="paymentStatus">Payment status</label><select id="paymentStatus"><option value="Paid">Paid</option><option value="Not Paid">Not Paid</option></select><span>Choose the current payment status.</span></div><div><label for="paymentDate">Payment Date<input id="paymentDate" type="date" value="${today()}"></label></div><div class="change-box"><small>Bill total</small><b id="amountToCollect">₹0.00</b></div></div><div id="billingQrPanel" class="billing-qr-panel hidden"><img src="/izm-homa-qr.jpeg" alt="IZM HOMA UPI payment QR code"><div><b>Scan to pay IZM HOMA</b><span>UPI ID: <strong>fazlehasn-2@okhdfcbank</strong></span></div></div><div class="form-actions"><button type="button" class="secondary" id="clearBill">Clear</button><button type="button" class="view-bill-btn" id="previewBillBtn">👁 View Bill</button><button type="submit" class="primary save-btn">Save Bill & Print</button></div><div id="billMessage" class="error"></div>
  </form>`;
}
function addBillRow(){
  const body=$("#billRows"),tr=document.createElement("tr");
  const i=body.children.length+1;
  const uniqueNames=[...new Set(state.items.filter(x=>x.active!==0).map(x=>x.name))].sort((a,b)=>a.localeCompare(b));
  tr.innerHTML=`<td>${i}</td><td><div class="row-item-controls"><select class="row-item" aria-label="Item"><option value="">Select item</option>${uniqueNames.map(name=>`<option value="${esc(name)}">${esc(name)}</option>`).join("")}</select><select class="row-variant hidden" aria-label="Packet or piece"></select></div></td><td><span class="row-unit">—</span></td><td><span class="row-mrp">₹0</span></td><td><input class="row-rate" readonly value="0"></td><td><input class="row-qty" type="number" min="0" step="0.01" value="1"></td><td><input class="row-r" type="number" min="0" step="0.01" value="0"></td><td><input class="row-g" type="number" min="0" step="0.01" value="0"></td><td><b class="row-net">1</b></td><td><span class="row-base">₹0.00</span></td><td><span class="row-gst">—</span></td><td><b class="row-amt">₹0.00</b></td><td><button type="button" class="icon-btn delete-row">×</button></td>`;
  body.appendChild(tr);wireRow(tr);updateRow(tr);calculateBill();
}
function selectedRowItem(tr){
  const name=tr.querySelector(".row-item")?.value; if(!name)return null;
  const variants=state.items.filter(x=>x.active!==0&&x.name===name);
  const chosen=tr.querySelector(".row-variant")?.value;
  return variants.find(x=>String(x.id)===String(chosen))||variants[0]||null;
}
function populateRowVariants(tr){
  const name=tr.querySelector(".row-item").value, variants=state.items.filter(x=>x.active!==0&&x.name===name), sel=tr.querySelector(".row-variant");
  if(variants.length>1){sel.classList.remove("hidden");sel.innerHTML=variants.map(x=>`<option value="${x.id}">${esc(x.unit||"Unit")}</option>`).join("");}
  else {sel.classList.add("hidden");sel.innerHTML=variants.length?`<option value="${variants[0].id}">${esc(variants[0].unit||"Unit")}</option>`:"";}
}
function wireRow(tr){
  tr.querySelector(".row-item").onchange=()=>{populateRowVariants(tr);updateRow(tr);calculateBill();};
  tr.querySelector(".row-variant").onchange=()=>{updateRow(tr);calculateBill();};
  tr.querySelectorAll("input").forEach(x=>x.addEventListener("input",()=>{updateRow(tr);calculateBill();}));
  tr.querySelector(".delete-row").onclick=()=>{tr.remove();renumberRows();calculateBill();};
}
function currentSaleType(){return document.querySelector('input[name="saleType"]:checked')?.value||"supermarket";}
function updateRow(tr){
  const item=selectedRowItem(tr);
  const store=currentSaleType()==="supermarket"?storeById($("#billStore")?.value):null;
  const customer=currentSaleType()==="direct"?state.customers.find(x=>Number(x.id)===Number($("#billCustomer")?.value)):null;
  const margin=itemMargin(item,store||customer);
  tr.querySelector(".row-unit").textContent=item?.unit||"—";
  tr.querySelector(".row-mrp").textContent=money(item?.mrp||0);
  tr.querySelector(".row-rate").value=item?rateFor(item,store||customer||{item_margins:{}}).toFixed(2):"0.00";
  const q=Number(tr.querySelector(".row-qty").value||0),r=Number(tr.querySelector(".row-r").value||0),g=Number(tr.querySelector(".row-g").value||0);
  const net=Math.max(0,q-r-g),rate=Number(tr.querySelector(".row-rate").value||0);
  tr.querySelector(".row-net").textContent=num(net);const base=net*rate;const tax=base*Number(item?.gst_rate||0)/100;tr.querySelector(".row-base").textContent=money(base);tr.querySelector(".row-amt").textContent=money(base+tax);
  const gt=Number(item?.gst_rate||0);tr.querySelector(".row-gst").textContent=item?`${gt.toLocaleString("en-IN")}% (${money(tax)})`:"—";
  if(r+g>q)tr.classList.add("invalid");else tr.classList.remove("invalid");
}
function refreshBillRows(){document.querySelectorAll("#billRows tr").forEach(updateRow);calculateBill();}
function renumberRows(){document.querySelectorAll("#billRows tr").forEach((r,i)=>r.children[0].textContent=i+1);}
function getBillRows(){
  return [...document.querySelectorAll("#billRows tr")].map(tr=>({item_id:Number(selectedRowItem(tr)?.id||0),qty:Number(tr.querySelector(".row-qty").value||0),r_qty:Number(tr.querySelector(".row-r").value||0),g_qty:Number(tr.querySelector(".row-g").value||0)})).filter(x=>x.item_id);
}
function calculateBill(){
  let gross=0;const lines=[];
  document.querySelectorAll("#billRows tr").forEach(tr=>{
    const q=Number(tr.querySelector(".row-qty").value||0),r=Number(tr.querySelector(".row-r").value||0),g=Number(tr.querySelector(".row-g").value||0),rate=Number(tr.querySelector(".row-rate").value||0);
    const item=selectedRowItem(tr);
    const net=Math.max(0,q-r-g),amount=Math.round(net*rate*100)/100,gst=Number(item?.gst_rate||0),tax=Math.round(amount*gst)/100;
    gross+=amount;lines.push({tr,amount,gst,tax});tr.querySelector(".row-net").textContent=num(net);tr.querySelector(".row-base").textContent=money(amount);tr.querySelector(".row-amt").textContent=money(amount+tax);tr.querySelector(".row-gst").textContent=item?`${gst}% (${money(tax)})`:"—";
  });
  const dp=Math.min(100,Math.max(0,Number($("#discountPct")?.value||0)));
  const enteredAmt=Math.max(0,Number($("#discountAmtInput")?.value||0));
  const d=discountLock?enteredAmt:Math.min(gross,gross*dp/100);
  let gstTotal=0,grand=0;
  lines.forEach(x=>{const share=gross?d*(x.amount/gross):0;const discounted=Math.max(0,x.amount-share);const tax=Math.round(discounted*x.gst)/100;gstTotal+=tax;grand+=discounted+tax;x.tr.querySelector(".row-gst").textContent=`${x.gst}% (${money(tax)})`;x.tr.querySelector(".row-amt").textContent=money(discounted+tax);});
  $("#grossTotal").textContent=money(gross);$("#gstTotal").textContent=money(gstTotal);$("#grandTotal").textContent=money(grand);$("#amountToCollect").textContent=money(grand);
  return {gross,discount:d,gstTotal,grand};
}
function syncDiscount(source){
  if(discountLock)return;discountLock=true;const gross=calculateBill().gross;
  if(source==="pct"){const p=Math.min(100,Math.max(0,Number($("#discountPct").value||0)));$("#discountAmtInput").value=(gross*p/100).toFixed(2);}
  else {const a=Math.min(gross,Math.max(0,Number($("#discountAmtInput").value||0)));$("#discountPct").value=gross?(a/gross*100).toFixed(2):"0";}
  discountLock=false;calculateBill();
}
function customerChanged(){
  const c=state.customers.find(x=>Number(x.id)===Number($("#billCustomer").value));
  if($("#customerCode"))$("#customerCode").value=c?`C${String(c.id).padStart(4,"0")}`:"";if(c){$("#billGst").value=c.gst_no||"";if($("#billCustomerBatch"))$("#billCustomerBatch").value=c.batch_no||"";}else{if($("#billCustomerBatch"))$("#billCustomerBatch").value="";$("#billGst").value="";}refreshBillRows();
}
function toggleSaleType(){
  const direct=currentSaleType()==="direct";
  $("#supermarketPanel")?.classList.toggle("hidden",direct);$("#directPanel")?.classList.toggle("hidden",!direct);
  document.querySelectorAll(".sale-type-card").forEach(x=>x.classList.remove("active"));$(direct?"#directCard":"#supermarketCard").classList.add("active");
  if(direct){if($("#billCity"))$("#billCity").value="";if($("#billArea")){if(state.user?.role==="delivery")$("#billArea").disabled=true;else $("#billArea").innerHTML='<option>Select city first</option>';}if($("#billStore"))$("#billStore").innerHTML='<option>Select area first</option>';if($("#billBatch")&&state.user?.role==="delivery")$("#billBatch").disabled=true;}else{if(state.user?.role==="delivery"&&$("#billArea"))$("#billArea").disabled=false;setAreas();}
  refreshBillRows();
}
function selectBatch(){
  const b=$("#billBatch")?.value,s=activeStores().find(x=>String(x.batch_no||"")===String(b));
  if(!s)return;
  if($("#billCode"))$("#billCode").value=s.code_no||`S${String(s.id).padStart(4,"0")}`;
  if(state.user?.role==="delivery"){
    const selectedArea=deliveryAreaCodes().find(code=>deliveryStoreMatchesArea(s,code))||"__others__";
    $("#billArea").value=selectedArea;
    setDeliveryAreaStores();
    $("#billStore").value=String(s.id);
  }else{
    $("#billCity").value=s.city;setAreas();$("#billArea").value=s.area;setStores();$("#billStore").value=String(s.id);
  }
  $("#billGst").value=s.gst_no||"";storeChanged();syncBatchFromStore();
  if($("#billCode"))$("#billCode").value=s.code_no||`S${String(s.id).padStart(4,"0")}`;
}
function syncBatchFromStore(){const s=storeById($("#billStore")?.value);if($("#billBatch"))$("#billBatch").value=s?.batch_no||"";}
function storeChanged(){const s=storeById($("#billStore").value);if($("#billGst"))$("#billGst").value=s?.gst_no||"";refreshBillRows();}
function setAreas(){
  if(state.user?.role==="delivery"){
    if($("#billArea"))$("#billArea").value="";
    if($("#billStore")){$("#billStore").innerHTML='<option value="">Select area first</option>';$("#billStore").disabled=true;}
    if($("#billBatch")){$("#billBatch").innerHTML='<option value="">Select area first</option>';$("#billBatch").disabled=true;}
    if($("#billCode"))$("#billCode").value="";
    refreshBillRows();
    return;
  }
  const city=$("#billCity").value,area=$("#billArea");
  area.innerHTML=city?`<option value="">Select area</option>${areas(city).map(x=>`<option>${esc(x)}</option>`).join("")}`:`<option>Select city first</option>`;
  area.disabled=!city;$("#billStore").innerHTML='<option>Select area first</option>';$("#billStore").disabled=true;refreshBillRows();
}
function setDeliveryAreaStores(){
  const areaCode=$("#billArea")?.value||"",list=areaCode?deliveryBillingStores(areaCode):[];
  const storesSelect=$("#billStore"),batchSelect=$("#billBatch"),codeList=$("#storeCodeOptions");
  if(storesSelect){
    storesSelect.innerHTML=list.length?`<option value="">Select store</option>${list.map(store=>`<option value="${store.id}">${esc(store.name)}</option>`).join("")}`:`<option value="">${areaCode?"No stores in this area":"Select area first"}</option>`;
    storesSelect.disabled=!areaCode||!list.length;
  }
  if(batchSelect){
    batchSelect.innerHTML=list.length?`<option value="">Select batch</option>${list.map(store=>`<option value="${esc(store.batch_no||"")}">${esc(store.batch_no||"—")} — ${esc(store.name)}</option>`).join("")}`:`<option value="">${areaCode?"No batches in this area":"Select area first"}</option>`;
    batchSelect.disabled=!areaCode||!list.length;
  }
  if(codeList)codeList.innerHTML=list.map(store=>`<option value="${esc(store.code_no||`S${String(store.id).padStart(4,"0")}`)}">${esc(store.name)}</option>`).join("");
  if($("#billCode"))$("#billCode").value="";
  if(storesSelect)storesSelect.value="";
  if(batchSelect)batchSelect.value="";
  storeChanged();
}
function setStores(){
  const city=$("#billCity").value,area=$("#billArea").value,s=$("#billStore");
  const list=stores(city,area);s.innerHTML=list.length?`<option value="">Select store</option>${list.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join("")}`:`<option>No stores</option>`;s.disabled=!area;storeChanged();
}

function renderBillHistory(){
  const q=($("#billSearch")?.value||"").toLowerCase(),from=$("#billHistoryFrom")?.value||"",to=$("#billHistoryTo")?.value||"";
  const rows=state.bills.filter(b=>{const text=`${b.invoice_no} ${b.bill_no||""} ${b.customer_name||""} ${b.store_name||""}`.toLowerCase(),d=String(b.invoice_date||"").slice(0,10);return text.includes(q)&&(!from||d>=from)&&(!to||d<=to);}).map(b=>`<tr><td><b>${esc(b.invoice_no)}</b></td><td>${esc(b.customer_name||"Individual")}</td><td>${b.store_name?`<span class="supermarket-name-box">${esc(b.store_name)}</span>`:esc("Direct Customer")}</td><td>${esc(displayDate(b.invoice_date))}</td><td>${esc(displayDate(b.payment_date||b.invoice_date))}</td><td>${money(b.grand_total)}</td><td><span class="badge ${b.status==="Cancelled"?"warn":b.status==="Paid"?"ok":"warn"}">${esc(b.status)}</span></td><td><button class="link-btn" data-open="${b.id}">Print</button> ${["owner","manager"].includes(state.user.role)?`<button class="link-btn" data-edit-invoice="${b.id}">Edit Invoice</button>`:""} <button class="link-btn" data-edit-payment="${b.id}">Edit Payment</button> ${b.status!=="Cancelled"&&["owner","manager"].includes(state.user.role)?`<button class="link-btn danger" data-cancel="${b.id}">Cancel</button>`:""}</td></tr>`);
  $("#billHistoryTable").innerHTML=table(["Invoice","Customer","Store","Bill Date","Payment Date","Total","Status",""],rows);
  document.querySelectorAll("[data-open]").forEach(x=>x.onclick=()=>openBill(x.dataset.open));
  document.querySelectorAll("[data-cancel]").forEach(x=>x.onclick=()=>cancelBill(x.dataset.cancel));
  document.querySelectorAll("[data-edit-payment]").forEach(x=>x.onclick=()=>editPayment(x.dataset.editPayment));
  const edited=state.bills.filter(b=>b.edited_at).map(b=>`<tr><td><b>${esc(b.invoice_no)}</b></td><td>${esc(b.batch_no||"—")}</td><td>${b.store_name?`<span class="supermarket-name-box">${esc(b.store_name)}</span>`:esc(b.customer_name||"Individual")}</td><td>${esc([b.area,b.city].filter(Boolean).join(" / ")||"—")}</td><td>${esc(displayDate(b.edited_at))}</td><td>${esc(b.edited_by||"—")}</td><td>${esc(b.status||"Not Paid")}</td><td>${esc(displayDate(b.payment_date||b.invoice_date))}</td><td>${esc(b.payment_mode||"—")}</td><td>${money(b.grand_total)}</td><td><button class="link-btn" data-edit-payment="${b.id}">Edit Payment</button></td></tr>`);
  if($("#editedBillsTable")){$("#editedBillsTable").innerHTML=table(["Invoice","Batch","Store / Customer","Area / City","Edited At","Edited By","Status","Payment Date","Mode","Amount",""],edited);document.querySelectorAll("#editedBillsTable [data-edit-payment]").forEach(x=>x.onclick=()=>editPayment(x.dataset.editPayment));}
}
async function editInvoice(id){const b=state.bills.find(x=>Number(x.id)===Number(id));if(!b)return;const invoice_no=prompt("Invoice Number",b.invoice_no||"");if(invoice_no===null)return;const bill_no=prompt("Bill No. (optional)",b.bill_no||"");if(bill_no===null)return;const invoice_date=prompt("Bill date (YYYY-MM-DD)",b.invoice_date||today());if(invoice_date===null)return;const order_type=prompt("Order type",b.order_type||"Delivery");if(order_type===null)return;const bill_by=prompt("Bill By",b.bill_by||"Owner");if(bill_by===null)return;const reference_no=prompt("Invoice reference",b.reference_no||"");if(reference_no===null)return;const landmark=prompt("Landmark",b.landmark||"");if(landmark===null)return;const note=prompt("Invoice note",b.note||"");if(note===null)return;const invoice_notes=prompt("Additional invoice notes",b.invoice_notes||"");if(invoice_notes===null)return;const km=prompt("Kilometer reading",b.kilometer_reading??"");if(km===null)return;const vehicle_no=prompt("Vehicle number",b.vehicle_no||"");if(vehicle_no===null)return;try{await api(`/api/bills/${id}`,{method:"PUT",body:JSON.stringify({invoice_no,bill_no,invoice_date,order_type,bill_by,reference_no,landmark,note,invoice_notes,kilometer_reading:km,vehicle_no,delivery_employee_id:b.delivery_employee_id||null})});await loadData();render();toast("Invoice details saved");showChangeAlert("BILL EDITED",`Invoice ${invoice_no||b.invoice_no} updated.`);}catch(e){toast(e.message);}}
function bindPaymentEditButtons(){document.querySelectorAll("[data-edit-payment]").forEach(b=>b.onclick=()=>editPayment(b.dataset.editPayment));}
async function editPayment(id){const b=state.bills.find(x=>Number(x.id)===Number(id));if(!b)return;const status=prompt(`Payment status for ${b.invoice_no}: enter Paid or Not Paid`,b.status||"Not Paid");if(status===null)return;const normalized=/^paid$/i.test(status.trim())?"Paid":/^not paid$/i.test(status.trim())?"Not Paid":null;if(!normalized){toast("Enter Paid or Not Paid");return;}const date=prompt("Payment date (YYYY-MM-DD)",b.payment_date||b.invoice_date||today());if(date===null)return;const mode=prompt("Payment mode (Cash, UPI, Card, Bank Transfer, etc.)",b.payment_mode||"UPI");if(mode===null)return;const reference=prompt("Payment reference",b.reference_no||"");if(reference===null)return;try{await api(`/api/bills/${id}/payment`,{method:"PUT",body:JSON.stringify({payment_status:normalized,payment_date:date,payment_mode:mode,payment_reference:reference})});await loadData();render();toast("Payment details saved");showChangeAlert("PAYMENT UPDATED",`Payment for ${b.invoice_no} marked ${normalized}.`);}catch(e){toast(e.message);}}

async function openBill(id){try{const j=await api("/api/bills/"+id);const w=window.open("","_blank","width=900,height=900");w.document.write(invoiceHtml(j.bill,j.items,j.payments));w.document.close();w.focus();}catch(e){toast(e.message);}}
async function cancelBill(id){if(!confirm("Cancel this bill? Stock will be restored and the payment record removed."))return;try{await api("/api/bills/"+id+"/cancel",{method:"POST",body:"{}"});await loadData();render();toast("Bill cancelled and stock restored");showChangeAlert("BILL CANCELLED","Invoice cancelled and item stock restored.");}catch(e){toast(e.message);}}
function invoiceHtml(b,items,payments){
  const totalTax=items.reduce((a,i)=>a+Number(i.cgst_amount||0)+Number(i.sgst_amount||0),0);
  const gross=Number(b.gross_amount||0), discount=Number(b.discount_amount||0), grand=Number(b.grand_total||0);
  const paymentMode=payments[0]?.mode||b.payment_mode||"";
  const showQr=["QR Code","UPI ID"].includes(paymentMode);
  const detailRows=[
    ["Invoice Number",b.invoice_no||"—"],
    ["Bill No.",b.bill_no||"—"],
    ["Date",displayDate(b.invoice_date)],
    ["Vehicle No.",b.vehicle_no||"—"],
    ["Batch No.",b.batch_no||"—"],
    ["Delivery By",b.delivery_name||"Not assigned"],
    ["Bill By",b.bill_by||b.created_by||"—"],
    ["Payment Status",b.status||"—"],
    ["Payment Date",displayDate(b.payment_date||b.invoice_date)]
  ];
  return `<!doctype html><html><head><title>${esc(b.invoice_no)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>
  *{box-sizing:border-box}body{font:13px Arial,sans-serif;margin:22px;color:#183331}.actions{display:flex;gap:8px;margin-bottom:14px}.actions button{padding:9px 12px;border:1px solid #009688;background:#D4E8E6;color:#0B4D4A;border-radius:5px;cursor:pointer}.brand{display:flex;align-items:center;gap:12px}.brand img{width:64px;height:64px;object-fit:contain}.brand-copy h1{margin:0;color:#0B4D4A;font-size:22px}.brand-copy small{display:block;margin-top:3px}.for-homa{font-size:11px;font-weight:700;letter-spacing:.8px;color:#0B4D4A;margin-top:7px}.head{border-bottom:3px solid #009688;padding-bottom:10px}.invoice-details{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 18px;margin-top:9px;font-size:11px;line-height:1.35}.invoice-details div{display:flex;gap:5px;min-width:0}.invoice-details b{white-space:nowrap}.meta{margin:13px 0;line-height:1.6}.billto{border:1px solid #d6e5e2;border-radius:5px;padding:9px;margin:12px 0}.items{width:100%;border-collapse:collapse;margin-top:12px;font-size:11px}.items th,.items td{border-bottom:1px solid #ddd;padding:6px 5px;text-align:left;vertical-align:top}.items th{background:#D4E8E6;color:#0B4D4A}.right{text-align:right}.totals-wrap{margin-top:22px;border-top:3px solid #183331;padding-top:12px}.totalbox{width:100%;max-width:380px;margin-left:auto;border-collapse:collapse}.totalbox td{padding:6px;border-bottom:1px solid #e5e5e5}.totalbox .grand td{font-size:17px;font-weight:bold;color:#0B4D4A;border-top:2px solid #0B4D4A;border-bottom:0;padding-top:9px}.foot{margin-top:24px;border-top:2px solid #C5A86A;padding-top:10px;color:#0B4D4A}.muted{color:#555}.thermal-only{display:none}@media print{.actions{display:none}body{margin:8mm}.brand img{width:48px;height:48px}}
  body.thermal{width:70mm;margin:0 auto;font-size:9px}.thermal .brand{gap:7px}.thermal .brand img{width:35px;height:35px}.thermal .brand-copy h1{font-size:16px}.thermal .brand-copy small{font-size:8px}.thermal .for-homa{font-size:9px;margin-top:5px}.thermal .invoice-details{grid-template-columns:1fr;gap:2px;font-size:8.5px;margin-top:7px}.thermal .billto{padding:6px;margin:8px 0;font-size:9px}.thermal .items{font-size:8px;margin-top:8px;table-layout:fixed}.thermal .items th,.thermal .items td{padding:3px 2px;overflow-wrap:anywhere}.thermal .items .col-no,.thermal .items .col-rate,.thermal .items .col-taxable,.thermal .items .col-gst{display:none}.thermal .items th:nth-child(2){width:38%}.thermal .items th:nth-child(3),.thermal .items th:nth-child(4),.thermal .items th:nth-child(5),.thermal .items th:nth-child(6){width:8%}.thermal .items th:last-child{width:22%}.thermal .totals-wrap{margin-top:13px;padding-top:7px}.thermal .totalbox{max-width:none;font-size:9px}.thermal .totalbox td{padding:4px 2px}.thermal .totalbox .grand td{font-size:12px;padding-top:6px}.thermal .foot{margin-top:13px;padding-top:7px;font-size:9px}.thermal .meta{font-size:9px;margin:8px 0}@media print{body.thermal{width:70mm;margin:0}body.thermal .items tr{break-inside:avoid}body.thermal .totals-wrap{break-inside:avoid}}
  </style><style id="thermalPage" disabled>@page{size:80mm auto;margin:5mm}</style></head><body><div class="actions"><button onclick="document.body.classList.remove('thermal');document.getElementById('thermalPage').disabled=true;window.print()">Print / Save PDF</button><button onclick="document.body.classList.add('thermal');document.getElementById('thermalPage').disabled=false;window.print()">Thermal Printer (80mm · 5mm margins)</button></div>
  <header class="head"><div class="brand"><img src="/izm-homa-logo.png" alt="IZM HOMA logo"><div class="brand-copy"><h1>IZM HOMA</h1><small>GSTIN: 29ACLPW5522C2ZC</small><small>FSSAI No: 11221331001614</small><div class="for-homa">FOR IZM HOMA</div></div></div><div class="invoice-details">${detailRows.map(([k,v])=>`<div><b>${esc(k)}:</b><span>${esc(v)}</span></div>`).join("")}</div></header>
  <div class="billto"><b>Bill To:</b> ${esc(b.store_name||b.customer_name||"Direct Customer")}<br>${b.store_name?`<b>Location:</b> ${esc(b.city||"")} / ${esc(b.area||"")}<br>`:esc(b.customer_address||"")}${b.landmark?`<b>Landmark:</b> ${esc(b.landmark)}<br>`:""}<b>GSTIN:</b> ${esc(b.gst_no||"—")} &nbsp; <b>Order:</b> ${esc(b.order_type||"Delivery")}</div>
  <table class="items"><thead><tr><th class="col-no">#</th><th>Item</th><th>Qty</th><th>R</th><th>G</th><th>Net</th><th class="col-rate">Rate</th><th class="col-taxable">Before GST</th><th class="col-gst">GST</th><th>Total</th></tr></thead><tbody>${items.map((i,n)=>{const tax=Number(i.cgst_amount||0)+Number(i.sgst_amount||0);const net=Number(i.net_qty??Math.max(0,Number(i.sale_qty||0)-Number(i.r_qty||0)-Number(i.g_qty||0)));const base=Number(i.taxable_amount??(net*Number(i.rate||0)));return `<tr><td class="col-no">${n+1}</td><td>${esc(i.item_name)}</td><td>${num(i.sale_qty)}</td><td>${num(i.r_qty)}</td><td>${num(i.g_qty)}</td><td>${num(net)}</td><td class="col-rate">${money(i.rate)}</td><td class="col-taxable">${money(base)}</td><td class="col-gst">${num(i.gst_rate||0)}% (${money(tax)})</td><td>${money(base+tax)}</td></tr>`}).join("")}</tbody></table>
  <section class="totals-wrap"><table class="totalbox"><tr><td>Gross Amount (Before GST)</td><td class="right">${money(gross)}</td></tr><tr><td>Discount (${Number(b.discount_pct||0).toFixed(2)}%)</td><td class="right">−${money(discount)}</td></tr><tr><td>GST (item-wise)</td><td class="right">${money(totalTax)}</td></tr><tr class="grand"><td>GRAND TOTAL</td><td class="right">${money(grand)}</td></tr></table></section>
  <div class="meta"><b>Payment:</b> ${esc(paymentMode||"—")} ${payments[0]?.reference?`&nbsp; <b>Ref:</b> ${esc(payments[0].reference)}`:""}</div>${showQr?`<div style="display:flex;align-items:center;gap:12px;margin:12px 0;padding:10px;border:1px solid #dfe6f5;border-radius:6px;max-width:380px"><img src="/izm-homa-qr.jpeg" alt="IZM HOMA UPI QR code" style="width:90px;height:120px;object-fit:contain"><div><b>Scan to pay IZM HOMA</b><br>UPI ID: fazlehasn-2@okhdfcbank</div></div>`:""}<div class="foot">Thanks for choosing IZM HOMA.</div>${b.kilometer_reading!==null&&b.kilometer_reading!==undefined&&String(b.kilometer_reading)!==""?`<div style="margin-top:18px;padding-top:7px;border-top:1px dashed #C5A86A;text-align:right;font-weight:bold">Kilometer Reading: ${esc(b.kilometer_reading)} km</div>`:""}</body></html>`;
}

function customersPage(){
  const delivery=state.user.role==="delivery";return `<div class="pagehead"><div><h2>Customers</h2><p class="muted">${delivery?"Customers within your assigned localities.":"Direct customers only. Supermarket accounts are maintained through Stores & Margins."}</p></div><button class="primary small-btn" id="newCustomer">＋ Add Customer</button></div>
  <div id="customerEditor"></div>${table(["Code No.","Batch No.","Name","Area","Phone","GSTIN","Address",...(delivery?[]:[""])],state.customers.map(c=>`<tr><td><b>C${String(c.id).padStart(4,"0")}</b></td><td><b>${esc(c.batch_no||"—")}</b></td><td><b>${esc(c.name)}</b></td><td>${esc(c.area||"")}</td><td>${esc(c.phone||"")}</td><td>${esc(c.gst_no||"")}</td><td>${esc(c.address||"")}</td>${delivery?"":`<td><button class="link-btn" data-edit-c="${c.id}">Edit</button> <button class="link-btn" data-print-c="${c.id}">Print</button> <button class="link-btn danger" data-del-c="${c.id}">Delete</button></td>`}</tr>`))}`;
}
function marginEditorRows(entity={}){return `<div class="margin-grid">${state.items.filter(i=>i.active!==0).map(i=>`<label>${esc(i.name)} · ${esc(i.unit||"Unit")}<span><input type="number" min="0" max="100" step="0.01" data-margin-item="${i.id}" value="${Number(entity.item_margins?.[i.id]??entity.margin_pct??0)}"> %</span></label>`).join("")}</div>`;}
function customerForm(c={}){
  const identityFields=c.id?`<div class="field"><label>PAN<input id="cPan" value="${esc(c.pan_no||"")}"></label></div><div class="field"><label>Aadhaar No. (restricted record)<input id="cAadhaar" value="${esc(c.aadhaar_no||"")}"></label></div>`:"";
  const idNo=c.id?`C${String(c.id).padStart(4,"0")}`:"Assigned automatically on save";
  return `<div class="form editor"><h3>Customer Details</h3><div class="grid"><div class="field"><label>Batch No.<input value="${esc(c.batch_no||"Assigned automatically on save")}" readonly></label></div><div class="field"><label>ID No.<input value="${esc(idNo)}" readonly></label></div><div class="field"><label>Name / Legal Name<input id="cName" required value="${esc(c.name||"")}"></label></div><div class="field"><label>Company / Business Name<input id="cCompany" value="${esc(c.company_name||"")}"></label></div><div class="field"><label>Contact Person<input id="cContact" value="${esc(c.contact_person||"")}"></label></div><div class="field"><label>Phone<input id="cPhone" value="${esc(c.phone||"")}"></label></div><div class="field"><label>WhatsApp No.<input id="cWhatsApp" value="${esc(c.whatsapp_no||"")}"></label></div><div class="field"><label>Alternate Phone<input id="cAltPhone" value="${esc(c.alternate_phone||"")}"></label></div><div class="field"><label>Email<input id="cEmail" type="email" value="${esc(c.email||"")}"></label></div><div class="field"><label>GSTIN<input id="cGst" value="${esc(c.gst_no||"")}"></label></div>${identityFields}<div class="field"><label>Area / Locality<input id="cArea" required value="${esc(c.area||"")}" placeholder="e.g. Banashankari"></label></div><div class="field"><label>City<input id="cCity" required value="${esc(c.city||"")}"></label></div><div class="field"><label>State<input id="cState" value="${esc(c.state||"")}"></label></div><div class="field"><label>PIN Code<input id="cPin" value="${esc(c.pincode||"")}"></label></div><div class="field full"><label>Address<textarea id="cAddress">${esc(c.address||"")}</textarea></label></div><div class="field full"><label>Notes<textarea id="cNotes">${esc(c.notes||"")}</textarea></label></div></div><h3>Item-specific customer margins (%)</h3><p class="muted">Set a separate margin for every item. The selected customer's margin will be applied during direct-customer billing.</p>${marginEditorRows(c)}<div class="actions"><button class="secondary" id="cancelEditor">Cancel</button> <button class="secondary" id="printCustomerDraft">Print Details</button> <button class="primary small-btn" id="saveCustomer" data-id="${c.id||""}">Save Customer</button></div></div>`;
}

function masterPage(){
  const sections=[['stores','Stores & Margins','🏪'],['items','Items & MRP','📦'],['batches','Batches','🧾'],['employees','Employees / Delivery Persons','🚚']];
  return `<div class="pagehead"><div><h2>Manage Master</h2><p class="muted">Choose a tab below to open Stores, Items, Batches or Employees right here.</p></div></div>
  <div class="master-jump" role="tablist">${sections.map((x,i)=>`<button type="button" role="tab" aria-selected="${(state.masterTab||"stores")===x[0]}" class="${(state.masterTab||"stores")===x[0]?"active":""}" data-master-tab="${x[0]}"><span>${x[2]}</span><b>${x[1]}</b></button>`).join('')}</div>
  <div class="master-sections">
    <section class="master-card" id="storesSection"><div class="section-head"><div><h3>Stores & Margins</h3><span class="muted">City, area, store, margin and GSTIN.</span></div><button class="primary small-btn" id="newStore">＋ Add Store</button></div><div id="storeEditor"></div>${table(["ID No.","Batch No.","City","Area","Supermarket","Item Margins","Store GSTIN","Actions"],state.stores.map(s=>`<tr class="${s.active===0?"deactivated-store-row":""}"><td><b>${esc(s.code_no || ('S' + String(s.id).padStart(4,"0")))}</b></td><td><b>${esc(s.batch_no||"—")}</b></td><td>${esc(s.city)}</td><td>${esc(s.area)}</td><td><div class="store-cell-flex"><span class="supermarket-name-box ${s.active===0?'deactivated':''}">${esc(s.name)}</span>${s.active===0?`<span class="deactivated-side-text">DEACTIVATED</span>`:''}</div></td><td>${s.active===0?`<span class="deactivated-badge-red">DEACTIVATED</span>`:`<span class="badge">${Object.keys(s.item_margins||{}).length} item rates</span>`}</td><td>${esc(s.gst_no||"—")}</td><td><button class="link-btn" data-edit-s="${s.id}">Edit</button> <button class="link-btn" data-print-s="${s.id}">Print</button> ${s.active===0?`<button class="link-btn reactivate-btn" data-reactivate-s="${s.id}">Reactivate</button>`:`<button class="link-btn danger" data-del-s="${s.id}">Delete</button>`}</td></tr>`))}</section>
    <section class="master-card" id="itemsSection"><div class="section-head"><div><h3>Items, MRP & GST</h3><span class="muted">Each item has its own MRP and GST rate used automatically in billing.</span></div><button class="primary small-btn" id="newItem">＋ Add Item</button></div><div id="itemEditor"></div>${table(["Item","Unit","MRP","GST","Current Stock","Reorder",""],state.items.filter(i=>i.active!==0).map(i=>`<tr><td><b>${esc(i.name)}</b></td><td>${esc(i.unit||"")}</td><td>${money(i.mrp)}</td><td><span class="badge">${num(i.gst_rate)}%</span></td><td>${num(i.stock_qty)}</td><td>${num(i.reorder_level)}</td><td><button class="link-btn" data-edit-i="${i.id}">Edit</button> <button class="link-btn danger" data-del-i="${i.id}">Delete</button></td></tr>`))}</section>
    <section class="master-card" id="batchesSection"><div class="section-head"><div><h3>Batches</h3><span class="muted">Production slots, old stock and date-wise available quantities.</span></div><button class="primary small-btn" id="newBatch">＋ Add Batch</button></div><div id="batchEditor"></div>
      <section class="factory-stock-panel"><h3>Old Stock by Item and Date</h3><p class="muted">Old Stock is added to current inventory. Updating an existing date adjusts inventory by the change only.</p><div class="grid"><div class="field"><label>Date<input id="batchOldStockDate" type="date" value="${esc(state.batchOldStockDate||today())}"></label></div><div class="field"><label>Item<select id="batchOldStockItem">${state.items.filter(i=>i.active!==0).map(i=>`<option value="${i.id}" ${Number(state.batchOldStockItem)===Number(i.id)?"selected":""}>${esc(i.name)}</option>`).join("")}</select></label></div><div class="field"><label>Old Stock Quantity<input id="batchOldStockQty" type="number" min="0" step="0.01" value="0"></label></div></div><div class="actions"><button type="button" class="primary small-btn" id="saveOldStock">Save Old Stock</button></div></section>
      <div class="stock-history-filters"><label>From Date<input id="batchFromFilter" type="date" value="${esc(state.batchDateFrom||"")}"></label><label>To Date<input id="batchToFilter" type="date" value="${esc(state.batchDateTo||"")}"></label><label>Production Item<select id="batchKindFilter"><option value="all" ${!state.batchKindFilter||state.batchKindFilter==="all"?"selected":""}>All items</option><option value="taftoon" ${state.batchKindFilter==="taftoon"?"selected":""}>Taftoon</option><option value="lavash" ${state.batchKindFilter==="lavash"?"selected":""}>Lavash</option><option value="other" ${state.batchKindFilter==="other"?"selected":""}>Other items</option></select></label></div>
      <div id="batchDailySummary">${renderBatchDailySummary()}</div><div id="batchRecordsTable">${renderBatchRecordsTable()}</div>
    </section>
    <section class="master-card" id="employeesSection"><div class="section-head"><div><h3>Employees / Delivery & Dispatch Persons</h3><span class="muted">Personal login and system access roles.</span></div><button class="primary small-btn" id="newEmployee">＋ Add Employee</button></div><div id="employeeEditor"></div>${table(["Name","Role / Access","Assigned Areas","Login","Last Login","Last Logout","Total Time","Status",""],state.employees.map(e=>`<tr><td>${e.photo_url?`<img class="employee-list-photo" src="${esc(e.photo_url)}" alt="">`:""}<b>${esc(e.name)}</b></td><td>${esc(e.access_role==='dispatch'?'Dispatch Person':e.access_role==='manager'?'Manager':(e.role||'Delivery Person'))}</td><td>${esc(e.assigned_areas||"—")}</td><td>${esc(e.username||"—")}</td><td>${esc(e.last_login?displayDateTime(e.last_login):"Never")}</td><td>${esc(e.last_logout?displayDateTime(e.last_logout):"—")}</td><td>${formatDuration(e.total_seconds)}</td><td><span class="badge ${e.active?"ok":"warn"}">${e.active?"Active":"Disabled"}</span></td><td><button class="link-btn" data-edit-e="${e.id}">Edit</button> <button class="link-btn danger" data-del-e="${e.id}">Disable</button></td></tr>`))}</section>
  </div>`;
}
function storeForm(s={}){
  const defaultCode = s.code_no || (s.id ? ('S' + String(s.id).padStart(4, '0')) : '');
  return `<div class="form compact-editor"><h3>Store / Supermarket Details</h3><div class="grid"><div class="field"><label>ID No. (editable by owner)<input id="sCodeNo" value="${esc(defaultCode)}" placeholder="e.g. S0001"></label></div><div class="field"><label>Batch No.<input value="${esc(s.batch_no||"Assigned automatically on save")}" readonly></label></div><div class="field"><label>Store Name<input id="sName" class="store-name-input" required value="${esc(s.name||"")}"></label></div><div class="field"><label>Area<input id="sArea" required value="${esc(s.area||"")}"></label></div><div class="field"><label>City<input id="sCity" required value="${esc(s.city||"")}"></label></div><div class="field"><label>Company / Legal Name<input id="sCompany" value="${esc(s.company_name||"")}"></label></div><div class="field"><label>Contact Person<input id="sContact" value="${esc(s.contact_person||"")}"></label></div><div class="field"><label>Phone<input id="sPhone" value="${esc(s.phone||"")}"></label></div><div class="field"><label>Email<input id="sEmail" type="email" value="${esc(s.email||"")}"></label></div><div class="field"><label>WhatsApp No.<input id="sWhatsApp" value="${esc(s.whatsapp_no||"")}"></label></div><div class="field"><label>PIN Code<input id="sPin" value="${esc(s.pincode||"")}" ></label></div><div class="field"><label>Store GSTIN<input id="sGst" value="${esc(s.gst_no||"")}" placeholder="Enter verified GSTIN"></label></div><div class="field"><label>PAN<input id="sPan" value="${esc(s.pan_no||"")}"></label></div><div class="field"><label>Landmark<input id="sLandmark" value="${esc(s.landmark||"")}" placeholder="Nearby landmark"></label></div><div class="field full"><label>Address<textarea id="sAddress">${esc(s.address||"")}</textarea></label></div><div class="field full"><label>Notes<textarea id="sNotes">${esc(s.notes||"")}</textarea></label></div><div class="full muted">Batch number is assigned automatically. Replace any dummy GSTIN with the store's verified GSTIN before issuing a tax invoice.</div></div><h3>Item-specific supermarket margins (%)</h3><p class="muted">Each item can have its own margin for this store. Billing calculates the rate from the selected item’s margin.</p>${marginEditorRows(s)}<div class="actions"><button class="secondary" id="cancelMaster">Cancel</button> <button class="secondary" id="printStoreDraft">Print Details</button> <button class="primary small-btn" id="saveStore" data-id="${s.id||""}">Save Store</button></div></div>`;
}
function itemForm(i={}){
  return `<div class="form compact-editor"><div class="grid"><div class="field"><label>Item Name<input id="iName" value="${esc(i.name||"")}"></label></div><div class="field"><label>Category<input id="iCat" value="${esc(i.category||"Food")}"></label></div><div class="field"><label>Unit<select id="iUnit">${["Piece","Packet","Kg","Litre","Box","Online","1/2 kg","Normal","Box (30pcs, 1/2kg)","Box (15pcs, 1kg)","1 kg","Tray","Bundle"].map(x=>`<option ${x===(i.unit||"Piece")?"selected":""}>${x}</option>`).join("")}</select></label></div><div class="field"><label>MRP<input id="iMrp" type="number" step="0.01" value="${Number(i.mrp||0)}"></label></div><div class="field"><label>GST %<input id="iGst" type="number" min="0" step="0.01" value="${Number(i.gst_rate??18)}"></label></div><div class="field"><label>Reorder Level<input id="iReorder" type="number" step="0.01" value="${Number(i.reorder_level||0)}"></label></div>${i.id?``:`<div class="field"><label>Opening Stock<input id="iStock" type="number" step="0.01" value="0"></label></div>`}</div><div class="actions"><button class="secondary" id="cancelMaster">Cancel</button> <button class="primary small-btn" id="saveItem" data-id="${i.id||""}">Save Item</button></div></div>`;
}
function batchForm(b={}){
  const todayValue=b.produced_on||today();
  const generated=b.batch_no||`Auto: SL-${todayValue.replaceAll("-","")}-###`;
  return `<div class="form compact-editor"><h3>${b.id?"Edit Production Batch":"Add Production Batch"}</h3><p class="muted">Batch numbers are generated per production date, e.g. SL-20261020-001, SL-20261020-002. The next day starts at 001 with a new date code.</p><div class="grid"><div class="field"><label>Batch No.<input id="bNo" value="${esc(generated)}" ${b.id?"":"readonly"}></label></div><div class="field"><label>Item<select id="bItem">${state.items.filter(i=>i.active!==0).map(i=>`<option value="${i.id}" ${Number(i.id)===Number(b.item_id)?"selected":""}>${esc(i.name)} · ${esc(i.unit||"Unit")}</option>`).join("")}</select></label></div><div class="field"><label>Produced Quantity<input id="bQty" type="number" min="0" step="0.01" value="${Number(b.quantity||0)}"></label></div><div class="field"><label>Atta (kg)<input id="bAtta" type="number" min="0" step="0.01" value="${Number(b.atta_kg||0)}"></label></div><div class="field"><label>Maida (kg)<input id="bMaida" type="number" min="0" step="0.01" value="${Number(b.maida_kg||0)}"></label></div><div class="field"><label>Total (kg)<input id="bTotal" type="number" value="${Number(b.total_kg??(Number(b.atta_kg||0)+Number(b.maida_kg||0)))}" readonly></label></div><div class="field"><label>Produced On<input id="bProduced" type="date" value="${esc(todayValue)}"></label></div><div class="field"><label>Expiry On (optional)<input id="bExpiry" type="date" value="${esc(b.expiry_on||"")}"></label></div><div class="field"><label>Production Notes<input id="bNotes" value="${esc(b.notes||"")}" placeholder="Shift, operator, quality notes"></label></div></div><div class="actions"><button class="secondary" id="cancelBatch">Cancel</button> <button class="primary small-btn" id="saveBatch" data-id="${b.id||""}">${b.id?"Update Batch":"Add Batch"}</button></div></div>`;
}
function renderBatchDailySummary(){
  const from=state.batchDateFrom||"",to=state.batchDateTo||"",validRange=!(from&&to&&from>to);
  const inRange=date=>validRange&&(!from||date>=from)&&(!to||date<=to);
  const batches=(state.batches||[]).filter(b=>inRange(String(b.produced_on||"").slice(0,10)));
  const oldStocks=(state.oldStock||[]).filter(x=>inRange(String(x.stock_date||"").slice(0,10)));
  const sumKind=(kind,items,key)=>items.filter(x=>productionItemKind(x.item_name)===kind).reduce((sum,x)=>sum+Number(x[key]||0),0);
  const totals={
    taftoon:{produced:sumKind("taftoon",batches,"quantity"),oldStock:sumKind("taftoon",oldStocks,"quantity")},
    lavash:{produced:sumKind("lavash",batches,"quantity"),oldStock:sumKind("lavash",oldStocks,"quantity")}
  };
  const producedTotal=batches.reduce((sum,b)=>sum+Number(b.quantity||0),0);
  const allProducts=batches.reduce((sum,b)=>sum+Number(b.quantity||0),0)+oldStocks.reduce((sum,x)=>sum+Number(x.quantity||0),0);
  const title=!validRange?"Invalid date range":from||to?`Totals ${from?`from ${displayDate(from)}`:""}${from&&to?" ":""}${to?`to ${displayDate(to)}`:""}`:"Totals across all dates";
  const dates=[...new Set([...batches.map(b=>String(b.produced_on||"").slice(0,10)),...oldStocks.map(x=>String(x.stock_date||"").slice(0,10))].filter(Boolean))].sort((a,b)=>b.localeCompare(a));
  const rows=dates.map(date=>{
    const batchRows=batches.filter(b=>String(b.produced_on||"").slice(0,10)===date);
    const oldRows=oldStocks.filter(x=>String(x.stock_date||"").slice(0,10)===date);
    const tProd=sumKind("taftoon",batchRows,"quantity"),tOld=sumKind("taftoon",oldRows,"quantity");
    const lProd=sumKind("lavash",batchRows,"quantity"),lOld=sumKind("lavash",oldRows,"quantity");
    const other=batchRows.filter(x=>productionItemKind(x.item_name)==="other").reduce((sum,x)=>sum+Number(x.quantity||0),0)+oldRows.filter(x=>productionItemKind(x.item_name)==="other").reduce((sum,x)=>sum+Number(x.quantity||0),0);
    return `<tr><td>${esc(displayDate(date))}</td><td>${num(tProd)}</td><td>${num(tOld)}</td><td><b>${num(tProd+tOld)}</b></td><td>${num(lProd)}</td><td>${num(lOld)}</td><td><b>${num(lProd+lOld)}</b></td><td>${num(other)}</td><td><b>${num(tProd+tOld+lProd+lOld+other)}</b></td></tr>`;
  });
  return `<section class="factory-stock-panel"><h3>Daily Production + Old Stock</h3><p class="muted">${esc(title)}. Old Stock and produced quantity are shown separately and combined by item.</p>${!validRange?`<p class="error">From Date must be on or before To Date.</p>`:""}<div class="stats">${card("PRODUCTION TOTAL",num(producedTotal),"Produced quantity in selected date range","green")}${card("TAFTOON TOTAL",num(totals.taftoon.produced+totals.taftoon.oldStock),`Produced ${num(totals.taftoon.produced)} + Old Stock ${num(totals.taftoon.oldStock)}`,"green")}${card("LAVASH TOTAL",num(totals.lavash.produced+totals.lavash.oldStock),`Produced ${num(totals.lavash.produced)} + Old Stock ${num(totals.lavash.oldStock)}`,"green")}${card("ALL ITEMS TOTAL",num(allProducts),"Produced + Old Stock","green")}</div><div class="table-wrap"><table><thead><tr><th>Date</th><th>Taftoon Produced</th><th>Taftoon Old Stock</th><th>Taftoon Total</th><th>Lavash Produced</th><th>Lavash Old Stock</th><th>Lavash Total</th><th>Other Items</th><th>All Items Total</th></tr></thead><tbody>${rows.length?rows.join(""):`<tr><td colspan="9" class="empty">No production or old stock recorded for this date range.</td></tr>`}</tbody></table></div></section>`;
}
function renderBatchRecordsTable(){
  const from=state.batchDateFrom||"",to=state.batchDateTo||"",kind=state.batchKindFilter||"all",validRange=!(from&&to&&from>to);
  const rows=(state.batches||[]).filter(b=>{const date=String(b.produced_on||"").slice(0,10);return validRange&&(!from||date>=from)&&(!to||date<=to)&&(kind==="all"||productionItemKind(b.item_name)===kind);})
    .map(b=>`<tr><td><b>${esc(b.batch_no)}</b></td><td>${esc(b.item_name||"")} · ${esc(b.unit||"")}</td><td>${num(b.quantity)}</td><td>${num(b.atta_kg)}</td><td>${num(b.maida_kg)}</td><td><b>${num(b.total_kg??(Number(b.atta_kg||0)+Number(b.maida_kg||0)))}</b></td><td>${esc(b.produced_on||"")}</td><td>${esc(b.expiry_on||"—")}</td><td><button class="link-btn" data-edit-b="${b.id}">Edit</button> <button class="link-btn danger" data-del-b="${b.id}">Delete</button></td></tr>`);
  return table(["Batch No.","Item","Produced Qty","Atta (kg)","Maida (kg)","Total (kg)","Produced","Expiry",""],rows);
}
function bindBatchRecords(){
  document.querySelectorAll("#batchRecordsTable [data-edit-b]").forEach(b=>b.onclick=()=>{$("#batchEditor").innerHTML=batchForm(state.batches.find(x=>Number(x.id)===Number(b.dataset.editB)));bindBatchEditor();$("#batchEditor").scrollIntoView({behavior:"smooth",block:"center"});});
  document.querySelectorAll("#batchRecordsTable [data-del-b]").forEach(b=>b.onclick=()=>deleteBatch(b.dataset.delB));
  const input=$("#batchRecordsTable .table-filter-input"),wrap=input?.parentElement.nextElementSibling;
  input?.addEventListener("input",()=>wrap?.querySelectorAll("tbody tr").forEach(tr=>tr.style.display=tr.innerText.toLowerCase().includes(input.value.toLowerCase())?"":"none"));
}
function refreshBatchRecords(){
  $("#batchDailySummary").innerHTML=renderBatchDailySummary();
  $("#batchRecordsTable").innerHTML=renderBatchRecordsTable();
  bindBatchRecords();
}
function syncOldStockQuantity(){
  const date=$("#batchOldStockDate")?.value||"",itemId=Number($("#batchOldStockItem")?.value||0);
  state.batchOldStockDate=date;state.batchOldStockItem=itemId;
  const old=(state.oldStock||[]).find(x=>Number(x.item_id)===itemId&&String(x.stock_date).slice(0,10)===date);
  if($("#batchOldStockQty"))$("#batchOldStockQty").value=old?Number(old.quantity):0;
}
async function saveOldStock(){
  const itemId=Number($("#batchOldStockItem")?.value||0),stockDate=$("#batchOldStockDate")?.value||"",quantity=Number($("#batchOldStockQty")?.value);
  state.batchOldStockDate=stockDate;state.batchOldStockItem=itemId;
  try{
    const result=await api("/api/production-old-stock",{method:"PUT",body:JSON.stringify({item_id:itemId,stock_date:stockDate,quantity})});
    await loadData();state.masterTab="batches";render();toast("Old stock saved and inventory updated");showChangeAlert("OLD STOCK UPDATED",`${state.items.find(i=>Number(i.id)===itemId)?.name||"Item"} old stock for ${displayDate(stockDate)} saved.`);
  }catch(e){toast(e.message||"Could not save old stock");}
}

function employeeForm(e={}){
  const codes=[...new Set([...state.stores.map(s=>String(s.batch_no||"").replace(/\d+$/,"")),"LUL","YEL","SAR","WFD"])].sort();const areaLabels={LUL:"Lulu",YEL:"Yelahanka",SAR:"Sarjapur",WFD:"Whitefield"};const selected=String(e.assigned_areas||"").split(",").map(x=>x.trim());
  return `<div class="form compact-editor employee-enquiry-form"><h3>${e.id?"Edit Employee Details":"Employee Enquiry & Registration"}</h3><p class="muted">Personal profile, employment details, contact information and system access.</p><div class="employee-photo-row"><div class="employee-photo-preview">${e.photo_url?`<img id="ePhotoPreview" src="${esc(e.photo_url)}" alt="Employee photo">`:`<img id="ePhotoPreview" class="hidden" alt="Employee photo">`}<span id="ePhotoPlaceholder" class="${e.photo_url?"hidden":""}">Photo</span></div><div class="field"><label>Employee Photo<input id="ePhoto" type="file" accept="image/*"></label><small class="muted">Use a clear headshot. The image will be resized before saving.</small></div></div><h4>Personal Information</h4><div class="grid"><div class="field"><label>Full Name *<input id="eName" required value="${esc(e.name||"")}"></label></div><div class="field"><label>Father's Name<input id="eFather" value="${esc(e.fathers_name||"")}"></label></div><div class="field"><label>Aadhaar Number<input id="eAadhaar" inputmode="numeric" maxlength="12" value="${esc(e.aadhaar_no||"")}" placeholder="12 digits"></label></div><div class="field"><label>Date of Birth<input id="eDob" type="date" value="${esc(e.dob||"")}"></label></div><div class="field"><label>Phone Number<input id="ePhone" value="${esc(e.phone||"")}"></label></div><div class="field"><label>Emergency Contact<input id="eEmergency" value="${esc(e.emergency_contact||"")}"></label></div><div class="field"><label>Email Address<input id="eEmail" type="email" value="${esc(e.email||"")}"></label></div><div class="field"><label>Employment Type<select id="eEmployment"><option ${e.employment_type==="Full-time"?"selected":""}>Full-time</option><option ${e.employment_type==="Part-time"?"selected":""}>Part-time</option><option ${e.employment_type==="Contract"?"selected":""}>Contract</option><option ${e.employment_type==="Temporary"?"selected":""}>Temporary</option></select></label></div><div class="field full"><label>Residential Address<textarea id="eAddress" rows="3">${esc(e.address||"")}</textarea></label></div></div><h4>Employment & Salary</h4><div class="grid"><div class="field"><label>Job Role / Designation<input id="eRole" value="${esc(e.role||"Delivery Person")}"></label></div><div class="field"><label>Vehicle No.<input id="eVehicleNo" value="${esc(e.vehicle_no||"")}" placeholder="e.g. KA-05-AB-1234"></label></div><div class="field"><label>Monthly Salary (₹)<input id="eSalary" type="number" min="0" step="0.01" value="${esc(e.salary??"")}"></label></div><div class="field"><label>Date of Joining<input id="eJoining" type="date" value="${esc(e.joining_date||"")}"></label></div><div class="field"><label>Employment Status<select id="eActive"><option value="1" ${e.active!==0?"selected":""}>Active</option><option value="0" ${e.active===0?"selected":""}>Inactive</option></select></label></div><div class="field full"><label>Additional Notes<textarea id="eNotes" rows="2">${esc(e.notes||"")}</textarea></label></div></div><h4>System Access</h4><div class="grid"><div class="field"><label>System Access Role<select id="eAccess"><option value="delivery" ${e.access_role!=="manager"&&e.access_role!=="dispatch"?"selected":""}>Delivery Person (restricted)</option><option value="dispatch" ${e.access_role==="dispatch"?"selected":""}>Dispatch Person (factory dispatches)</option><option value="manager" ${e.access_role==="manager"?"selected":""}>Manager (all tabs)</option></select></label></div><div class="field"><label>Login Username<input id="eUser" value="${esc(e.username||"")}" ${e.id?"":"required"}></label></div><div class="field"><label>${e.id?"New Password (optional)":"Initial Password"}<input id="ePass" type="password" ${e.id?"":"required"}></label></div><div class="field full"><label>Assigned Areas / Batch Prefixes</label><div class="area-checks">${codes.map(c=>`<label><input type="checkbox" name="assignedArea" value="${esc(c)}" ${selected.includes(c)?"checked":""}> ${esc(c)} <small>(${areaLabels[c]||state.stores.filter(s=>String(s.batch_no||"").startsWith(c)).map(s=>s.area).filter((v,i,a)=>a.indexOf(v)===i).join(", ")})</small></label>`).join("")}</div><small>Delivery staff can access only the customers/stores associated with their assigned locality prefixes.</small></div></div><div class="actions"><button class="secondary" id="cancelMaster">Cancel</button> <button class="primary small-btn" id="saveEmployee" data-id="${e.id||""}">Save Employee</button></div></div>`;
}
function renderDeliveryNotes(selectedEmpId=null){
 const notes=state.deliveryNotes||[];
 if(state.user?.role==="delivery"){
   const n=notes.find(x=>Number(x.employee_id)===Number(state.user.employee_id));
   return `<div class="shared-note-card"><div class="note-card-header"><b>📝 ${esc(n?.employee_name||state.user.display_name||"Your Permanent Notes")}</b><small>${n?.updated_at?displayDateTime(n.updated_at):"Active"}</small></div><p class="note-text-content">${esc(n?.note||"No permanent notes saved yet.")}</p></div>`;
 }
 if(selectedEmpId){
   const n=notes.find(x=>Number(x.employee_id)===Number(selectedEmpId));
   if(n&&n.note&&n.note.trim()){
     return `<div class="shared-note-card"><div class="note-card-header"><b>📝 ${esc(n.employee_name)}</b><small>${n.updated_at?displayDateTime(n.updated_at):""}</small></div><p class="note-text-content">${esc(n.note)}</p></div>`;
   }
 }
 const filled=notes.filter(n=>n.note&&n.note.trim());
 if(!filled.length)return `<p class="muted">No permanent delivery notes recorded yet.</p>`;
 return filled.map(n=>`<div class="shared-note-card"><div class="note-card-header"><b>📝 ${esc(n.employee_name||"Delivery person")}</b><small>${n.updated_at?displayDateTime(n.updated_at):""}</small></div><p class="note-text-content">${esc(n.note)}</p></div>`).join("");
}
function deliveryNotesPage(){
  const note=state.deliveryNotes.find(n=>Number(n.employee_id)===Number(state.user.employee_id))?.note||"";
  return `<div class="delivery-notes-page"><div class="pagehead"><div><h2>Permanent Delivery Notes</h2><p class="muted">Keep important vehicle details and customer instructions here. Notes are shared with the owner.</p></div></div><section class="delivery-permanent-notes-zone"><div class="section-head"><div><h3>📝 Your Permanent Notes</h3><p class="muted">Changes are saved to your delivery profile.</p></div><span id="notesSavedStatus" class="notes-status-badge">● Synced with owner</span></div><textarea id="deliveryNotesText" rows="8" placeholder="Write vehicle details, customer instructions, or other permanent delivery notes...">${esc(note)}</textarea><div class="notes-save-line"><button type="button" class="primary small-btn" id="saveDeliveryNotesBtn">💾 Save Notes</button><button type="button" class="secondary small-btn" id="clearDeliveryNotes">Clear</button></div></section></div>`;
}
function deliveryTempNotesKey(){return `izm-homa-temp-note-${state.user?.employee_id||state.user?.username||"delivery"}`;}
function getActiveTempNote(){
  const now=Date.now();
  let serverNote=state.deliveryTempNote;
  if(serverNote?.expires_at && new Date(serverNote.expires_at).getTime()<=now){serverNote=null;state.deliveryTempNote=null;}
  let localNote=null;
  try{
    const raw=localStorage.getItem(deliveryTempNotesKey());
    if(raw){
      const parsed=JSON.parse(raw);
      if(parsed?.expires_at && new Date(parsed.expires_at).getTime()>now && String(parsed.note||"").trim()) localNote=parsed;
      else localStorage.removeItem(deliveryTempNotesKey());
    }
  }catch{}
  if(serverNote && String(serverNote.note||"").trim()) return serverNote;
  return localNote;
}
function formatRemaining24h(expiresAt){
  if(!expiresAt) return "Auto-vanishes after 24h";
  const ms=Math.max(0,new Date(expiresAt).getTime()-Date.now());
  if(ms<=0) return "Expired";
  const h=Math.floor(ms/3600000), m=Math.floor((ms%3600000)/60000);
  return `Vanishes in ${h}h ${m}m`;
}
function deliveryStaffPage(){
  const selfEmp=state.employees.find(e=>Number(e.id)===Number(state.user.employee_id));
  const savedVehicle=state.user.vehicle_no||selfEmp?.vehicle_no||"";
  const activeTemp=getActiveTempNote();
  const hasTemp=Boolean(activeTemp && String(activeTemp.note||"").trim());
  const name=state.user.display_name||state.user.username;const assignedPrefixes=(selfEmp?.assigned_areas||"").split(",").map(x=>x.trim()).filter(Boolean);const nameWithAreas=`${name} (${assignedPrefixes.join(", ")||"No areas"})`;const todayDate=today();const yesterday=new Date(`${todayDate}T12:00:00`);yesterday.setDate(yesterday.getDate()-1);const yDate=`${yesterday.getFullYear()}-${String(yesterday.getMonth()+1).padStart(2,"0")}-${String(yesterday.getDate()).padStart(2,"0")}`;
  const groups=[{date:todayDate,title:"Today's Assignments"},{date:yDate,title:"Yesterday's Assignments"}];const future=[...new Set(state.deliveries.map(d=>(d.delivery_date||"").slice(0,10)).filter(d=>d>todayDate))].sort((a,b)=>a.localeCompare(b));future.forEach(d=>groups.push({date:d,title:displayDate(d)+" · Upcoming Assignments"}));const older=[...new Set(state.deliveries.map(d=>(d.delivery_date||"").slice(0,10)).filter(d=>d&&d<yDate))].sort((a,b)=>b.localeCompare(a));older.forEach(d=>groups.push({date:d,title:displayDate(d)+" · Older Assignments"}));
  const todayRows=state.deliveries.filter(d=>(d.delivery_date||"").slice(0,10)===todayDate);const collect=todayRows.reduce((a,d)=>a+Number(d.amount_to_collect??(d.bill_status==="Paid"?0:d.balance_amount??d.grand_total??0)),0);
  const orderCard=d=>`<article class="delivery-order"><div class="delivery-order-top"><div><span class="badge">${esc(d.status)}</span><h3>${esc(d.invoice_no)}</h3><small>${esc(d.challan_no||"")}</small></div><strong>${money(d.grand_total)}</strong></div><div class="delivery-customer"><b>${esc(d.customer_name||d.store_name||"Direct Customer")}</b><span>${esc(d.customer_phone||"")}</span><span>${esc(d.customer_address||(d.store_name?`${d.city||""} / ${d.area||""} / ${d.store_name}`:"Delivery address not recorded"))}</span>${d.landmark?`<span>📍 Landmark: ${esc(d.landmark)}</span>`:""}${d.vehicle_no?`<span>🚚 Vehicle: ${esc(d.vehicle_no)}</span>`:""}</div><div class="delivery-actions"><select class="inline-status" data-dstatus="${d.id}">${["Assigned","Out for Delivery","Delivered","Failed"].map(x=>`<option ${x===d.status?"selected":""}>${x}</option>`).join("")}</select><button class="primary small-btn" data-save-d="${d.id}">Update Status</button><button class="secondary" data-print-d="${d.bill_id}">Print / Save PDF</button></div></article>`;
  const unpaidSupermarkets=state.bills.filter(b=>b.store_name&&b.status!=="Paid"&&b.status!=="Cancelled");
  const todaysPayments=state.bills.filter(b=>String(b.payment_date||"").slice(0,10)===todayDate&&Number(b.delivery_employee_id||0)===Number(state.user.employee_id)&&b.status==="Paid");const modeSummary={};todaysPayments.forEach(b=>{const mode=b.payment_mode||"Unknown";modeSummary[mode]??={amount:0,count:0};modeSummary[mode].amount+=Number(b.grand_total||0);modeSummary[mode].count++;});const edited=state.bills.filter(b=>b.edited_at);
  return `<div class="delivery-dashboard"><div id="dashboardChangeAlertHost">${renderDashboardChangeAlert()}</div><div class="delivery-welcome"><div><small>IZM HOMA DELIVERY</small><h2>${esc(nameWithAreas)}</h2><p>Your assigned orders only. Assignments are grouped by delivery date.</p><div class="delivery-quick-tools"><button type="button" class="delivery-tool-btn" id="toggleCalculator" aria-expanded="false" title="Open calculator"><span aria-hidden="true">🧮</span><b>Calculator</b></button><button type="button" class="delivery-tool-btn" id="toggleTempNotes" aria-expanded="${hasTemp?"true":"false"}" title="Temporary pencil note (auto-vanishes after 24 hours)"><span aria-hidden="true">✏️</span><b>Quick Note (24h)${hasTemp?" ●":""}</b></button></div></div><div class="delivery-count"><b>${state.deliveries.length}</b><span>Assigned orders</span></div></div>
  ${attendanceHomeCards()}
  <section class="delivery-vehicle-card"><div class="delivery-vehicle-head"><div><h3>🚚 My Vehicle No.</h3><p class="muted">Save your vehicle number — it auto-fills on your bills.</p></div><span id="vehicleSavedStatus" class="notes-status-badge ${savedVehicle?"saved":""}">${savedVehicle?"✓ Saved":"Not set"}</span></div><div class="delivery-vehicle-form"><input id="deliveryVehicleNo" value="${esc(savedVehicle)}" placeholder="Enter vehicle no. (e.g. KA-05-AB-1234)" maxlength="40"><button type="button" class="primary small-btn" id="saveDeliveryVehicleBtn">Save Vehicle No.</button></div></section>
  <div class="delivery-tools-area"><section id="deliveryCalculator" class="delivery-utility-card calculator-card hidden"><div class="utility-card-head"><h3>Quick Calculator</h3><button type="button" class="utility-close" data-close-utility="deliveryCalculator" aria-label="Close calculator">×</button></div><input id="calculatorDisplay" class="calculator-display" inputmode="decimal" aria-label="Calculator display" placeholder="0" autocomplete="off"><div class="calculator-keys">${['7','8','9','÷','4','5','6','×','1','2','3','−','C','0','.','+','⌫','=','%'].map(k=>`<button type="button" class="${['÷','×','−','+','=','%'].includes(k)?'calc-op':''} ${k==='='?'calc-equals':''}" data-calc-key="${k}">${k}</button>`).join('')}</div></section><section id="deliveryTempNotes" class="delivery-utility-card notes-card ${hasTemp?"":"hidden"}"><div class="utility-card-head"><div><h3>✏️ Temporary Pencil Note (24h)</h3><small id="tempNoteExpiryBadge" class="temp-expiry-badge">${hasTemp?esc(formatRemaining24h(activeTemp.expires_at)):"Auto-vanishes after 24 hours"}</small></div><button type="button" class="utility-close" data-close-utility="deliveryTempNotes" aria-label="Close temporary note">×</button></div><textarea id="tempNotesText" rows="4" placeholder="Jot down quick temporary notes... Automatically vanishes 24 hours after saving.">${esc(activeTemp?.note||"")}</textarea><div class="notes-save-line"><span id="tempNotesStatus">${hasTemp?"Active (24h auto-expire)":"Empty"}</span><div style="display:flex;gap:6px"><button type="button" class="secondary small-btn" id="clearTempNotes">Clear</button><button type="button" class="primary small-btn" id="saveTempNotesBtn">Save Note</button></div></div></section></div>
  <div class="delivery-collection-summary"><div><small>Today's assignments</small><strong>${todayRows.length}</strong></div><div><small>Total to collect today</small><strong>${money(collect)}</strong><span>Unpaid balance on today's bills assigned to you</span></div><div><small>Today's payments by mode</small>${Object.entries(modeSummary).map(([mode,v])=>`<span><b>${esc(mode)}</b> — ${money(v.amount)} (${v.count} bill${v.count===1?"":"s"})</span>`).join("")||"<span>No payments recorded today</span>"}</div></div><section class="factory-stock-panel"><h3>Factory Stock Taken</h3><p class="muted">Enter quantities taken from the factory. Remaining quantity automatically subtracts billable net quantity (Qty − R-Qty − G-Qty).</p><div class="factory-stock-form"><label>Date<input id="factoryStockDate" type="date" value="${todayDate}"></label><label>Item<select id="factoryStockItem">${state.items.filter(i=>i.active!==0).map(i=>`<option value="${i.id}">${esc(i.name)} · ${esc(i.unit||"")}</option>`).join("")}</select></label><label>Qty taken<input id="factoryStockQty" type="number" min="0" step="0.01" value="0"></label><button class="primary small-btn" id="saveFactoryStock">Save Quantity</button></div><div id="factoryStockTable"><p class="muted">Loading factory stock…</p></div>
  <div class="stock-history-section"><h4>📅 All Date-wise & Month-wise Factory Stock History</h4><div class="stock-history-filters"><label>Month<input id="dsHistMonth" type="month" value="${todayDate.slice(0,7)}"></label><label>From<input id="dsHistFrom" type="date"></label><label>To<input id="dsHistTo" type="date" value="${todayDate}"></label><button type="button" class="secondary small-btn" id="dsLoadHistoryBtn">Load History</button></div><div class="stock-history-tabs" id="dsHistoryTabs"><button type="button" class="active" data-ds-tab="daily">All Date-wise Data</button><button type="button" data-ds-tab="dates">Date-wise Totals</button><button type="button" data-ds-tab="monthly">Month-wise Summary</button><button type="button" data-ds-tab="month-items">Month + Item Breakdown</button></div><div id="dsHistoryTable"><p class="muted">Loading history…</p></div></div></section><section class="edited-bills-panel"><h3>Edited Bills & Payment Updates</h3><p class="muted">Edited bills assigned to you, including payment status, date and mode.</p>${table(["Invoice","Batch","Store / Customer","Area / City","Edited","Status","Payment Date","Mode","Amount",""],edited.map(b=>`<tr><td><b>${esc(b.invoice_no)}</b></td><td>${esc(b.batch_no||"—")}</td><td>${b.store_name?`<span class="supermarket-name-box">${esc(b.store_name)}</span>`:esc(b.customer_name||"Individual")}</td><td>${esc([b.area,b.city].filter(Boolean).join(" / ")||"—")}</td><td>${esc(displayDate(b.edited_at))}</td><td>${esc(b.status||"Not Paid")}</td><td>${esc(displayDate(b.payment_date||b.invoice_date))}</td><td>${esc(b.payment_mode||"—")}</td><td>${money(b.grand_total)}</td><td><button class="link-btn" data-edit-payment="${b.id}">Edit Payment</button></td></tr>`))}</section><details class="unpaid-supermarket-panel"><summary>Supermarkets with unpaid bills (${unpaidSupermarkets.length})</summary><div class="unpaid-supermarket-list">${unpaidSupermarkets.map(b=>`<div class="unpaid-supermarket-row"><div><b class="supermarket-name-box">${esc(b.store_name)}</b><small>${esc(b.invoice_no)} · ${esc(b.batch_no||"")} · ${money(b.grand_total)}</small></div><button class="secondary" data-edit-payment="${b.id}">Record Payment</button></div>`).join("")||`<p class="muted">No unpaid supermarket bills.</p>`}</div></details><div class="delivery-day-groups">${groups.map(g=>{const rows=state.deliveries.filter(d=>(d.delivery_date||"").slice(0,10)===g.date);return rows.length?`<section class="delivery-day-group"><header><h3>${esc(g.title)}</h3><span>${rows.length} assignment${rows.length===1?"":"s"} · ${money(rows.reduce((a,d)=>a+Number(d.grand_total||0),0))}</span></header><div class="delivery-orders">${rows.map(orderCard).join("")}</div></section>`:""}).join("")}${state.deliveries.length===0?`<div class="empty delivery-empty">No orders have been assigned to you yet.</div>`:""}</div></div>`;
}
function attendanceHomeCards(){
  const cards=[["attendance-check","◷","Check In / Check Out","Record your visit with your current location."],["attendance-leave","＋","Request Leave","Submit and track leave requests."],["attendance-history","▤","My History","Review your attendance and leave status."]];
  return `<section class="attendance-home"><div class="section-head"><div><h3>Attendance</h3><p class="muted">Attendance is separate from delivery assignments.</p></div></div><div class="quick-grid">${cards.map(([page,icon,title,description])=>`<button type="button" data-attendance-page="${page}"><span>${icon}</span><b>${title}</b><small>${description}</small></button>`).join("")}</div></section>`;
}
function attendanceCheckPage(){
  const visit=state.myAttendance?.visits?.find(row=>!row.check_out_at);
  return `<div class="attendance-page"><div class="pagehead"><div><h2>Check In / Check Out</h2><p class="muted">Each completed check-in and check-out pair is recorded as one visit.</p></div></div>${state.myAttendanceError?`<p class="error">${esc(state.myAttendanceError)}</p>`:""}<section class="attendance-panel"><h3>${visit?"Visit in progress":"No open visit"}</h3>${visit?`<p>Checked in at <b>${esc(displayDateTime(visit.check_in_at))}</b></p><p class="muted">Location recorded: ${Number(visit.check_in_latitude).toFixed(5)}, ${Number(visit.check_in_longitude).toFixed(5)}</p><button type="button" class="primary" id="attendanceCheckOut">Check Out</button>`:`<p class="muted">Allow location access when prompted to record your check-in location.</p><button type="button" class="primary" id="attendanceCheckIn">Check In</button>`}<p class="muted" id="attendanceActionMessage"></p></section></div>`;
}
function attendanceLeavePage(){
  return `<div class="attendance-page"><div class="pagehead"><div><h2>Request Leave</h2><p class="muted">Provide dates and a reason. New requests start as Requested.</p></div></div><form id="attendanceLeaveForm" class="attendance-panel"><div class="grid"><div class="field"><label>From Date *<input id="attendanceLeaveFrom" type="date" required></label></div><div class="field"><label>To Date *<input id="attendanceLeaveTo" type="date" required></label></div><div class="field full"><label>Reason *<textarea id="attendanceLeaveReason" rows="4" maxlength="2000" required></textarea></label></div></div><div class="actions"><button type="submit" class="primary">Submit Leave Request</button></div><p class="muted" id="attendanceLeaveMessage"></p></form></div>`;
}
function attendanceHistoryPage(){
  const visits=state.myAttendance?.visits||[],leaves=state.myAttendance?.leaves||[];
  return `<div class="attendance-page"><div class="pagehead"><div><h2>My History</h2><p class="muted">Only your attendance visits and leave requests are shown here.</p></div></div>${state.myAttendanceError?`<p class="error">${esc(state.myAttendanceError)}</p>`:""}<section class="attendance-panel"><h3>Attendance Visits</h3>${table(["Check In","Check Out","Hours","Location","Device ID"],visits.map(visit=>`<tr><td>${esc(displayDateTime(visit.check_in_at))}</td><td>${esc(displayDateTime(visit.check_out_at))}</td><td>${visit.check_out_at?attendanceHours(visit.check_in_at,visit.check_out_at).toFixed(2):"Open"}</td><td>${Number(visit.check_in_latitude).toFixed(5)}, ${Number(visit.check_in_longitude).toFixed(5)}</td><td>${esc(visit.device_id)}</td></tr>`))}</section><section class="attendance-panel"><h3>Leave Requests</h3>${table(["From","To","Reason","Status","Requested"],leaves.map(leave=>`<tr><td>${esc(displayDate(leave.from_date))}</td><td>${esc(displayDate(leave.to_date))}</td><td>${esc(leave.reason)}</td><td><span class="badge ${leave.status==="Approved"?"ok":leave.status==="Requested"?"warn":""}">${esc(leave.status)}</span></td><td>${esc(displayDateTime(leave.requested_at))}</td></tr>`))}</section></div>`;
}
function attendanceHours(start,end){
  const from=new Date(start).getTime(),to=end?new Date(end).getTime():Date.now();
  return Number.isFinite(from)&&Number.isFinite(to)?Math.max(0,(to-from)/3600000):0;
}
function attendanceDeviceId(){
  const key="izm-homa-attendance-device-id";
  let id=localStorage.getItem(key);
  if(!id){id=crypto.randomUUID?crypto.randomUUID():`device-${Date.now()}-${Math.random().toString(36).slice(2)}`;localStorage.setItem(key,id);}
  return id;
}
function attendanceLocation(){
  return new Promise((resolve,reject)=>{
    if(!navigator.geolocation){reject(new Error("This browser does not support location access"));return;}
    navigator.geolocation.getCurrentPosition(
      position=>resolve({latitude:position.coords.latitude,longitude:position.coords.longitude}),
      error=>reject(new Error(error.code===1?"Location permission is required to check in":error.code===3?"Location request timed out. Try again":"Could not get your location")),
      {enableHighAccuracy:true,timeout:15000,maximumAge:0}
    );
  });
}
async function loadMyAttendance(page=state.page){
  state.myAttendanceError="";
  try{const data=await api("/api/attendance/my");state.myAttendance={...data,loadedPage:page};}
  catch(error){state.myAttendance={visits:[],leaves:[],loadedPage:page};state.myAttendanceError=error.message;}
  if(state.page===page)render();
}
async function submitAttendanceCheckIn(){
  const button=$("#attendanceCheckIn"),message=$("#attendanceActionMessage");
  if(button)button.disabled=true;
  if(message)message.textContent="Getting your location…";
  try{
    const location=await attendanceLocation();
    await api("/api/attendance/check-in",{method:"POST",body:JSON.stringify({...location,device_id:attendanceDeviceId()})});
    toast("Checked in");
    await loadMyAttendance("attendance-check");
  }catch(error){if(message)message.textContent=error.message;toast(error.message);if(button)button.disabled=false;}
}
async function submitAttendanceCheckOut(){
  const button=$("#attendanceCheckOut");if(button)button.disabled=true;
  try{await api("/api/attendance/check-out",{method:"POST",body:"{}"});toast("Checked out");await loadMyAttendance("attendance-check");}
  catch(error){toast(error.message);if(button)button.disabled=false;}
}
function deliveryNotesKey(){return `izm-homa-delivery-notes-${state.user?.employee_id||state.user?.username||"delivery"}`;}
function calculatorKey(key){const d=$("#calculatorDisplay");if(!d)return;let v=d.value||"";if(key==="C"){d.value="";return;}if(key==="⌫"){d.value=v.slice(0,-1);return;}if(key==="="){try{d.value=String(calculateExpression(v));}catch{d.value="Error";}return;}if(key==="%"){const m=v.match(/(\d*\.?\d+)$/);if(m){d.value=v.slice(0,-m[0].length)+String(Number(m[0])/100);}return;}if(key==="÷")key="/";if(key==="×")key="*";if(key==="−")key="-";if(key==="%")key="%";if(v==="Error")v="";d.value=v+key;}
function calculateExpression(input){const s=String(input).replace(/\s/g,"");if(!s||!/^[0-9.+*/%()\-]+$/.test(s))throw Error("Invalid");let i=0;function expr(){let n=term();while(s[i]==="+"||s[i]==="-"){const op=s[i++],r=term();n=op==="+"?n+r:n-r;}return n;}function term(){let n=factor();while(s[i]==="*"||s[i]==="/"||s[i]==="%"){const op=s[i++],r=factor();if((op==="/"||op==="%")&&r===0)throw Error("Zero");n=op==="*"?n*r:op==="/"?n/r:n%r;}return n;}function factor(){if(s[i]==="+"){i++;return factor();}if(s[i]==="-"){i++;return -factor();}if(s[i]==="("){i++;const n=expr();if(s[i++]!==")")throw Error("Paren");return n;}const m=s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)/);if(!m)throw Error("Number");i+=m[0].length;return Number(m[0]);}const result=expr();if(i!==s.length||!Number.isFinite(result))throw Error("Invalid");return Math.round((result+Number.EPSILON)*100000000)/100000000;}
async function loadDeliveryStock(){try{const dt=$("#factoryStockDate")?.value||today();const r=await api(`/api/delivery-stock?date=${encodeURIComponent(dt)}`);const rows=(r.items||[]).map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(x.unit||"")}</td><td>${num(x.qty_taken)}</td><td>${num(x.qty_sold)}</td><td>${num(x.r_qty)}</td><td>${num(x.g_qty)}</td><td>${num(x.qty_used)}</td><td><b>${num(x.qty_left)}</b></td></tr>`);if($("#factoryStockTable"))$("#factoryStockTable").innerHTML=table(["Item","Unit",`Taken (${displayDate(r.date||dt)})`,"Sold Qty","R-Qty","G-Qty","Used (Net Qty)","Remaining"],rows);}catch(e){if($("#factoryStockTable"))$("#factoryStockTable").innerHTML=`<p class="error">${esc(e.message)}</p>`;}}
async function saveFactoryStock(){const item_id=Number($("#factoryStockItem")?.value),qty_taken=Number($("#factoryStockQty")?.value),stock_date=$("#factoryStockDate")?.value||today();const item=state.items.find(i=>Number(i.id)===item_id);try{await api("/api/delivery-stock",{method:"POST",body:JSON.stringify({item_id,qty_taken,stock_date})});await loadDeliveryStock();await loadStockSummaryInto("dsHistoryTable","dsHistoryTabs","dsHistMonth","dsHistFrom","dsHistTo",null,false);toast("Factory stock saved");showChangeAlert("FACTORY STOCK UPDATED",`Saved ${qty_taken} units of ${item?.name||"item"} for ${displayDate(stock_date)}.`);}catch(e){toast(e.message);}}
async function loadStockSummaryInto(tableId,tabsId,monthId,fromId,toId,empId,showStaffCol){
  const host=$("#"+tableId);if(!host)return;
  const params=new URLSearchParams();
  const m=$("#"+monthId)?.value||"", f=$("#"+fromId)?.value||"", t=$("#"+toId)?.value||"";
  const eId=empId?($("#"+empId)?.value||""):"";
  if(m && !f && !t) params.set("month",m);
  if(f) params.set("from",f);
  if(t) params.set("to",t);
  if(eId) params.set("employee_id",eId);
  try{
    const res=await api(`/api/delivery-stock/summary?${params.toString()}`);
    state.stockSummary=res;
    renderStockSummaryTable(tableId,tabsId,showStaffCol);
  }catch(err){host.innerHTML=`<p class="error">${esc(err.message)}</p>`;}
}
function renderStockSummaryTable(tableId,tabsId,showStaffCol){
  const host=$("#"+tableId), res=state.stockSummary;if(!host||!res)return;
  const activeTab=$(`#${tabsId} button.active`)?.dataset.dsTab||"daily";
  if(activeTab==="monthly"){
    const rows=(res.monthSummary||[]).map(x=>`<tr><td><b>${esc(x.month)}</b></td><td>${num(x.days_count)}</td><td>${num(x.entries)}</td><td><b>${num(x.total_taken)}</b></td><td>${num(x.total_sold)}</td><td>${num(x.total_r_qty)}</td><td>${num(x.total_g_qty)}</td><td>${num(x.total_used)}</td><td><b>${num(x.total_left)}</b></td></tr>`);
    host.innerHTML=table(["Month","Active Days","Entries","Total Taken","Sold Qty","R-Qty","G-Qty","Net Used","Remaining"],rows);
  } else if(activeTab==="month-items"){
    const rows=(res.monthItemSummary||[]).map(x=>`<tr><td><b>${esc(x.month)}</b></td><td><b>${esc(x.item_name)}</b></td><td>${esc(x.unit||"")}</td><td><b>${num(x.total_taken)}</b></td><td>${num(x.total_sold)}</td><td>${num(x.total_r_qty)}</td><td>${num(x.total_g_qty)}</td><td>${num(x.total_used)}</td><td><b>${num(x.total_left)}</b></td></tr>`);
    host.innerHTML=table(["Month","Item","Unit","Total Taken","Sold Qty","R-Qty","G-Qty","Net Used","Remaining"],rows);
  } else if(activeTab==="dates"){
    const rows=(res.dateSummary||[]).map(x=>`<tr><td><b>${esc(displayDate(x.stock_date))}</b></td><td>${num(x.staff_count)}</td><td>${num(x.entries)}</td><td><b>${num(x.total_taken)}</b></td><td>${num(x.total_sold)}</td><td>${num(x.total_r_qty)}</td><td>${num(x.total_g_qty)}</td><td>${num(x.total_used)}</td><td><b>${num(x.total_left)}</b></td></tr>`);
    host.innerHTML=table(["Date","Staff Count","Items","Total Taken","Sold Qty","R-Qty","G-Qty","Net Used","Remaining"],rows);
  } else {
    const rows=(res.dailyRows||[]).map(x=>`<tr><td>${esc(displayDate(x.stock_date))}</td>${showStaffCol?`<td>${esc(x.employee_name||"—")}</td>`:""}<td><b>${esc(x.item_name)}</b></td><td>${esc(x.unit||"")}</td><td><b>${num(x.qty_taken)}</b></td><td>${num(x.qty_sold)}</td><td>${num(x.r_qty)}</td><td>${num(x.g_qty)}</td><td>${num(x.qty_used)}</td><td><b>${num(x.qty_left)}</b></td></tr>`);
    const head=["Date",...(showStaffCol?["Delivery Person"]:[]),"Item","Unit","Qty Taken","Sold Qty","R-Qty","G-Qty","Net Used","Remaining"];
    host.innerHTML=table(head,rows);
  }
}
function printStockSummaryReport(){
  const res=state.stockSummary;if(!res){toast("Load data first");return;}
  const w=window.open("","_blank","width=1000,height=800");if(!w){toast("Allow pop-ups to print");return;}
  w.document.write(`<!doctype html><html><head><title>Factory Stock Taken Report</title><style>body{font:12px Arial;color:#183331;padding:20px}h1,h2{color:#0B4D4A}table{border-collapse:collapse;width:100%;margin-bottom:20px}th,td{border:1px solid #ccc;padding:6px;text-align:left}th{background:#e7f1ef}@media print{button{display:none}}</style></head><body><h1>IZM HOMA — Factory Stock Taken Report</h1><button onclick="window.print()">Print / Save PDF</button>
  <h2>Month-wise Summary</h2><table><thead><tr><th>Month</th><th>Days</th><th>Total Taken</th><th>Sold</th><th>R-Qty</th><th>G-Qty</th><th>Net Used</th><th>Remaining</th></tr></thead><tbody>${(res.monthSummary||[]).map(x=>`<tr><td>${esc(x.month)}</td><td>${num(x.days_count)}</td><td>${num(x.total_taken)}</td><td>${num(x.total_sold)}</td><td>${num(x.total_r_qty)}</td><td>${num(x.total_g_qty)}</td><td>${num(x.total_used)}</td><td>${num(x.total_left)}</td></tr>`).join("")}</tbody></table>
  <h2>All Date-wise Details</h2><table><thead><tr><th>Date</th><th>Delivery Person</th><th>Item</th><th>Unit</th><th>Taken</th><th>Sold</th><th>R-Qty</th><th>G-Qty</th><th>Net Used</th><th>Remaining</th></tr></thead><tbody>${(res.dailyRows||[]).map(x=>`<tr><td>${esc(displayDate(x.stock_date))}</td><td>${esc(x.employee_name||"—")}</td><td>${esc(x.item_name)}</td><td>${esc(x.unit||"")}</td><td>${num(x.qty_taken)}</td><td>${num(x.qty_sold)}</td><td>${num(x.r_qty)}</td><td>${num(x.g_qty)}</td><td>${num(x.qty_used)}</td><td>${num(x.qty_left)}</td></tr>`).join("")}</tbody></table></body></html>`);
  w.document.close();
}
function deliveryTable(){
  return table(["Challan","Invoice","Customer","Amount","Status",""],state.deliveries.map(d=>`<tr><td>${esc(d.challan_no)}</td><td><b>${esc(d.invoice_no)}</b></td><td>${esc(d.customer_name||"Direct Customer")}</td><td>${money(d.grand_total)}</td><td><span class="badge">${esc(d.status)}</span></td><td><button class="link-btn" data-print-d="${d.bill_id}">Print / PDF</button></td></tr>`));
}

function stockPage(){
  const low=state.items.filter(i=>Number(i.stock_qty)<=Number(i.reorder_level));
  const deliveryEmps=state.employees.filter(e=>e.active!==0);
  return `<div class="pagehead"><div><h2>Manage Stock</h2><p class="muted">Physical stock is reduced by Qty. R-Qty and G-Qty are included in physical movement but excluded from chargeable Net Qty.</p></div></div>
  <div class="stats">${card("ITEMS",state.items.filter(i=>i.active).length,"Active items","green")}${card("LOW STOCK",low.length,"Needs attention",low.length?"warn":"green")}${card("STOCK MOVEMENTS","Live","Bills + adjustments","green")}${card("GST","Per item","Editable","green")}</div>
  <div class="form"><div class="grid"><div class="field"><label>Item<select id="adjItem">${state.items.filter(i=>i.active).map(i=>`<option value="${i.id}">${esc(i.name)}</option>`).join("")}</select></label></div><div class="field"><label>Adjustment Qty<input id="adjQty" type="number" step="0.01" placeholder="Use + to add, - to reduce"></label></div><div class="field full"><label>Reason / Note<input id="adjNote" placeholder="Purchase, damage, correction, opening stock..."></label></div></div><div class="actions"><button class="primary small-btn" id="adjustStock">Save Stock Adjustment</button></div></div>
  ${table(["Item","Unit","MRP","GST %","Stock","Reorder","Update"],state.items.filter(i=>i.active).map(i=>`<tr><td><b>${esc(i.name)}</b></td><td>${esc(i.unit||"")}</td><td>${money(i.mrp)}</td><td><input class="stock-gst-input" data-stock-gst="${i.id}" type="number" min="0" step="0.01" value="${Number(i.gst_rate||0)}"></td><td>${num(i.stock_qty)}</td><td>${num(i.reorder_level)}</td><td><button class="link-btn" data-save-stock-gst="${i.id}">Save GST</button></td></tr>`))}
  <section class="factory-stock-panel"><h3>📦 Delivery Team — Factory Stock Taken (Month-wise & All Date-wise)</h3><p class="muted">View all factory stock taken by delivery staff across months and individual dates, compared against net sales.</p>
  <div class="stock-history-filters"><label>Delivery Person<select id="ownerDsEmp"><option value="">All Staff</option>${deliveryEmps.map(e=>`<option value="${e.id}">${esc(e.name)}</option>`).join("")}</select></label><label>Month<input id="ownerDsMonth" type="month" value="${today().slice(0,7)}"></label><label>From<input id="ownerDsFrom" type="date"></label><label>To<input id="ownerDsTo" type="date" value="${today()}"></label><button type="button" class="primary small-btn" id="ownerDsLoadBtn">Load Data</button><button type="button" class="secondary small-btn" id="ownerDsPrintBtn">🖨 Print Report</button></div>
  <div class="stock-history-tabs" id="ownerDsTabs"><button type="button" class="active" data-ds-tab="daily">All Date-wise Data</button><button type="button" data-ds-tab="dates">Date-wise Totals</button><button type="button" data-ds-tab="monthly">Month-wise Summary</button><button type="button" data-ds-tab="month-items">Month + Item Breakdown</button></div>
  <div id="ownerDsTable"><p class="muted">Loading factory stock taken history…</p></div></section>`;
}

function paymentsPage(){
  return `<div class="pagehead"><div><h2>Payments</h2><p class="muted">Payment ledger, payment methods, references and bill status. Edit saves changes to the invoice payment record.</p></div></div><div class="date-range-filter"><label>From<input id="paymentsFrom" type="date"></label><label>To<input id="paymentsTo" type="date" value="${today()}"></label><button class="secondary" id="applyPaymentDates">Apply Dates</button><button class="primary small-btn" id="printPayments">Print Filtered Payments</button></div><div class="section-head"><div><h3>Payment Ledger</h3></div></div><div id="paymentsTable">${paymentLedgerRows()}</div>`;
}
function printFilteredPayments(){const from=$("#paymentsFrom")?.value||"",to=$("#paymentsTo")?.value||"";const rows=state.bills.filter(b=>{const d=String(b.payment_date||b.invoice_date||"").slice(0,10);return(!from||d>=from)&&(!to||d<=to);});const html=`<!doctype html><html><head><title>IZM HOMA Payments</title><style>body{font:12px Arial;color:#183331;padding:20px}h1{color:#0B4D4A}p{color:#555}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:7px;text-align:left}th{background:#e7f1ef}@media print{button{display:none}}</style></head><body><h1>IZM HOMA — Payment Ledger</h1><p>Payment date filter: ${from||"Any date"} to ${to||"Any date"} · ${rows.length} records</p><table><thead><tr><th>Invoice</th><th>Batch</th><th>Store / Customer</th><th>Area</th><th>City</th><th>Bill Date</th><th>Payment Date</th><th>Amount</th><th>Mode</th><th>Reference</th><th>Status</th></tr></thead><tbody>${rows.map(b=>`<tr><td>${esc(b.invoice_no)}</td><td>${esc(b.batch_no||"—")}</td><td>${esc(b.store_name||b.customer_name||"Individual")}</td><td>${esc(b.area||"—")}</td><td>${esc(b.city||"—")}</td><td>${esc(displayDate(b.invoice_date))}</td><td>${esc(displayDate(b.payment_date||b.invoice_date))}</td><td>${money(b.grand_total)}</td><td>${esc(b.payment_mode||"—")}</td><td>${esc(b.reference_no||"—")}</td><td>${esc(b.status||"")}</td></tr>`).join("")}</tbody></table><script>window.onload=()=>window.print()<\/script></body></html>`;const w=window.open("","_blank","width=1100,height=800");if(!w){toast("Allow pop-ups to print payments");return;}w.document.write(html);w.document.close();}
function paymentLedgerRows(){const from=$("#paymentsFrom")?.value||"",to=$("#paymentsTo")?.value||"";const rows=state.bills.filter(b=>{const d=String(b.payment_date||b.invoice_date||"").slice(0,10);return(!from||d>=from)&&(!to||d<=to);}).map(b=>`<tr><td><b>${esc(b.invoice_no)}</b></td><td>${esc(b.batch_no||"—")}</td><td>${esc(b.store_name||b.customer_name||"Individual")}</td><td>${esc(b.area||"—")}</td><td>${esc(b.city||"—")}</td><td>${esc(displayDate(b.invoice_date))}</td><td>${esc(displayDate(b.payment_date||b.invoice_date))}</td><td>${money(b.grand_total)}</td><td>${esc(b.payment_mode||"—")}</td><td>${esc(b.reference_no||"—")}</td><td>${esc(b.status||"")}</td><td><button class="link-btn" data-edit-payment="${b.id}">Edit / Save</button></td></tr>`);return table(["Invoice","Batch No.","Customer / Store","Area","City","Bill Date","Payment Date","Amount","Mode","Reference","Status",""],rows);}

function productionByItemChart(rows){
  if(!rows.length)return '<p class="muted">No production slots for this period.</p>';
  const colorFor=name=>{const n=String(name||'').toLowerCase();let hash=0;for(let i=0;i<n.length;i++)hash=(hash*31+n.charCodeAt(i))>>>0;return `hsl(${hash%360} 58% 43%)`;};
  const names=[...new Set(rows.map(x=>`${x.item_name||'Item'}${x.unit?` · ${x.unit}`:''}`))].sort((a,b)=>a.localeCompare(b));
  const days=[...new Set(rows.map(x=>x.date))].sort();
  const max=Math.max(1,...days.map(day=>rows.filter(x=>x.date===day).reduce((sum,x)=>sum+Number(x.quantity||0),0)));
  return `<div class="production-legend">${names.map((n,i)=>`<span><i style="background:${colorFor(n)}"></i>${esc(n)}</span>`).join('')}</div><div class="production-chart-days">${days.map(day=>{const dayRows=rows.filter(x=>x.date===day);const total=dayRows.reduce((sum,x)=>sum+Number(x.quantity||0),0);return `<div class="production-day" title="${esc(day)} · Total ${num(total)}"><div class="production-stack" style="height:150px">${dayRows.map(x=>{const name=`${x.item_name||'Item'}${x.unit?` · ${x.unit}`:''}`;const idx=names.indexOf(name);const q=Number(x.quantity||0);return `<i title="${esc(name)}: ${num(q)}" style="height:${Math.max(1,q/max*100)}%;background:${colorFor(name)}"></i>`}).join('')}</div><b>${num(total)}</b><small>${esc(day.slice(5))}</small></div>`}).join('')}</div>`;
}
function paymentModeColor(i){return `hsl(${(168+i*67)%360} 55% ${i%2?"43%":"36%"})`; }
function reportsPage(){
  const r=state.reportData||{summary:{sales:0,bills:0,paid:0,expenses:0},topItems:[],paymentModes:[],dailySales:[],monthlySales:[],storeSales:[],expenseCategories:[],productionDaily:[],productionItems:[],batchOptions:[],itemOptions:[]};
  const sum=r.summary||{};const maxDaily=Math.max(1,...(r.dailySales||[]).map(x=>Number(x.sales||0)));const maxQty=Math.max(1,...(r.dailySales||[]).map(x=>Number(x.netqty||0)));const maxRG=Math.max(1,...(r.dailySales||[]).flatMap(x=>[Number(x.rqty||0),Number(x.gqty||0)]));const maxItem=Math.max(1,...(r.topItems||[]).map(x=>Number(x.amount||0)));const maxMonth=Math.max(1,...(r.monthlySales||[]).map(x=>Number(x.sales||0)));const maxStore=Math.max(1,...(r.storeSales||[]).map(x=>Number(x.sales||0)));const maxExp=Math.max(1,...(r.expenseCategories||[]).map(x=>Number(x.amount||0)));const maxProd=Math.max(1,...(r.productionDaily||[]).map(x=>Number(x.quantity||0)));const maxProdItem=Math.max(1,...(r.productionItems||[]).map(x=>Number(x.quantity||0)));
  const barRows=(arr,key,max,fmt='num')=>arr.map(x=>`<div class="hbar-row"><span>${esc(x.label||x.date||x.item_name||'')}</span><div class="hbar-track"><i style="width:${Math.min(100,Number(x[key]||0)/max*100)}%"></i></div><b>${fmt==='money'?money(x[key]):num(x[key])}</b></div>`).join('')||'<p class="muted">No data for this period.</p>';
  const clusters=(arr,main,maxMain,keyLabel)=>arr.map(x=>`<div class="chart-bar-wrap multi-bar-wrap" title="${esc(x.date)} · ${keyLabel} ${num(x[main])}"><div class="bar-cluster"><i class="chart-bar" style="height:${Math.max(2,Number(x[main]||0)/maxMain*100)}%"></i></div><small>${esc(String(x.date||'').slice(8))}</small></div>`).join('')||'<p class="muted">No data for this period.</p>';
  return `<div class="pagehead"><div><h2>Reports & Analytics</h2><p class="muted">Sales, returns/gifts, payment mix, customer performance and factory production.</p></div><button class="secondary" onclick="window.print()">Print Dashboard</button></div>
  <div class="stats">${card("TOTAL SALES",money(sum.sales),"Paid invoices in selected period","green")}${card("BILLS",sum.bills||0,"Non-cancelled invoices in selected period","green")}${card("PAYMENTS RECEIVED",money(sum.paid),"Payment ledger in selected period","green")}${card("EXPENSES",money(sum.expenses),"Recorded expenses in selected period","warn")}</div>
  <div class="report-filters"><label>Batch / Customer<select id="reportBatchFilter"><option value="">All locations · Overall</option>${(r.batchOptions||[]).map(x=>`<option value="${esc(x.value)}" ${r.selectedBatch===x.value?"selected":""}>${esc(x.label)}</option>`).join("")}</select></label><label>From<input id="reportFromFilter" type="date" value="${esc(r.fromDate||'')}"></label><label>To<input id="reportToFilter" type="date" value="${esc(r.toDate||'')}"></label><button class="secondary" id="applyReportFilters">Apply Filters</button></div>
  <div class="report-grid">
  <section class="report-card"><h3>Daily Quantity Sold · Selected Period</h3><div class="chart-bars multi-bars">${clusters(r.dailySales||[],'netqty',maxQty,'Net Qty Sold')}</div><div class="chart-key"><span><i></i>Net Quantity Sold</span></div></section>
  <section class="report-card"><h3>Daily Sales · Selected Period</h3><div class="chart-bars multi-bars">${clusters(r.dailySales||[],'sales',maxDaily,'Sales ₹')}</div><div class="chart-key"><span><i></i>Sales ₹</span></div></section>
  <section class="report-card"><h3>Daily R-Qty & G-Qty · Selected Period</h3><div class="chart-bars multi-bars">${(r.dailySales||[]).map(x=>`<div class="chart-bar-wrap multi-bar-wrap" title="${esc(x.date)} · R-Qty ${num(x.rqty)} · G-Qty ${num(x.gqty)}"><div class="bar-cluster"><i class="chart-bar r-bar" style="height:${Math.max(2,Number(x.rqty||0)/maxRG*100)}%"></i><i class="chart-bar g-bar" style="height:${Math.max(2,Number(x.gqty||0)/maxRG*100)}%"></i></div><small>${esc(String(x.date||'').slice(8))}</small></div>`).join('')||'<p class="muted">No returns/gifts in this period.</p>'}</div><div class="chart-key"><span><i class="key-r"></i>Replacement Qty</span><span><i class="key-g"></i>Gift Qty</span></div></section>
  <section class="report-card"><h3>Production by Day · All Items</h3><div class="horizontal-chart">${barRows((r.productionDaily||[]).map(x=>({...x,label:x.date})), 'quantity', maxProd)}</div></section>
  <section class="report-card"><h3>Production by Day · All Items · Selected Period</h3><p class="muted">All items and units are shown for the common From–To dates above.</p><div class="production-multi-chart">${productionByItemChart(r.productionItems||[])}</div></section>
  <section class="report-card"><h3>Payment Mode Mix · Selected Period</h3><div class="donut-layout"><div class="donut-chart" style="background:conic-gradient(${(r.paymentModes||[]).length?r.paymentModes.map((x,i)=>`${paymentModeColor(i)} ${i===0?0:(r.paymentModes.slice(0,i).reduce((a,z)=>a+Number(z.amount||0),0)/Math.max(1,sum.paid))*100}% ${(r.paymentModes.slice(0,i+1).reduce((a,z)=>a+Number(z.amount||0),0)/Math.max(1,sum.paid))*100}%`).join(', '):'#D4E8E6 0 100%'})"></div><div class="chart-legend">${(r.paymentModes||[]).map((x,i)=>`<div><i style="background:${paymentModeColor(i)}"></i><span>${esc(x.mode)} · ${x.count} txns</span><b>${money(x.amount)}</b></div>`).join('')||'<p class="muted">No payment data yet.</p>'}</div></div></section>
  <section class="report-card"><h3>Top Items by Sales</h3><div class="horizontal-chart">${barRows(r.topItems||[],'amount',maxItem,'money')}</div></section>
  <section class="report-card"><h3>Store / Customer Sales · Batch No.</h3><div class="horizontal-chart">${(r.storeSales||[]).map(x=>`<div class="hbar-row"><span>${esc(x.name)} <small>(${esc(x.batch_no||'—')})</small></span><div class="hbar-track"><i style="width:${Number(x.sales||0)/maxStore*100}%"></i></div><b>${money(x.sales)}</b></div>`).join('')||'<p class="muted">No store/customer sales for this period.</p>'}</div></section>
  <section class="report-card"><h3>Expenses by Category</h3><div class="horizontal-chart">${barRows(r.expenseCategories||[],'amount',maxExp,'money')}</div></section>
  <section class="report-card"><h3>Monthly Sales Trend · All Time (not affected by filters)</h3><div class="horizontal-chart">${(r.monthlySales||[]).map(x=>`<div class="hbar-row"><span>${esc(x.month)}</span><div class="hbar-track"><i style="width:${Number(x.sales||0)/maxMonth*100}%"></i></div><b>${money(x.sales)}</b></div>`).join('')||'<p class="muted">No monthly sales data yet.</p>'}</div></section>
  <section class="report-card"><h3>Factory Stock Taken · Month-wise</h3><div class="horizontal-chart">${(r.factoryStockMonthly||[]).map(x=>`<div class="hbar-row"><span>${esc(x.month)} <small>(${num(x.days_count)} days)</small></span><div class="hbar-track"><i style="width:${Math.min(100,Number(x.total_taken||0)/Math.max(1,...(r.factoryStockMonthly||[]).map(z=>Number(z.total_taken||0)))*100)}%"></i></div><b>${num(x.total_taken)}</b></div>`).join('')||'<p class="muted">No factory stock taken recorded yet.</p>'}</div></section></div>
  <div class="section-head"><div><h3>Factory Stock Taken · Date-wise (Selected Period)</h3><p class="muted">Quantities taken by delivery staff per date.</p></div></div>${table(["Date","Delivery Person","Item","Unit","Qty Taken"],(r.factoryStockDaily||[]).map(x=>`<tr><td>${esc(displayDate(x.stock_date))}</td><td>${esc(x.employee_name||'—')}</td><td><b>${esc(x.item_name)}</b></td><td>${esc(x.unit||'')}</td><td><b>${num(x.qty_taken)}</b></td></tr>`))}
  <div class="section-head"><div><h3>Invoice Register</h3><p class="muted">Filter by invoice, store, customer or date.</p></div></div>${table(["Invoice","Batch No.","Customer / Store","Area","City","Date","Amount","Status"],state.bills.map(b=>`<tr><td>${esc(b.invoice_no)}</td><td>${esc(b.batch_no||'—')}</td><td>${esc(b.store_name||b.customer_name||'Individual')}</td><td>${esc(b.area||'')}</td><td>${esc(b.city||'')}</td><td>${esc(displayDate(b.invoice_date))}</td><td>${money(b.grand_total)}</td><td>${esc(b.status||'')}</td></tr>`))}`;
}
async function loadReports(force=false){if(state.reportData&&!force)return;try{const params=new URLSearchParams({batch:$('#reportBatchFilter')?.value||'',from:$('#reportFromFilter')?.value||'',to:$('#reportToFilter')?.value||''});state.reportData=await api(`/api/reports/summary?${params.toString()}`);if(state.page==='reports'){const y=window.scrollY;render();window.scrollTo(0,y);}}catch(e){toast(e.message);}}

function expensePage(){
  return `<div class="pagehead"><div><h2>Expenses</h2><p class="muted">Operational expense register with add, edit and delete.</p></div><button class="primary small-btn" id="newExpense">＋ Add Expense</button></div><div id="expenseEditor"></div><div class="date-range-filter"><label>From<input id="expenseFrom" type="date"></label><label>To<input id="expenseTo" type="date" value="${today()}"></label><button class="secondary" id="applyExpenseDates">Apply Dates</button></div><div id="expenseTable">${table(["Date","Expense","Category","Amount","Expense By","Paid To","Mode","Status","Notes",""],state.expenses.map(e=>`<tr><td>${esc(displayDate(e.expense_date))}</td><td><b>${esc(e.title)}</b></td><td>${esc(e.category||"")}</td><td>${money(e.amount)}</td><td>${esc(e.expense_by||"—")}</td><td>${esc(e.paid_to||"—")}</td><td>${esc(e.payment_mode||"—")}</td><td>${esc(e.payment_status||"Paid")}</td><td>${esc(e.notes||"")}</td><td><button class="link-btn" data-edit-x="${e.id}">Edit</button> <button class="link-btn danger" data-del-x="${e.id}">Delete</button></td></tr>`))}</div>`;
}
function attendanceLocalDateTime(date){
  const d=date||new Date(),local=new Date(d.getTime()-d.getTimezoneOffset()*60000);
  return local.toISOString().slice(0,16);
}
function attendanceIso(value){return new Date(value).toISOString();}
function attendanceMonthBounds(month){
  const [year,monthNo]=month.split("-").map(Number);
  return {from:attendanceLocalDateTime(new Date(year,monthNo-1,1,0,0)),to:attendanceLocalDateTime(new Date(year,monthNo,0,23,59,59))};
}
function attendanceDays(from,to){
  const result=[];
  if(!from||!to||from>to)return result;
  const start=new Date(`${from}T12:00:00`),end=new Date(`${to}T12:00:00`);
  while(start<=end){result.push(`${start.getFullYear()}-${String(start.getMonth()+1).padStart(2,"0")}-${String(start.getDate()).padStart(2,"0")}`);start.setDate(start.getDate()+1);}
  return result;
}
function attendanceDayEntries(employeeId,date,visits){
  const start=new Date(`${date}T00:00:00`).getTime(),end=start+86400000;
  return visits.filter(row=>Number(row.employee_id)===Number(employeeId)&&new Date(row.check_in_at).getTime()<end&&new Date(row.check_out_at||Date.now()).getTime()>start);
}
function attendanceDayHours(entries,date){
  const start=new Date(`${date}T00:00:00`).getTime(),end=start+86400000;
  return entries.reduce((sum,row)=>{
    const visitStart=Math.max(start,new Date(row.check_in_at).getTime());
    const visitEnd=Math.min(end,new Date(row.check_out_at||Date.now()).getTime());
    return sum+Math.max(0,visitEnd-visitStart)/3600000;
  },0);
}
function attendanceDayLeaves(employeeId,date,leaves){
  return leaves.filter(leave=>Number(leave.employee_id)===Number(employeeId)&&leave.from_date<=date&&leave.to_date>=date);
}
function buildAttendanceSummaries(data,from,to){
  const days=attendanceDays(from.slice(0,10),to.slice(0,10)).filter(date=>date<=today());
  const fromMs=new Date(from).getTime(),toMs=new Date(to).getTime();
  return (data.employees||[]).filter(employee=>!state.attendanceAdminEmployee||String(employee.id)===String(state.attendanceAdminEmployee)).map(employee=>{
    const visits=(data.visits||[]).filter(row=>Number(row.employee_id)===Number(employee.id));
    const leaves=(data.leaves||[]).filter(row=>Number(row.employee_id)===Number(employee.id));
    const hours=visits.reduce((sum,row)=>{
      const start=Math.max(fromMs,new Date(row.check_in_at).getTime());
      const end=Math.min(toMs,new Date(row.check_out_at||Date.now()).getTime());
      return sum+Math.max(0,end-start)/3600000;
    },0);
    const visitsStarted=visits.filter(row=>new Date(row.check_in_at).getTime()>=fromMs&&new Date(row.check_in_at).getTime()<=toMs).length;
    const absences=days.filter(date=>attendanceDayEntries(employee.id,date,visits).length===0).map(date=>{
      const reasons=attendanceDayLeaves(employee.id,date,leaves).map(leave=>`${leave.status}: ${leave.reason}`).join(" | ");
      return {date,reason:reasons||"No reason recorded"};
    });
    return {employee,hours,visitsStarted,absences,leaves};
  });
}
function attendanceAdminPage(){
  const defaultFrom=attendanceLocalDateTime(new Date(new Date().getFullYear(),new Date().getMonth(),1,0,0));
  const filters=state.attendanceAdminFilters||{from:defaultFrom,to:attendanceLocalDateTime()};
  const data=state.attendanceAdminData;
  const summaries=data?buildAttendanceSummaries(data,filters.from,filters.to):[];
  const dashboardRows=summaries.map(summary=>`<tr><td><b>${esc(summary.employee.name)}</b></td><td>${summary.hours.toFixed(2)}</td><td>${summary.visitsStarted}</td><td>${summary.absences.length?`<details><summary>${summary.absences.length} day(s)</summary>${summary.absences.map(day=>`<div>${esc(displayDate(day.date))}: ${esc(day.reason)}</div>`).join("")}</details>`:"None"}</td></tr>`);
  const leaveRows=(data?.leaves||[]).map(leave=>`<tr><td><b>${esc(leave.employee_name)}</b></td><td>${esc(displayDate(leave.from_date))} – ${esc(displayDate(leave.to_date))}</td><td>${esc(leave.reason)}</td><td><span class="badge ${leave.status==="Approved"?"ok":leave.status==="Requested"?"warn":""}">${esc(leave.status)}</span></td><td>${esc(displayDateTime(leave.requested_at))}</td><td>${leave.status==="Requested"?`<button class="link-btn" data-review-leave="${leave.id}" data-leave-status="Approved">Approve</button> <button class="link-btn danger" data-review-leave="${leave.id}" data-leave-status="Rejected">Reject</button>`:esc(leave.reviewed_by||"—")}</td></tr>`);
  const employees=data?.employees||[];
  const reportEmployee=state.attendanceReportEmployee||String(employees[0]?.id||"");
  const reportMonth=state.attendanceReportMonth||today().slice(0,7);
  const monthData=state.attendanceMonthData;
  const monthVisits=monthData?.visits||[];
  const monthLeaves=monthData?.leaves||[];
  const days=attendanceDays(`${reportMonth}-01`,`${reportMonth}-${String(new Date(Number(reportMonth.slice(0,4)),Number(reportMonth.slice(5,7)),0).getDate()).padStart(2,"0")}`);
  const todayDate=today(),todayInMonth=reportMonth===todayDate.slice(0,7),todayVisits=todayInMonth?attendanceDayEntries(reportEmployee,todayDate,monthVisits):[];
  const todayLeaves=attendanceDayLeaves(reportEmployee,todayDate,monthLeaves);
  const firstTodayVisit=[...todayVisits].sort((a,b)=>a.check_in_at.localeCompare(b.check_in_at))[0];
  const lastTodayCheckout=[...todayVisits].filter(v=>v.check_out_at).sort((a,b)=>b.check_out_at.localeCompare(a.check_out_at))[0];
  const todayRows=[`<tr><td>${esc(displayDate(todayDate))}</td><td>${todayInMonth&&firstTodayVisit?esc(displayDateTime(firstTodayVisit.check_in_at)):"—"}</td><td>${!todayInMonth?"—":todayVisits.some(v=>!v.check_out_at)?"In progress":lastTodayCheckout?esc(displayDateTime(lastTodayCheckout.check_out_at)):"—"}</td><td>${!monthData||!todayInMonth?"—":todayVisits.length?"No":"Yes"}</td><td>${todayInMonth&&todayLeaves.length?todayLeaves.map(x=>`${esc(x.status)}: ${esc(x.reason)}`).join("<br>"):"—"}</td></tr>`];
  const monthRows=days.map(date=>{
    const entries=attendanceDayEntries(reportEmployee,date,monthVisits),leaveEntries=attendanceDayLeaves(reportEmployee,date,monthLeaves);
    const future=date>today(),status=entries.length?"Present":leaveEntries.length?leaveEntries.map(x=>`${x.status}: ${x.reason}`).join(" | "):future?"Upcoming":"Absent";
    return `<tr><td>${esc(displayDate(date))}</td><td>${attendanceDayHours(entries,date).toFixed(2)}</td><td>${entries.length}</td><td>${entries.length?"No":future?"—":"Yes"}</td><td>${esc(status)}</td></tr>`;
  });
  return `<div class="attendance-page"><div class="pagehead"><div><h2>Manage Attendance</h2><p class="muted">Review delivery visits, hours, missed days and leave requests.</p></div><button type="button" class="secondary" id="attendanceExportCsv">Export CSV</button></div>
    <section class="attendance-panel"><h3>Attendance Dashboard</h3><div class="attendance-filters"><label>From<input id="attendanceFrom" type="datetime-local" value="${esc(filters.from)}"></label><label>To<input id="attendanceTo" type="datetime-local" value="${esc(filters.to)}"></label><label>Delivery Boy<select id="attendanceEmployeeFilter"><option value="">All delivery boys</option>${employees.map(e=>`<option value="${e.id}" ${String(state.attendanceAdminEmployee||"")===String(e.id)?"selected":""}>${esc(e.name)}</option>`).join("")}</select></label><button type="button" class="primary small-btn" id="attendanceApplyFilters">Apply Filters</button></div>${state.attendanceAdminError?`<p class="error">${esc(state.attendanceAdminError)}</p>`:""}${data?table(["Delivery Boy","Total Hours","Factory Visits","Days Not Attended + Reason"],dashboardRows):`<p class="muted">Loading attendance…</p>`}</section>
    <section class="attendance-panel"><h3>Leave Requests</h3>${table(["Delivery Boy","Dates","Reason","Status","Requested","Action"],leaveRows)}</section>
    <section class="attendance-panel"><h3>Laborer and Employee Attendance</h3><div class="attendance-filters"><label>Employee<select id="attendanceReportEmployee"><option value="">Select employee</option>${employees.map(e=>`<option value="${e.id}" ${String(reportEmployee)===String(e.id)?"selected":""}>${esc(e.name)}</option>`).join("")}</select></label><label>Month<input id="attendanceReportMonth" type="month" value="${esc(reportMonth)}"></label></div>${state.attendanceMonthError?`<p class="error">${esc(state.attendanceMonthError)}</p>`:""}<h4>Today View</h4>${table(["Date","In Time","Out Time","Absent","Leave Status"],todayRows)}<h4>Monthly Report</h4>${monthData?table(["Date","Hours","Visits","Absent","Leave / Attendance Status"],monthRows):`<p class="muted">Loading monthly report…</p>`}</section></div>`;
}
async function fetchAttendanceAdmin(from,to,employeeId=""){
  const params=new URLSearchParams({from:attendanceIso(from),to:attendanceIso(to),from_date:from.slice(0,10),to_date:to.slice(0,10)});
  if(employeeId)params.set("employee_id",employeeId);
  return api(`/api/attendance/admin?${params.toString()}`);
}
async function loadAttendanceAdmin(){
  const from=$("#attendanceFrom")?.value||"",to=$("#attendanceTo")?.value||"",employee=$("#attendanceEmployeeFilter")?.value||"";
  if(!from||!to||from>to){state.attendanceAdminError="From date-time must be before To date-time.";state.attendanceAdminData=null;state.attendanceAdminLoaded=true;render();return;}
  state.attendanceAdminLoading=true;state.attendanceAdminError="";
  try{
    state.attendanceAdminFilters={from,to};state.attendanceAdminEmployee=employee;
    state.attendanceAdminData=await fetchAttendanceAdmin(from,to,employee);
    state.attendanceAdminLoaded=true;
  }catch(error){state.attendanceAdminError=error.message;state.attendanceAdminLoaded=true;state.attendanceAdminData=null;}
  state.attendanceAdminLoading=false;if(state.page==="attendance")render();
}
async function loadAttendanceMonth(){
  const month=$("#attendanceReportMonth")?.value||today().slice(0,7),employee=$("#attendanceReportEmployee")?.value||"";
  if(!month||!employee){state.attendanceMonthData=null;state.attendanceReportMonth=month;state.attendanceReportEmployee=employee;render();return;}
  state.attendanceReportMonth=month;state.attendanceReportEmployee=employee;state.attendanceMonthLoading=true;state.attendanceMonthError="";
  const bounds=attendanceMonthBounds(month);
  try{state.attendanceMonthData=await fetchAttendanceAdmin(bounds.from,bounds.to,employee);state.attendanceMonthLoaded=true;}
  catch(error){state.attendanceMonthError=error.message;state.attendanceMonthData=null;state.attendanceMonthLoaded=true;}
  state.attendanceMonthLoading=false;if(state.page==="attendance")render();
}
function exportAttendanceCsv(){
  const data=state.attendanceAdminData,filters=state.attendanceAdminFilters;if(!data||!filters){toast("Load attendance data before exporting");return;}
  const summaries=buildAttendanceSummaries(data,filters.from,filters.to),rows=[["Delivery Boy","From","To","Total Hours","Factory Visits","Absent Date","Absence Reason","Leave From","Leave To","Leave Reason","Leave Status"]];
  summaries.forEach(summary=>{
    if(summary.absences.length)summary.absences.forEach(day=>rows.push([summary.employee.name,filters.from,filters.to,summary.hours.toFixed(2),summary.visitsStarted,day.date,day.reason,"","","",""]));
    else rows.push([summary.employee.name,filters.from,filters.to,summary.hours.toFixed(2),summary.visitsStarted,"","","","","",""]);
    summary.leaves.forEach(leave=>rows.push([summary.employee.name,filters.from,filters.to,summary.hours.toFixed(2),summary.visitsStarted,"","",leave.from_date,leave.to_date,leave.reason,leave.status]));
  });
  const csv=rows.map(row=>row.map(value=>{
    const text=String(value??"");
    const safe=/^[\t\r ]*[=+\-@]/.test(text)?`'${text}`:text;
    return `"${safe.replace(/"/g,'""')}"`;
  }).join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob([`\uFEFF${csv}`],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download=`attendance-${today()}.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function reviewAttendanceLeave(id,status){
  try{await api(`/api/attendance/leaves/${id}`,{method:"PUT",body:JSON.stringify({status})});state.attendanceAdminLoaded=false;await loadAttendanceAdmin();toast(`Leave request ${status.toLowerCase()}`);}
  catch(error){toast(error.message);}
}
function expenseForm(e={}){
  return `<div class="form editor compact-editor"><h3>Expense Entry</h3><div class="grid"><div class="field"><label>Expense Title *<input id="xTitle" required value="${esc(e.title||"")}"></label></div><div class="field"><label>Category<input id="xCat" value="${esc(e.category||"General")}" placeholder="Transport, utilities, purchase…"></label></div><div class="field"><label>Amount (₹) *<input id="xAmt" type="number" min="0.01" step="0.01" required value="${Number(e.amount||0)}"></label></div><div class="field"><label>Expense Date<input id="xDate" type="date" value="${esc(e.expense_date||today())}"></label></div><div class="field"><label>Expense By<input id="xBy" value="${esc(e.expense_by||state.user.display_name||state.user.username)}"></label></div><div class="field"><label>Paid To / Vendor<input id="xPaidTo" value="${esc(e.paid_to||"")}"></label></div><div class="field"><label>Payment Mode<select id="xMode">${["Cash","UPI","Bank Transfer","Card","Cheque","Other"].map(v=>`<option ${v===(e.payment_mode||"Cash")?"selected":""}>${v}</option>`).join("")}</select></label></div><div class="field"><label>Payment Status<select id="xStatus">${["Paid","Not Paid","Partially Paid"].map(v=>`<option ${v===(e.payment_status||"Paid")?"selected":""}>${v}</option>`).join("")}</select></label></div><div class="field"><label>Reference / UTR No.<input id="xRef" value="${esc(e.reference_no||"")}"></label></div><div class="field"><label>Receipt / Invoice No.<input id="xReceipt" value="${esc(e.receipt_no||"")}"></label></div><div class="field"><label>Tax / GST Amount<input id="xTax" type="number" min="0" step="0.01" value="${Number(e.tax_amount||0)}"></label></div><div class="field"><label>Approved By<input id="xApproved" value="${esc(e.approved_by||"")}"></label></div><div class="field full"><label>Notes / Business Purpose<textarea id="xNotes">${esc(e.notes||"")}</textarea></label></div></div><div class="actions"><button class="secondary" id="cancelExpense">Cancel</button> <button class="primary small-btn" id="saveExpense" data-id="${e.id||""}">Save Expense</button></div></div>`;
}

function bindSharedNotes(){
  const ta=$("#deliveryNotesText");
  const saveBtn=$("#saveDeliveryNotesBtn");
  const saveNote=async()=>{
    if(!ta)return;
    const status=$("#notesSavedStatus");
    if(status){status.textContent="Saving…";status.className="notes-status-badge";}
    try{
      const r=await api("/api/delivery-notes",{method:"PUT",body:JSON.stringify({note:ta.value})});
      state.deliveryNotes=r.notes||state.deliveryNotes;
      if(status){
        status.textContent=`✓ Saved and shared with owner (${new Date().toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",hour12:true})})`;
        status.className="notes-status-badge saved";
      }
      toast("Delivery note saved and shared with owner");
      showChangeAlert("DELIVERY NOTE SAVED", "Permanent delivery note updated.");
    }catch(e){
      if(status){
        status.textContent="Save failed: "+e.message;
        status.className="notes-status-badge error-badge";
      }
      toast(e.message);
    }
  };
  if(ta){
    let timer=null;
    ta.addEventListener("input",()=>{
      const status=$("#notesSavedStatus");
      if(status){status.textContent="Saving…";status.className="notes-status-badge";}
      clearTimeout(timer);
      timer=setTimeout(saveNote,700);
    });
    saveBtn?.addEventListener("click",saveNote);
    $("#clearDeliveryNotes")?.addEventListener("click",()=>{
      ta.value="";
      saveNote();
    });
  }
}
function deliverySupermarketsPage(){
  const assignedStores = (state.stores || []).filter(s => s.active !== 0);
  const rows = assignedStores.map(s => {
    const code = esc(s.code_no || ('S' + String(s.id).padStart(4, '0')));
    const batch = esc(s.batch_no || '—');
    const nameBox = `<span class="supermarket-name-box">${esc(s.name)}</span>`;
    const loc = `${esc(s.area || '')}${s.city ? ` / ${esc(s.city)}` : ''}`;
    const phone = s.phone ? `<a href="tel:${esc(s.phone)}" class="contact-phone-btn" title="Call">📞 ${esc(s.phone)}</a>` : '';
    const cleanPhone = String(s.whatsapp_no || s.phone || '').replace(/\D/g, '');
    const wa = cleanPhone ? `<a href="https://wa.me/91${esc(cleanPhone)}" target="_blank" class="contact-wa-btn" title="WhatsApp Chat">💬 WhatsApp</a>` : '';
    const contactLinks = `<div class="contact-links">${phone}${wa}</div>`;
    const action = `<button type="button" class="link-btn" data-edit-delivery-store="${s.id}">Edit</button> <button type="button" class="primary small-btn" data-bill-store="${s.id}">📝 Bill This Store</button>`;
    return `<tr><td><b>${code}</b></td><td><b>${batch}</b></td><td>${nameBox}</td><td>${loc}</td><td>${contactLinks || '—'}</td><td>${action}</td></tr>`;
  });
  return `<div class="pagehead"><div><h2>My Supermarkets</h2><p class="muted">Supermarkets assigned to your delivery route. Update store contact details or start a bill.</p></div></div>
  <div class="stats">${card("ASSIGNED SUPERMARKETS", assignedStores.length, "On your route", "green")}</div>
  <div id="deliveryStoreEditor"></div>${table(["ID No.", "Batch No.", "Supermarket", "Area / City", "Contact", "Action"], rows)}`;
}

function deliveryStoreForm(s){
  return `<div class="form compact-editor"><h3>Edit Supermarket Details</h3><div class="grid">
    <div class="field"><label>Supermarket Name<input id="dsName" required value="${esc(s.name||"")}"></label></div>
    <div class="field"><label>Company / Legal Name<input id="dsCompany" value="${esc(s.company_name||"")}"></label></div>
    <div class="field"><label>Contact Person<input id="dsContact" value="${esc(s.contact_person||"")}"></label></div>
    <div class="field"><label>Phone<input id="dsPhone" value="${esc(s.phone||"")}"></label></div>
    <div class="field"><label>WhatsApp No.<input id="dsWhatsApp" value="${esc(s.whatsapp_no||"")}"></label></div>
    <div class="field"><label>Email<input id="dsEmail" type="email" value="${esc(s.email||"")}"></label></div>
    <div class="field"><label>PIN Code<input id="dsPin" value="${esc(s.pincode||"")}"></label></div>
    <div class="field"><label>Store GSTIN<input id="dsGst" value="${esc(s.gst_no||"")}"></label></div>
    <div class="field"><label>Landmark<input id="dsLandmark" value="${esc(s.landmark||"")}"></label></div>
    <div class="field full"><label>Notes<textarea id="dsNotes">${esc(s.notes||"")}</textarea></label></div>
  </div><h3>Item-specific supermarket margins (%)</h3><p class="muted">Set a separate margin for each item. The selected supermarket's margin is applied during billing.</p>${marginEditorRows(s)}<div class="actions"><button type="button" class="secondary" id="cancelDeliveryStore">Cancel</button> <button type="button" class="primary small-btn" id="saveDeliveryStore" data-id="${s.id}">Save Details & Margins</button></div><div id="deliveryStoreMessage" class="error"></div></div>`;
}

function bindSupermarketsPage(){
  document.querySelectorAll("[data-edit-delivery-store]").forEach(btn=>{
    btn.onclick=()=>{
      const store=state.stores.find(s=>Number(s.id)===Number(btn.dataset.editDeliveryStore));
      if(!store)return;
      $("#deliveryStoreEditor").innerHTML=deliveryStoreForm(store);
      $("#cancelDeliveryStore").onclick=()=>{$("#deliveryStoreEditor").innerHTML="";};
      $("#saveDeliveryStore").onclick=async()=>{
        const id=Number($("#saveDeliveryStore").dataset.id),body={
          name:$("#dsName").value.trim(),company_name:$("#dsCompany").value.trim(),
          contact_person:$("#dsContact").value.trim(),phone:$("#dsPhone").value.trim(),
          whatsapp_no:$("#dsWhatsApp").value.trim(),email:$("#dsEmail").value.trim(),
          pincode:$("#dsPin").value.trim(),gst_no:$("#dsGst").value.trim(),
          landmark:$("#dsLandmark").value.trim(),notes:$("#dsNotes").value.trim(),
          item_margins:Object.fromEntries([...$("#deliveryStoreEditor").querySelectorAll("[data-margin-item]")].map(input=>[input.dataset.marginItem,Number(input.value||0)]))
        };
        try{
          $("#deliveryStoreMessage").textContent="Saving…";
          await api(`/api/stores/${id}/delivery-edit`,{method:"PUT",body:JSON.stringify(body)});
          await loadData();render();toast("Supermarket details and margins saved");
          showChangeAlert("SUPERMARKET UPDATED",`Supermarket "${body.name}" details and item margins updated.`);
        }catch(e){$("#deliveryStoreMessage").textContent=e.message;toast(e.message);}
      };
      $("#deliveryStoreEditor").scrollIntoView({behavior:"smooth",block:"center"});
    };
  });
  document.querySelectorAll("[data-bill-store]").forEach(btn => {
    btn.onclick = () => {
      const storeId = Number(btn.dataset.billStore);
      const store = state.stores.find(s => Number(s.id) === storeId);
      if(!store) return;
      state.page = "billing";
      render();
      const supermarketCard = $("#saleSupermarket");
      if(supermarketCard) supermarketCard.checked = true;
      toggleSaleType();
      if($("#billCode")) $("#billCode").value = store.code_no || ('S' + String(store.id).padStart(4, '0'));
      if($("#billBatch")) $("#billBatch").value = store.batch_no || "";
      $("#billCity").value = store.city;
      setAreas();
      $("#billArea").value = store.area;
      setStores();
      $("#billStore").value = String(store.id);
      storeChanged();
      window.scrollTo({top: 0, behavior: "smooth"});
      toast(`Selected ${store.name} for billing`);
    };
  });
}

const dispatchAreaDeliveryPersons = {
  kamanahalli: "Subhan Mansoori",
  lulu: "Abbas",
  "b.n.s": "Suresh Kumar",
  mysore: "Transport",
  "b.e.l": "Abbas",
  "frazer town": "Subhan Mansoori",
  yelahanka: "Sabbir",
  sarjapur: "Sabbir"
};

function dispatchPage(){
  const activeEmployees = state.employees.filter(e => e.active !== 0);
  const employees = activeEmployees.map(e =>
    `<option value="${esc(e.name)}" data-empid="${e.id}">${esc(e.name)} (${esc(e.access_role==='delivery'?'Delivery':e.access_role==='dispatch'?'Dispatch':e.access_role||e.role||'Staff')})</option>`
  ).join("");
  const assignedPeople = [...new Set(Object.values(dispatchAreaDeliveryPersons))]
    .filter(name => !activeEmployees.some(e => e.name.toLowerCase() === name.toLowerCase()))
    .map(name => `<option value="${esc(name)}">${esc(name)}</option>`).join("");
  const destinations = ["Kamanahalli", "LuLu", "B.N.S", "Mysore", "B.E.L", "Frazer Town", "Yelahanka", "Sarjapur"];
  return `<div class="pagehead"><div><h2>Factory Dispatch Entry</h2><p class="muted">Record stock leaving the factory floor, driver/delivery person, destination and quantities.</p></div><div class="toolbar"><button class="secondary" id="viewDispatchRecords">📋 View Sent Out Records</button></div></div>
  <form id="factoryDispatchForm" class="form dispatch-form">
    <h3>Dispatch Information</h3>
    <div class="grid">
      <div class="field"><label>Dispatch Date *<input id="fdDate" type="date" value="${today()}" required></label></div>
      <div class="field"><label>Taken By / Delivery Person *<select id="fdTakenBy" required><option value="">Select staff / driver...</option>${employees}${assignedPeople}<option value="__custom__">Others</option></select><input id="fdTakenByCustom" class="hidden" placeholder="Enter driver name" style="margin-top:5px"></label></div>
      <div class="field"><label>Vehicle No.<input id="fdVehicleNo" placeholder="e.g. KA-05-AB-1234"></label></div>
      <div class="field"><label>Route / Destination / Stores *<select id="fdDestination" required><option value="">Select destination / store...</option>${destinations.map(destination => `<option value="${esc(destination)}">${esc(destination)}</option>`).join("")}<option value="__custom__">Others</option></select><input id="fdDestinationCustom" class="hidden" placeholder="Enter route / destination / store" style="margin-top:5px"></label></div>
      <div class="field full"><label>Dispatch Notes / Remarks<input id="fdNotes" placeholder="Shift, crate counts, gate instructions..."></label></div>
    </div>
    <div class="section-head"><div><h3>Production Slot Filter</h3><p class="muted">Filter available slots by production date and item type.</p></div></div>
    <div class="stock-history-filters"><label>Slot Date<input id="fdSlotDate" type="date" value="${today()}"></label><label>Slot Item<select id="fdSlotKind"><option value="all">Taftoon + Lavash</option><option value="taftoon">Taftoon</option><option value="lavash">Lavash</option></select></label></div>
    <div id="fdSlotTotals">${renderDispatchSlotTotals(today())}</div>
    <div class="section-head"><div><h3>Items Leaving Factory</h3><p class="muted">Specify items, physical quantities leaving, and optional production slot.</p></div><button type="button" class="primary small-btn" id="addFdRow">＋ Add Item</button></div>
    <div class="table-wrap"><table class="bill-table dispatch-items-table"><thead><tr><th>#</th><th>Item</th><th>Unit</th><th>Factory Stock</th><th>Quantity Sent Out</th><th>Production Slot</th><th>Remarks</th><th></th></tr></thead><tbody id="fdRows"></tbody></table></div>
    <div class="dispatch-summary-strip">
      <div class="stat"><small>Items Dispatched</small><strong id="fdItemCount">0</strong></div>
      <div class="stat"><small>Total Units Sent Out</small><strong id="fdTotalQty">0</strong></div>
      <div class="stat"><small>TAFTOON SENT OUT</small><strong id="fdTaftoonQty">0</strong></div>
      <div class="stat"><small>LAVASH SENT OUT</small><strong id="fdLavashQty">0</strong></div>
    </div>
    <div class="actions"><button type="submit" class="primary save-btn" id="saveFdBtn">📤 Record Dispatch & Print Slip</button></div>
    <div id="fdMessage" class="error"></div>
  </form>`;
}

function renderDispatchSlotTotals(date){
  const totals=productionTotalsForDate(date),dateLabel=date?displayDate(date):"All dates";
  return `<div class="stats"><div class="stat"><small>TAFTOON SLOT TOTAL · ${esc(dateLabel)}</small><strong>${num(totals.taftoon.produced+totals.taftoon.oldStock)}</strong><span>Produced ${num(totals.taftoon.produced)} + Old Stock ${num(totals.taftoon.oldStock)}</span></div><div class="stat"><small>LAVASH SLOT TOTAL · ${esc(dateLabel)}</small><strong>${num(totals.lavash.produced+totals.lavash.oldStock)}</strong><span>Produced ${num(totals.lavash.produced)} + Old Stock ${num(totals.lavash.oldStock)}</span></div></div>`;
}
function getDispatchSlots(itemId=0){
  const date=$("#fdSlotDate")?.value||"",kind=$("#fdSlotKind")?.value||"all";
  return (state.batches||[]).filter(b=>(!date||String(b.produced_on||"").slice(0,10)===date)
    &&(kind==="all"||productionItemKind(b.item_name)===kind)
    &&(!itemId||Number(b.item_id)===Number(itemId)));
}
function refreshDispatchSlotFilters(){
  const date=$("#fdSlotDate")?.value||"";
  if($("#fdSlotTotals"))$("#fdSlotTotals").innerHTML=renderDispatchSlotTotals(date);
  document.querySelectorAll("#fdRows tr").forEach(tr=>{
    const select=tr.querySelector(".fd-row-slot"),itemId=Number(tr.querySelector(".fd-row-item")?.value||0),selected=select?.value||"";
    if(!select)return;
    const slots=getDispatchSlots(itemId,selected);
    select.innerHTML=`<option value="">No slot / general</option>${slots.map(b=>`<option value="${esc(b.batch_no)}" ${selected===b.batch_no?'selected':''}>${esc(b.batch_no)} (${esc(b.item_name||'')})</option>`).join("")}`;
  });
}

function addDispatchRow(prefill = {}){
  const tbody = $("#fdRows");
  if(!tbody) return;
  const idx = tbody.children.length + 1;
  const tr = document.createElement("tr");
  const activeItems = state.items.filter(i => i.active !== 0);
  const slots = getDispatchSlots(prefill.item_id||0);
  tr.innerHTML = `<td>${idx}</td>
  <td><select class="fd-row-item" required><option value="">Select item...</option>${activeItems.map(i=>`<option value="${i.id}" ${Number(prefill.item_id)===Number(i.id)?'selected':''}>${esc(i.name)}</option>`).join("")}</select></td>
  <td><span class="fd-row-unit">—</span></td>
  <td><span class="fd-row-stock">—</span></td>
  <td><input type="number" class="fd-row-qty" min="0.01" step="0.01" value="${prefill.quantity||1}" required style="max-width:90px;text-align:center"></td>
  <td><select class="fd-row-slot"><option value="">No slot / general</option>${slots.map(b=>`<option value="${esc(b.batch_no)}" ${prefill.slot_no===b.batch_no?'selected':''}>${esc(b.batch_no)} (${esc(b.item_name||'')})</option>`).join("")}</select></td>
  <td><input class="fd-row-notes" placeholder="Optional notes" value="${esc(prefill.notes||'')}"></td>
  <td><button type="button" class="icon-btn delete-row fd-delete-row">×</button></td>`;
  tbody.appendChild(tr);

  const selItem = tr.querySelector(".fd-row-item");
  const updateItemDetails = () => {
    const item = state.items.find(x => Number(x.id) === Number(selItem.value));
    tr.querySelector(".fd-row-unit").textContent = item?.unit || "—";
    tr.querySelector(".fd-row-stock").textContent = item ? num(item.stock_qty) : "—";
    updateDispatchSummary();
  };
  selItem.addEventListener("change", updateItemDetails);
  selItem.addEventListener("change", refreshDispatchSlotFilters);
  tr.querySelector(".fd-row-qty").addEventListener("input", updateDispatchSummary);
  tr.querySelector(".fd-delete-row").addEventListener("click", () => {
    tr.remove();
    renumberDispatchRows();
    updateDispatchSummary();
  });
  if(prefill.item_id) updateItemDetails();
  else updateDispatchSummary();
}

function renumberDispatchRows(){
  document.querySelectorAll("#fdRows tr").forEach((tr, i) => {
    tr.children[0].textContent = i + 1;
  });
}

function updateDispatchSummary(){
  const rows = [...document.querySelectorAll("#fdRows tr")];
  let totalQty = 0, count = 0, taftoonQty=0, lavashQty=0;
  rows.forEach(tr => {
    const q = Number(tr.querySelector(".fd-row-qty")?.value || 0);
    const item = tr.querySelector(".fd-row-item")?.value;
    if(item && q > 0) count++;
    totalQty += q;
    const kind=productionItemKind(state.items.find(x=>Number(x.id)===Number(item))?.name||"");
    if(kind==="taftoon")taftoonQty+=q;
    if(kind==="lavash")lavashQty+=q;
  });
  if($("#fdItemCount")) $("#fdItemCount").textContent = count;
  if($("#fdTotalQty")) $("#fdTotalQty").textContent = num(totalQty);
  if($("#fdTaftoonQty"))$("#fdTaftoonQty").textContent=num(taftoonQty);
  if($("#fdLavashQty"))$("#fdLavashQty").textContent=num(lavashQty);
}

function bindDispatchPage(){
  $("#viewDispatchRecords")?.addEventListener("click", () => { state.page = "dispatch-records"; render(); });
  $("#addFdRow")?.addEventListener("click", () => addDispatchRow());
  $("#fdSlotDate")?.addEventListener("change",refreshDispatchSlotFilters);
  $("#fdSlotKind")?.addEventListener("change",refreshDispatchSlotFilters);
  $("#fdDate")?.addEventListener("change",()=>{if($("#fdSlotDate"))$("#fdSlotDate").value=$("#fdDate").value;refreshDispatchSlotFilters();});
  const takenSelect = $("#fdTakenBy");
  const customInput = $("#fdTakenByCustom");
  const destinationSelect = $("#fdDestination");
  const customDestination = $("#fdDestinationCustom");
  takenSelect?.addEventListener("change", () => {
    const isCustom = takenSelect.value === "__custom__";
    customInput.required = isCustom;
    if(isCustom){
      customInput.classList.remove("hidden");
      customInput.focus();
    } else {
      customInput.classList.add("hidden");
    }
  });
  destinationSelect?.addEventListener("change", () => {
    const isCustom = destinationSelect.value === "__custom__";
    customDestination.required = isCustom;
    if(isCustom){
      customDestination.classList.remove("hidden");
      customDestination.focus();
      return;
    }
    customDestination.classList.add("hidden");
    const assigned = dispatchAreaDeliveryPersons[destinationSelect.value.trim().toLowerCase()];
    if(assigned){
      const option = [...takenSelect.options].find(item => item.value.toLowerCase() === assigned.toLowerCase());
      if(option){
        takenSelect.value = option.value;
        customInput.required = false;
        customInput.classList.add("hidden");
        customInput.value = "";
      }
    }
  });

  if($("#fdRows") && $("#fdRows").children.length === 0){
    addDispatchRow();
    addDispatchRow();
  }

  $("#factoryDispatchForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const date = $("#fdDate")?.value;
    let takenBy = takenSelect?.value;
    let destination = destinationSelect?.value || "";
    let empId = null;
    if(takenBy === "__custom__") {
      takenBy = customInput?.value.trim();
    } else {
      const opt = takenSelect?.selectedOptions[0];
      empId = opt?.dataset.empid ? Number(opt.dataset.empid) : null;
    }
    if(destination === "__custom__") destination = customDestination?.value.trim() || "";
    if(!takenBy){
      $("#fdMessage").textContent = "Please select or enter who takes the items.";
      return;
    }
    if(!destination){
      $("#fdMessage").textContent = "Please select or enter a route, destination or store.";
      return;
    }
    const trs = [...document.querySelectorAll("#fdRows tr")];
    const rows = [];
    for(const tr of trs){
      const itemId = Number(tr.querySelector(".fd-row-item")?.value);
      const qty = Number(tr.querySelector(".fd-row-qty")?.value || 0);
      const slot = tr.querySelector(".fd-row-slot")?.value || "";
      const notes = tr.querySelector(".fd-row-notes")?.value || "";
      if(itemId && qty > 0){
        rows.push({ item_id: itemId, quantity: qty, slot_no: slot, notes });
      }
    }
    if(!rows.length){
      $("#fdMessage").textContent = "Add at least one item with a valid quantity.";
      return;
    }

    try {
      $("#fdMessage").textContent = "Saving dispatch...";
      const res = await api("/api/factory-dispatches", {
        method: "POST",
        body: JSON.stringify({
          dispatch_date: date,
          taken_by: takenBy,
          employee_id: empId,
          vehicle_no: $("#fdVehicleNo")?.value.trim() || "",
          destination,
          notes: $("#fdNotes")?.value.trim() || "",
          rows
        })
      });
      $("#fdMessage").textContent = "";
      toast(`Factory Dispatch ${res.dispatch.dispatch_no} recorded`);
      showChangeAlert("ITEMS DISPATCHED", `Dispatch ${res.dispatch.dispatch_no} (${num(res.dispatch.total_qty)} units) taken by ${takenBy}.`);
      await loadData();
      printDispatchSlip(res.dispatch);
      state.page = "dispatch-records";
      render();
    } catch(err) {
      $("#fdMessage").textContent = err.message;
    }
  });
}

function dispatchRecordsPage(){
  const dispatches = state.factoryDispatches || [];
  const todayDate = today();
  const defaultFiltered=dispatches.filter(d=>String(d.dispatch_date||"").slice(0,10)<=todayDate);
  const todayTotal = dispatches.filter(d => String(d.dispatch_date||'').slice(0,10) === todayDate)
                               .reduce((sum, d) => sum + Number(d.total_qty||0), 0);
  const grandTotal = dispatches.reduce((sum, d) => sum + Number(d.total_qty||0), 0);

  return `<div class="pagehead"><div><h2>Stocks Sent Out — Dispatch Records</h2><p class="muted">All factory stock dispatches sent out day by day.</p></div><div class="toolbar"><button class="primary small-btn" id="newDispatchBtn">📤 New Dispatch Entry</button></div></div>
  <div class="stats">
    ${card("TODAY'S SENT OUT", num(todayTotal), "Units dispatched today", "green")}
    ${card("TOTAL DISPATCHES", dispatches.length, "Recorded shipments", "green")}
    ${card("ALL-TIME SENT OUT", num(grandTotal), "Total factory units sent", "green")}
    <div class="stat"><small>TAFTOON SENT OUT · FILTERED</small><strong id="fdRecTaftoonTotal">${num(dispatchItemTotal(defaultFiltered,"taftoon"))}</strong><span>Matches selected dates and search</span></div>
    <div class="stat"><small>LAVASH SENT OUT · FILTERED</small><strong id="fdRecLavashTotal">${num(dispatchItemTotal(defaultFiltered,"lavash"))}</strong><span>Matches selected dates and search</span></div>
  </div>
  <div class="date-range-filter">
    <label class="mobile-date-field">
      <div class="date-label-row"><span>From</span><span class="mobile-format-badge">dd/mm/yyyy</span></div>
      <div class="date-input-wrap"><input id="fdRecFrom" type="date"><span class="date-watermark" id="fdRecFromW">dd/mm/yyyy</span></div>
    </label>
    <label class="mobile-date-field">
      <div class="date-label-row"><span>To</span><span class="mobile-format-badge">dd/mm/yyyy</span></div>
      <div class="date-input-wrap"><input id="fdRecTo" type="date" value="${today()}"><span class="date-watermark" id="fdRecToW">dd/mm/yyyy</span></div>
    </label>
    <div style="flex:1;min-width:200px">
      <label>Search Dispatches<input id="fdRecSearch" placeholder="Dispatch No / person / vehicle / item..." style="margin-top:4px"></label>
    </div>
  </div>
  <div id="fdRecordsTable"></div>`;
}

function dispatchItemTotal(dispatches,kind){
  return (dispatches||[]).reduce((total,d)=>total+(d.items||[]).filter(i=>productionItemKind(i.item_name)===kind).reduce((sum,i)=>sum+Number(i.quantity||0),0),0);
}
function dispatchSingleItemTotal(dispatch,kind){
  return (dispatch?.items||[]).filter(item=>productionItemKind(item.item_name)===kind).reduce((sum,item)=>sum+Number(item.quantity||0),0);
}
function renderDispatchRecordsTable(){
  const from = $("#fdRecFrom")?.value || "";
  const to = $("#fdRecTo")?.value || "";
  const q = ($("#fdRecSearch")?.value || "").toLowerCase().trim();
  const list = (state.factoryDispatches || []).filter(d => {
    const dt = String(d.dispatch_date || "").slice(0, 10);
    if(from && dt < from) return false;
    if(to && dt > to) return false;
    if(q) {
      const itemNames = (d.items || []).map(i => i.item_name).join(" ").toLowerCase();
      const text = `${d.dispatch_no} ${d.taken_by} ${d.vehicle_no||''} ${d.destination||''} ${d.notes||''} ${itemNames}`.toLowerCase();
      if(!text.includes(q)) return false;
    }
    return true;
  });
  if($("#fdRecTaftoonTotal"))$("#fdRecTaftoonTotal").textContent=num(dispatchItemTotal(list,"taftoon"));
  if($("#fdRecLavashTotal"))$("#fdRecLavashTotal").textContent=num(dispatchItemTotal(list,"lavash"));

  const canDelete = ["owner", "manager", "dispatch"].includes(state.user?.role);
  const rows = list.map(d => {
    const itemsSummary = (d.items || []).map(i => `<span class="badge ok">${esc(i.item_name)}: <b>${num(i.quantity)}</b> ${esc(i.unit||'')}</span>`).join(" ");
    return `<tr>
      <td><b>${esc(d.dispatch_no)}</b></td>
      <td>${esc(displayDate(d.dispatch_date))}</td>
      <td><b>${esc(d.taken_by)}</b></td>
      <td>${esc(d.vehicle_no || '—')}</td>
      <td>${esc(d.destination || '—')}</td>
      <td class="dispatch-items-cell">${itemsSummary || '—'}</td>
      <td><b>${num(d.total_qty)}</b></td>
      <td><b>${num(dispatchSingleItemTotal(d,"taftoon"))}</b></td>
      <td><b>${num(dispatchSingleItemTotal(d,"lavash"))}</b></td>
      <td>${esc(d.created_by || '—')}</td>
      <td>
        <button class="link-btn" data-print-fd="${d.id}">Slip / Pass</button>
        ${canDelete ? `<button class="link-btn danger" data-del-fd="${d.id}">Cancel</button>` : ''}
      </td>
    </tr>`;
  });

  if($("#fdRecordsTable")){
    $("#fdRecordsTable").innerHTML = table(
      ["Dispatch No.", "Date", "Taken By", "Vehicle", "Destination", "Items Sent Out", "Total Units", "Taftoon Units", "Lavash Units", "Recorded By", "Actions"],
      rows
    );
    bindDispatchRecordsActions();
  }
}

function bindDispatchRecordsActions(){
  document.querySelectorAll("[data-print-fd]").forEach(b => {
    b.onclick = () => {
      const d = (state.factoryDispatches || []).find(x => Number(x.id) === Number(b.dataset.printFd));
      if(d) printDispatchSlip(d);
    };
  });
  document.querySelectorAll("[data-del-fd]").forEach(b => {
    b.onclick = async () => {
      if(!confirm("Cancel this factory dispatch? Items will be returned to inventory stock.")) return;
      try {
        await api(`/api/factory-dispatches/${b.dataset.delFd}`, { method: "DELETE" });
        await loadData();
        render();
        toast("Dispatch cancelled and stock restored");
        showChangeAlert("DISPATCH CANCELLED", "Factory dispatch cancelled and inventory stock restored.");
      } catch(e) {
        toast(e.message);
      }
    };
  });
}

function bindDispatchRecordsPage(){
  $("#newDispatchBtn")?.addEventListener("click", () => { state.page = "dispatch"; render(); });
  const updateWatermarks = () => {
    const f = $("#fdRecFrom"), fw = $("#fdRecFromW");
    if(f && fw) fw.style.display = f.value ? "none" : "block";
    const t = $("#fdRecTo"), tw = $("#fdRecToW");
    if(t && tw) tw.style.display = t.value ? "none" : "block";
  };
  $("#fdRecFrom")?.addEventListener("change", () => { updateWatermarks(); renderDispatchRecordsTable(); });
  $("#fdRecTo")?.addEventListener("change", () => { updateWatermarks(); renderDispatchRecordsTable(); });
  $("#fdRecSearch")?.addEventListener("input", renderDispatchRecordsTable);
  updateWatermarks();
  renderDispatchRecordsTable();
}

function printDispatchSlip(d){
  if(!d) return;
  const items = d.items || [];
  const w = window.open("", "_blank", "width=850,height=800");
  if(!w){ toast("Allow pop-ups to print dispatch slip"); return; }
  const total = Number(d.total_qty || items.reduce((sum, i) => sum + Number(i.quantity || 0), 0));
  w.document.write(`<!doctype html><html><head><title>${esc(d.dispatch_no)} - Factory Gate Pass</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>
  *{box-sizing:border-box}body{font:13px Arial,sans-serif;margin:28px;color:#183331}.actions{display:flex;gap:8px;margin-bottom:14px}.actions button{padding:9px 14px;border:1px solid #009688;background:#D4E8E6;color:#0B4D4A;border-radius:5px;cursor:pointer;font-weight:bold}.head{display:flex;align-items:center;gap:14px;border-bottom:3px solid #009688;padding-bottom:12px}.head img{width:68px;height:68px;object-fit:contain}h1{margin:0;color:#0B4D4A;font-size:22px}.badge-pass{background:#0B4D4A;color:#fff;padding:4px 8px;border-radius:4px;font-size:12px;font-weight:bold;letter-spacing:.5px}.meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 16px;margin:16px 0;font-size:12px}.meta div{display:flex;gap:6px}.meta b{white-space:nowrap;min-width:120px}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{padding:8px 6px;border-bottom:1px solid #D4E8E6;text-align:left}th{background:#D4E8E6;color:#0B4D4A}td.right,th.right{text-align:right}.total-row{font-size:15px;font-weight:bold;color:#0B4D4A;border-top:2px solid #0B4D4A}.sign-row{display:flex;justify-content:space-between;margin-top:45px;padding-top:10px;border-top:1px dashed #aaa}.sign-box{text-align:center;width:200px}.sign-box span{display:block;margin-top:35px;border-top:1px solid #333;font-size:11px;padding-top:4px}@media print{.actions{display:none}body{margin:8mm}}
  </style></head><body>
  <div class="actions"><button onclick="window.print()">Print / Save PDF</button></div>
  <div class="head"><img src="/izm-homa-logo.png" alt="IZM HOMA"><div><h1>IZM HOMA</h1><span class="badge-pass">FACTORY OUTWARD DISPATCH / GATE PASS</span><div>GSTIN: 29ACLPW5522C2ZC · FSSAI: 11221331001614</div></div><div style="margin-left:auto;text-align:right"><b>${esc(d.dispatch_no)}</b><br>${esc(displayDate(d.dispatch_date))}</div></div>
  <div class="meta">
    <div><b>Taken By (Staff/Driver):</b><span>${esc(d.taken_by)}</span></div>
    <div><b>Vehicle No.:</b><span>${esc(d.vehicle_no || '—')}</span></div>
    <div><b>Destination / Route:</b><span>${esc(d.destination || '—')}</span></div>
    <div><b>Recorded By:</b><span>${esc(d.created_by || '—')}</span></div>
    <div style="grid-column:span 2"><b>Dispatch Notes:</b><span>${esc(d.notes || '—')}</span></div>
  </div>
  <table>
    <thead><tr><th>#</th><th>Item Name</th><th>Unit</th><th>Production Slot</th><th class="right">Quantity Sent Out</th><th>Remarks</th></tr></thead>
    <tbody>${items.map((it, idx) => `<tr><td>${idx + 1}</td><td><b>${esc(it.item_name)}</b></td><td>${esc(it.unit || '')}</td><td>${esc(it.slot_no || '—')}</td><td class="right"><b>${num(it.quantity)}</b></td><td>${esc(it.notes || '—')}</td></tr>`).join("")}
    <tr class="total-row"><td colspan="4">TOTAL PHYSICAL UNITS SENT OUT</td><td class="right">${num(total)}</td><td></td></tr>
    </tbody>
  </table>
  <div class="sign-row"><div class="sign-box"><span>Dispatch Person / Prepared By</span></div><div class="sign-box"><span>Driver / Received By</span></div><div class="sign-box"><span>Security / Factory Gate Out</span></div></div>
  </body></html>`);
  w.document.close();
}

function bindTempNotes(){
  const ta=$("#tempNotesText"), badge=$("#tempNoteExpiryBadge"), status=$("#tempNotesStatus"), btnToggle=$("#toggleTempNotes");
  const refreshExpiry=()=>{
    const active=getActiveTempNote();
    if(!active){
      if(ta && ta.value && state.deliveryTempNote===null){
        // Check if currently expired
      }
      if(badge) badge.textContent="Auto-vanishes after 24 hours";
      if(btnToggle) btnToggle.querySelector("b").textContent="Quick Note (24h)";
      return;
    }
    const rem=formatRemaining24h(active.expires_at);
    if(rem==="Expired"){
      if(ta) ta.value="";
      state.deliveryTempNote=null;
      try{localStorage.removeItem(deliveryTempNotesKey());}catch{}
      if(badge) badge.textContent="Expired & vanished";
      if(status) status.textContent="Vanished after 24h";
      if(btnToggle) btnToggle.querySelector("b").textContent="Quick Note (24h)";
    } else {
      if(badge) badge.textContent=rem;
      if(btnToggle) btnToggle.querySelector("b").textContent="Quick Note (24h) ●";
    }
  };
  const saveTempNote=async()=>{
    if(!ta)return;
    if(status) status.textContent="Saving…";
    const text=ta.value;
    try{
      const r=await api("/api/delivery-temp-note",{method:"PUT",body:JSON.stringify({note:text})});
      state.deliveryTempNote=r.tempNote||null;
      if(r.tempNote){
        try{localStorage.setItem(deliveryTempNotesKey(),JSON.stringify(r.tempNote));}catch{}
        if(status) status.textContent="✓ Saved (vanishes in 24h)";
      } else {
        try{localStorage.removeItem(deliveryTempNotesKey());}catch{}
        if(status) status.textContent="Cleared";
      }
      refreshExpiry();
    }catch(e){
      // Fallback local cache with 24h TTL if offline
      if(text.trim()){
        const existing=getActiveTempNote();
        const fallback={note:text,expires_at:existing?.expires_at||new Date(Date.now()+86400000).toISOString()};
        try{localStorage.setItem(deliveryTempNotesKey(),JSON.stringify(fallback));}catch{}
        state.deliveryTempNote=fallback;
        refreshExpiry();
      }
      if(status) status.textContent=e.message;
    }
  };
  if(ta){
    let t=null;
    ta.addEventListener("input",()=>{if(status)status.textContent="Saving…";clearTimeout(t);t=setTimeout(saveTempNote,700);});
    $("#saveTempNotesBtn")?.addEventListener("click",()=>{saveTempNote();toast("Temporary note saved (24h)");showChangeAlert("TEMP NOTE SAVED","24-hour quick note updated.");});
    $("#clearTempNotes")?.addEventListener("click",()=>{ta.value="";saveTempNote();});
    refreshExpiry();
    if(window.__tempNoteTicker) clearInterval(window.__tempNoteTicker);
    window.__tempNoteTicker=setInterval(()=>{if(state.page==="dashboard"&&state.user?.role==="delivery")refreshExpiry();},60000);
  }
}

function bindDeliveryVehicle(){
  const inp=$("#deliveryVehicleNo"), btn=$("#saveDeliveryVehicleBtn"), badge=$("#vehicleSavedStatus");
  const saveVehicle=async()=>{
    const v=inp?.value.trim()||"";
    if(badge){badge.textContent="Saving…";badge.className="notes-status-badge";}
    try{
      const r=await api("/api/delivery-vehicle",{method:"PUT",body:JSON.stringify({vehicle_no:v})});
      state.user.vehicle_no=r.vehicle_no||"";
      const emp=state.employees.find(e=>Number(e.id)===Number(state.user.employee_id));
      if(emp) emp.vehicle_no=state.user.vehicle_no;
      if(badge){badge.textContent=state.user.vehicle_no?"✓ Saved":"Cleared";badge.className=`notes-status-badge ${state.user.vehicle_no?"saved":""}`;}
      toast(state.user.vehicle_no?"Vehicle No. saved":"Vehicle No. cleared");
      showChangeAlert("VEHICLE NO. UPDATED",state.user.vehicle_no?`Vehicle No. set to ${state.user.vehicle_no}.`:"Vehicle No. cleared.");
    }catch(e){
      if(badge){badge.textContent="Error";badge.className="notes-status-badge error-badge";}
      toast(e.message);
    }
  };
  btn?.addEventListener("click",saveVehicle);
  inp?.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();saveVehicle();}});
}

function bindPage(){
  $("#dismissDashboardAlert")?.addEventListener("click",clearDashboardAlerts);
  document.querySelectorAll("[data-attendance-page]").forEach(button=>button.addEventListener("click",()=>go(button.dataset.attendancePage)));
  if(["attendance-check","attendance-history"].includes(state.page)){
    if(state.myAttendance?.loadedPage!==state.page)loadMyAttendance(state.page);
    $("#attendanceCheckIn")?.addEventListener("click",submitAttendanceCheckIn);
    $("#attendanceCheckOut")?.addEventListener("click",submitAttendanceCheckOut);
  }
  if(state.page==="attendance-leave"){
    const form=$("#attendanceLeaveForm");
    $("#attendanceLeaveFrom")?.addEventListener("change",()=>{$("#attendanceLeaveTo").min=$("#attendanceLeaveFrom").value;});
    form?.addEventListener("submit",async event=>{
      event.preventDefault();
      const message=$("#attendanceLeaveMessage");
      try{
        await api("/api/attendance/leaves",{method:"POST",body:JSON.stringify({from_date:$("#attendanceLeaveFrom").value,to_date:$("#attendanceLeaveTo").value,reason:$("#attendanceLeaveReason").value})});
        form.reset();if(message)message.textContent="Leave request submitted with status Requested.";toast("Leave request submitted");
      }catch(error){if(message)message.textContent=error.message;toast(error.message);}
    });
  }
  if(state.page==="attendance"){
    $("#attendanceApplyFilters")?.addEventListener("click",()=>{state.attendanceAdminLoaded=false;loadAttendanceAdmin();});
    $("#attendanceExportCsv")?.addEventListener("click",exportAttendanceCsv);
    document.querySelectorAll("[data-review-leave]").forEach(button=>button.addEventListener("click",()=>reviewAttendanceLeave(button.dataset.reviewLeave,button.dataset.leaveStatus)));
    $("#attendanceReportEmployee")?.addEventListener("change",()=>{state.attendanceMonthLoaded=false;loadAttendanceMonth();});
    $("#attendanceReportMonth")?.addEventListener("change",()=>{state.attendanceMonthLoaded=false;loadAttendanceMonth();});
    if(!state.attendanceAdminLoaded&&!state.attendanceAdminLoading)loadAttendanceAdmin();
    if(!state.attendanceMonthLoaded&&!state.attendanceMonthLoading&&($("#attendanceReportEmployee")?.value||""))loadAttendanceMonth();
  }
  if(state.page==="supermarkets"){bindSupermarketsPage();}
  if(state.page==="dispatch"){bindDispatchPage();}
  if(state.page==="dispatch-records"){bindDispatchRecordsPage();}
  if(state.page==="dashboard"&&["owner","manager"].includes(state.user.role)){
    const update=async()=>{const d=$("#salesDateFilter")?.value||today(),m=$("#salesMonthFilter")?.value||d.slice(0,7),em=$("#expensesMonthFilter")?.value||m;try{const r=await api(`/api/dashboard/metrics?date=${encodeURIComponent(d)}&month=${encodeURIComponent(m)}`);const e=em===m?r:await api(`/api/dashboard/metrics?date=${encodeURIComponent(d)}&month=${encodeURIComponent(em)}`);state.dashboardMetrics={...r,monthExpenses:e.monthExpenses,expensesMonth:em};render();}catch(err){toast(err.message);}};
    $("#salesDateFilter")?.addEventListener("change",update);$("#salesMonthFilter")?.addEventListener("change",update);$("#expensesMonthFilter")?.addEventListener("change",update);
    if(!state.dashboardMetrics) update();
    const paintActivity=()=>{const el=$("#activityPanel");if(el)el.innerHTML=`<div class="section-head"><div><h2>Login & Logout Activity</h2><p class="muted">Session times are shown in DD-MM-YYYY and 12-hour format.</p></div></div>${table(["User","Role","Login","Logout","Duration"],(state.activity||[]).slice(0,12).map(a=>`<tr><td>${esc(a.display_name||a.username)}</td><td>${esc(a.role)}</td><td>${esc(displayDateTime(a.login_at))}</td><td>${esc(displayDateTime(a.logout_at))}</td><td>${formatDuration(a.duration_seconds)}</td></tr>`))}`;};
    if(state.activityLoaded)paintActivity();else api('/api/activity').then(a=>{state.activity=a.activity||[];state.activityLoaded=true;paintActivity();}).catch(()=>{});
  }
  if(state.user?.role==="delivery"){bindSharedNotes();}
  if(state.page==="reports"){loadReports();$("#applyReportFilters")?.addEventListener("click",()=>loadReports(true));}
  if(state.page==="billing"){
    const updatePaymentQr=()=>$("#billingQrPanel")?.classList.toggle("hidden",!["QR Code","UPI ID"].includes($("#paymentMode")?.value||""));
    $("#paymentMode")?.addEventListener("change",updatePaymentQr);
    updatePaymentQr();
    $("#billCity")?.addEventListener("change",setAreas);    $("#billArea").onchange=()=>state.user?.role==="delivery"?setDeliveryAreaStores():setStores();$("#billStore").onchange=()=>{storeChanged();syncBatchFromStore();const selectedStore=storeById($("#billStore").value);if($("#billCode"))$("#billCode").value=selectedStore?.code_no|| (selectedStore?`S${String(selectedStore.id).padStart(4,"0")}`:"");};$("#billBatch").onchange=selectBatch;$("#billCustomer").onchange=customerChanged;
    $("#saleSupermarket").onchange=toggleSaleType;$("#saleDirect").onchange=toggleSaleType;
    const updateBillingNotes=()=>{
      const empId=$("#deliveryBoy")?.value;
      const el=$("#billingDeliveryNotes");
      if(el)el.innerHTML=renderDeliveryNotes(empId);
      const emp=state.employees.find(e=>Number(e.id)===Number(empId));
      const veh=$("#billVehicleNo");
      if(veh && emp?.vehicle_no && (!veh.value.trim() || veh.dataset.autoFilled==="1")){
        veh.value=emp.vehicle_no;
        veh.dataset.autoFilled="1";
      }
    };
    $("#deliveryBoy")?.addEventListener("change",updateBillingNotes);
    $("#billVehicleNo")?.addEventListener("input",e=>{e.target.dataset.autoFilled="0";});
    updateBillingNotes();
    const updateWatermarks = () => {
      const f = $("#billHistoryFrom"), fw = $("#fromWatermark");
      if(f && fw) fw.style.display = f.value ? "none" : "block";
      const t = $("#billHistoryTo"), tw = $("#toWatermark");
      if(t && tw) tw.style.display = t.value ? "none" : "block";
    };
    $("#billHistoryFrom")?.addEventListener("input", updateWatermarks);
    $("#billHistoryFrom")?.addEventListener("change", updateWatermarks);
    $("#billHistoryTo")?.addEventListener("input", updateWatermarks);
    $("#billHistoryTo")?.addEventListener("change", updateWatermarks);
    updateWatermarks();
    const resetBillingDefaults=()=>{
      const dv=state.user?.role==="delivery"?(state.user.vehicle_no||state.employees.find(e=>Number(e.id)===Number(state.user.employee_id))?.vehicle_no||""):"";
      if($("#billVehicleNo")){$("#billVehicleNo").value=dv;$("#billVehicleNo").dataset.autoFilled=dv?"1":"0";}
      if($("#billInvoiceNo")){$("#billInvoiceNo").value=state.nextInvoiceNo||"";$("#billInvoiceNo").dataset.defaultNo=state.nextInvoiceNo||"";}
      if($("#billDate")) $("#billDate").value=today();
      if($("#paymentDate")) $("#paymentDate").value=today();
    };
    $("#addRow").onclick=addBillRow;$("#refreshBills").onclick=async()=>{await loadData();render();};$("#billSearch").oninput=renderBillHistory;$("#billHistoryFrom")?.addEventListener("change",renderBillHistory);$("#billHistoryTo")?.addEventListener("change",renderBillHistory);
    $("#discountPct").oninput=()=>syncDiscount("pct");$("#discountAmtInput").oninput=()=>syncDiscount("amount");
    $("#clearBill").onclick=()=>{document.querySelector("#billRows").innerHTML="";$("#billForm").reset();$("#saleSupermarket").checked=true;resetBillingDefaults();toggleSaleType();addBillRow();calculateBill();updateWatermarks();updatePaymentQr();};
    $("#newBillBtn").onclick=()=>{document.querySelector("#billRows").innerHTML="";$("#billForm").reset();$("#saleSupermarket").checked=true;resetBillingDefaults();toggleSaleType();addBillRow();addBillRow();window.scrollTo({top:0,behavior:"smooth"});toast("New bill ready");updateWatermarks();updatePaymentQr();};
    addBillRow();addBillRow();toggleSaleType();renderBillHistory();$("#billForm").onsubmit=saveBill;$("#previewBillBtn")?.addEventListener("click",previewBillDraft);$("#billCode")?.addEventListener("change",()=>{const val=$("#billCode").value.trim().toUpperCase();const x=activeStores().find(v=>(v.code_no&&v.code_no.trim().toUpperCase()===val)||(`S${String(v.id).padStart(4,"0")}`===val));if(x){if(state.user?.role==="delivery"){const selectedArea=deliveryAreaCodes().find(code=>deliveryStoreMatchesArea(x,code))||"__others__";$("#billArea").value=selectedArea;setDeliveryAreaStores();}$("#billBatch").value=x.batch_no;selectBatch();}});$("#customerCode")?.addEventListener("change",()=>{const x=state.customers.find(v=>`C${String(v.id).padStart(4,"0")}`===$("#customerCode").value.trim().toUpperCase());if(x){$("#billCustomer").value=String(x.id);customerChanged();}});
  }
  if(state.page==="customers"){
    $("#newCustomer")?.addEventListener("click",()=>{$("#customerEditor").innerHTML=customerForm();bindCustomerEditor();$("#customerEditor").scrollIntoView({behavior:"smooth",block:"start"});});
    document.querySelectorAll("[data-edit-c]").forEach(b=>b.onclick=()=>{$("#customerEditor").innerHTML=customerForm(state.customers.find(x=>x.id==b.dataset.editC));bindCustomerEditor();$("#customerEditor").scrollIntoView({behavior:"smooth",block:"start"});});
    document.querySelectorAll("[data-del-c]").forEach(b=>b.onclick=()=>deleteCustomer(b.dataset.delC));
    document.querySelectorAll("[data-print-c]").forEach(b=>b.onclick=()=>printCustomerDetails(state.customers.find(x=>Number(x.id)===Number(b.dataset.printC))||{}));
  }
  if(state.page==="master"){
    const masterTabs=[...document.querySelectorAll("[data-master-tab]")];
    const activateMasterTab=(key)=>{state.masterTab=key;document.querySelectorAll(".master-card").forEach(sec=>sec.classList.toggle("hidden",sec.id!==`${key}Section`));masterTabs.forEach(btn=>{const active=btn.dataset.masterTab===key;btn.classList.toggle("active",active);btn.setAttribute("aria-selected",String(active));});};
    masterTabs.forEach(btn=>btn.onclick=()=>activateMasterTab(btn.dataset.masterTab));
    activateMasterTab(state.masterTab||"stores");
    $("#newStore").onclick=()=>{$("#storeEditor").innerHTML=storeForm();bindStoreEditor();$("#storeEditor").scrollIntoView({behavior:"smooth",block:"center"});};
    $("#newItem").onclick=()=>{$("#itemEditor").innerHTML=itemForm();bindItemEditor();$("#itemEditor").scrollIntoView({behavior:"smooth",block:"center"});};
    $("#newEmployee").onclick=()=>{$("#employeeEditor").innerHTML=employeeForm();bindEmployeeEditor();$("#employeeEditor").scrollIntoView({behavior:"smooth",block:"center"});};
    $("#newBatch").onclick=()=>{$("#batchEditor").innerHTML=batchForm();bindBatchEditor();$("#batchEditor").scrollIntoView({behavior:"smooth",block:"center"});};
    bindBatchRecords();
    $("#batchFromFilter")?.addEventListener("change",()=>{state.batchDateFrom=$("#batchFromFilter").value;refreshBatchRecords();});
    $("#batchToFilter")?.addEventListener("change",()=>{state.batchDateTo=$("#batchToFilter").value;refreshBatchRecords();});
    $("#batchKindFilter")?.addEventListener("change",()=>{state.batchKindFilter=$("#batchKindFilter").value;refreshBatchRecords();});
    $("#batchOldStockDate")?.addEventListener("change",syncOldStockQuantity);
    $("#batchOldStockItem")?.addEventListener("change",syncOldStockQuantity);
    $("#saveOldStock")?.addEventListener("click",saveOldStock);
    syncOldStockQuantity();
    document.querySelectorAll("[data-edit-s]").forEach(b=>b.onclick=()=>{$("#storeEditor").innerHTML=storeForm(state.stores.find(x=>x.id==b.dataset.editS));bindStoreEditor();$("#storeEditor").scrollIntoView({behavior:"smooth",block:"center"});});
    document.querySelectorAll("[data-del-s]").forEach(b=>b.onclick=()=>deleteStore(b.dataset.delS));
    document.querySelectorAll("[data-reactivate-s]").forEach(b=>b.onclick=()=>reactivateStore(b.dataset.reactivateS));
    document.querySelectorAll("[data-print-s]").forEach(b=>b.onclick=()=>printStore(b.dataset.printS));
    document.querySelectorAll("[data-edit-i]").forEach(b=>b.onclick=()=>{$("#itemEditor").innerHTML=itemForm(state.items.find(x=>x.id==b.dataset.editI));bindItemEditor();$("#itemEditor").scrollIntoView({behavior:"smooth",block:"center"});});
    document.querySelectorAll("[data-del-i]").forEach(b=>b.onclick=()=>deleteItem(b.dataset.delI));
    document.querySelectorAll("[data-edit-e]").forEach(b=>b.onclick=()=>{$("#employeeEditor").innerHTML=employeeForm(state.employees.find(x=>x.id==b.dataset.editE));bindEmployeeEditor();$("#employeeEditor").scrollIntoView({behavior:"smooth",block:"center"});});
    document.querySelectorAll("[data-del-e]").forEach(b=>b.onclick=()=>deleteEmployee(b.dataset.delE));
  }
  if(state.page==="dashboard"&&state.user.role==="delivery"){
    loadDeliveryStock();$("#saveFactoryStock")?.addEventListener("click",saveFactoryStock);
    $("#factoryStockDate")?.addEventListener("change",loadDeliveryStock);
    bindTempNotes();
    bindDeliveryVehicle();
    loadStockSummaryInto("dsHistoryTable","dsHistoryTabs","dsHistMonth","dsHistFrom","dsHistTo",null,false);
    $("#dsLoadHistoryBtn")?.addEventListener("click",()=>loadStockSummaryInto("dsHistoryTable","dsHistoryTabs","dsHistMonth","dsHistFrom","dsHistTo",null,false));
    $("#dsHistMonth")?.addEventListener("change",()=>{$("#dsHistFrom").value="";$("#dsHistTo").value="";loadStockSummaryInto("dsHistoryTable","dsHistoryTabs","dsHistMonth","dsHistFrom","dsHistTo",null,false);});
    document.querySelectorAll("#dsHistoryTabs [data-ds-tab]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("#dsHistoryTabs [data-ds-tab]").forEach(x=>x.classList.remove("active"));b.classList.add("active");renderStockSummaryTable("dsHistoryTable","dsHistoryTabs",false);}));
    const calc=$("#deliveryCalculator"), tempNotes=$("#deliveryTempNotes"), calcDisplay=$("#calculatorDisplay");
    $("#toggleCalculator")?.addEventListener("click",()=>{const open=calc.classList.contains("hidden");calc.classList.toggle("hidden",!open);$("#toggleCalculator").setAttribute("aria-expanded",String(open));if(open)calcDisplay?.focus();});
    $("#toggleTempNotes")?.addEventListener("click",()=>{const open=tempNotes.classList.contains("hidden");tempNotes.classList.toggle("hidden",!open);$("#toggleTempNotes").setAttribute("aria-expanded",String(open));if(open)$("#tempNotesText")?.focus();});
    document.querySelectorAll("[data-close-utility]").forEach(b=>b.addEventListener("click",()=>{const el=$("#"+b.dataset.closeUtility);el?.classList.add("hidden");if(b.dataset.closeUtility==="deliveryCalculator")$("#toggleCalculator")?.setAttribute("aria-expanded","false");if(b.dataset.closeUtility==="deliveryTempNotes")$("#toggleTempNotes")?.setAttribute("aria-expanded","false");}));
    document.querySelectorAll("[data-calc-key]").forEach(b=>b.addEventListener("click",()=>calculatorKey(b.dataset.calcKey)));
    calcDisplay?.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();calculatorKey("=");}else if(e.key==="Escape"){calc.classList.add("hidden");$("#toggleCalculator")?.setAttribute("aria-expanded","false");}});
  }
  if(state.page==="payments"){$("#applyPaymentDates")?.addEventListener("click",()=>{$("#paymentsTable").innerHTML=paymentLedgerRows();bindPaymentEditButtons();});$("#printPayments")?.addEventListener("click",printFilteredPayments);bindPaymentEditButtons();}
  if(state.page==="stock"){
    $("#adjustStock").onclick=adjustStock;document.querySelectorAll("[data-save-stock-gst]").forEach(b=>b.onclick=()=>saveStockGst(b.dataset.saveStockGst));
    loadStockSummaryInto("ownerDsTable","ownerDsTabs","ownerDsMonth","ownerDsFrom","ownerDsTo","ownerDsEmp",true);
    $("#ownerDsLoadBtn")?.addEventListener("click",()=>loadStockSummaryInto("ownerDsTable","ownerDsTabs","ownerDsMonth","ownerDsFrom","ownerDsTo","ownerDsEmp",true));
    $("#ownerDsMonth")?.addEventListener("change",()=>{if($("#ownerDsFrom"))$("#ownerDsFrom").value="";if($("#ownerDsTo"))$("#ownerDsTo").value="";loadStockSummaryInto("ownerDsTable","ownerDsTabs","ownerDsMonth","ownerDsFrom","ownerDsTo","ownerDsEmp",true);});
    $("#ownerDsPrintBtn")?.addEventListener("click",printStockSummaryReport);
    document.querySelectorAll("#ownerDsTabs [data-ds-tab]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("#ownerDsTabs [data-ds-tab]").forEach(x=>x.classList.remove("active"));b.classList.add("active");renderStockSummaryTable("ownerDsTable","ownerDsTabs",true);}));
  }
  if(state.page==="expense"){
    $("#applyExpenseDates")?.addEventListener("click",()=>{const from=$("#expenseFrom").value,to=$("#expenseTo").value;const rows=state.expenses.filter(e=>(!from||String(e.expense_date||"")>=from)&&(!to||String(e.expense_date||"")<=to)).map(e=>`<tr><td>${esc(displayDate(e.expense_date))}</td><td><b>${esc(e.title)}</b></td><td>${esc(e.category||"")}</td><td>${money(e.amount)}</td><td>${esc(e.expense_by||"—")}</td><td>${esc(e.paid_to||"—")}</td><td>${esc(e.payment_mode||"—")}</td><td>${esc(e.payment_status||"Paid")}</td><td>${esc(e.notes||"")}</td><td><button class="link-btn" data-edit-x="${e.id}">Edit</button> <button class="link-btn danger" data-del-x="${e.id}">Delete</button></td></tr>`);$("#expenseTable").innerHTML=table(["Date","Expense","Category","Amount","Expense By","Paid To","Mode","Status","Notes",""],rows);document.querySelectorAll("[data-edit-x]").forEach(b=>b.onclick=()=>{$("#expenseEditor").innerHTML=expenseForm(state.expenses.find(x=>x.id==b.dataset.editX));bindExpenseEditor();});document.querySelectorAll("[data-del-x]").forEach(b=>b.onclick=()=>deleteExpense(b.dataset.delX));});
    $("#newExpense").onclick=()=>{$("#expenseEditor").innerHTML=expenseForm();bindExpenseEditor();$("#expenseEditor").scrollIntoView({behavior:"smooth",block:"center"});};
    document.querySelectorAll("[data-edit-x]").forEach(b=>b.onclick=()=>{$("#expenseEditor").innerHTML=expenseForm(state.expenses.find(x=>x.id==b.dataset.editX));bindExpenseEditor();$("#expenseEditor").scrollIntoView({behavior:"smooth",block:"center"});});
    document.querySelectorAll("[data-del-x]").forEach(b=>b.onclick=()=>deleteExpense(b.dataset.delX));
  }
  document.querySelectorAll("[data-edit-payment]").forEach(b=>b.onclick=()=>editPayment(b.dataset.editPayment));
  document.querySelectorAll("[data-edit-invoice]").forEach(b=>b.onclick=()=>editInvoice(b.dataset.editInvoice));
  document.querySelectorAll("[data-save-d]").forEach(b=>b.onclick=()=>updateDelivery(b.dataset.saveD));
  document.querySelectorAll("[data-print-d]").forEach(b=>b.onclick=()=>openBill(b.dataset.printD));
  document.querySelectorAll(".table-filter-input").forEach(inp=>inp.oninput=()=>{const wrap=inp.closest(".master-card,.content")?.querySelectorAll(".table-wrap")||[inp.parentElement.nextElementSibling];const tableWrap=inp.parentElement.nextElementSibling;const q=inp.value.toLowerCase();tableWrap?.querySelectorAll("tbody tr").forEach(tr=>tr.style.display=tr.innerText.toLowerCase().includes(q)?"":"none");});
}
function previewBillDraft(){
  const type=currentSaleType(),store=type==="supermarket"?storeById($("#billStore")?.value):null,customer=type==="direct"?state.customers.find(x=>Number(x.id)===Number($("#billCustomer")?.value)):null;
  const rows=getBillRows();if(type==="supermarket"&&!store){$("#billMessage").textContent="Select a supermarket before preview.";return;}if(type==="direct"&&!customer){$("#billMessage").textContent="Select a customer before preview.";return;}if(!rows.length){$("#billMessage").textContent="Add at least one item before preview.";return;}
  const calc=calculateBill(),draft={invoice_no:$("#billInvoiceNo")?.value.trim()||"PREVIEW",bill_no:$("#billManualNo")?.value.trim()||"",invoice_date:$("#billDate").value,status:$("#paymentStatus").value,batch_no:type==="supermarket"?$("#billBatch").value:$("#billCustomerBatch")?.value,store_name:store?.name||null,customer_name:customer?.name||null,city:store?.city||customer?.city,area:store?.area||customer?.area,gst_no:$("#billGst").value,order_type:$("#orderType").value,delivery_name:$("#deliveryBoy option:checked")?.textContent,bill_by:$("#billBy").value,payment_date:$("#paymentDate").value,gross_amount:calc.gross,discount_pct:Number($("#discountPct").value||0),discount_amount:Number($("#discountAmtInput").value||0),grand_total:calc.grand,kilometer_reading:$("#billKmReading").value,vehicle_no:$("#billVehicleNo")?.value||"",landmark:$("#billLandmark")?.value.trim()||""};
  const items=rows.map(r=>{const item=state.items.find(x=>Number(x.id)===Number(r.item_id));const rate=rateFor(item,store||customer||{item_margins:{}}),net=r.qty-r.r_qty-r.g_qty,base=net*rate,tax=base*Number(item?.gst_rate||0)/100;return {item_name:item?.name||"Item",sale_qty:r.qty,r_qty:r.r_qty,g_qty:r.g_qty,net_qty:net,rate,taxable_amount:base,gst_rate:item?.gst_rate||0,cgst_amount:tax/2,sgst_amount:tax/2};});const w=window.open("","_blank","width=1000,height=900");if(!w){toast("Allow pop-ups to preview the bill");return;}w.document.write(invoiceHtml(draft,items,[]));w.document.close();
}
async function saveBill(e){
  e.preventDefault();const rows=getBillRows(),calc=calculateBill(),type=currentSaleType();
  if(!$("#billBatch")?.value && type==="supermarket"){$("#billMessage").textContent="Batch No. is mandatory.";return;}
  if(!$("#billKmReading")?.value || Number($("#billKmReading").value)<0){$("#billMessage").textContent="Kilometer reading is mandatory.";return;}
  if(!$("#deliveryBoy")?.value && state.user.role!=="delivery"){$("#billMessage").textContent="Delivery By is mandatory.";return;}
  if(!$("#paymentStatus")?.value){$("#billMessage").textContent="Payment status is mandatory.";return;}
  if(type==="supermarket"&&state.user?.role==="delivery"&&!$("#billArea")?.value){$("#billMessage").textContent="Select one billing area before choosing a store.";return;}
  if(type==="supermarket"&&!storeById($("#billStore").value)){$("#billMessage").textContent="Select City, Area and Store for a supermarket bill.";return;}
  if(type==="direct"&&!$("#billCustomer").value){$("#billMessage").textContent="Select the direct customer.";return;}
  if(!rows.length){$("#billMessage").textContent="Add at least one item.";return;}
  if(rows.some(x=>x.qty<=0||x.r_qty+x.g_qty>x.qty)){$("#billMessage").textContent="Check Qty, R-Qty and G-Qty. R + G cannot exceed Qty.";return;}
  if($("#paymentStatus").value==="Paid"&&!$("#paymentMode").value){$("#billMessage").textContent="Select payment mode for a paid bill.";return;}
  const store=type==="supermarket"?storeById($("#billStore").value):null;
  const billNoEl=$("#billInvoiceNo"), enteredBillNo=billNoEl?.value.trim()||"", defaultBillNo=billNoEl?.dataset.defaultNo||state.nextInvoiceNo||"";
  if(!enteredBillNo){$("#billMessage").textContent="Invoice Number is mandatory.";return;}
  const body={sale_type:type,store_id:store?.id||null,batch_no:type==="supermarket"?($("#billBatch")?.value||store?.batch_no||""):null,billing_area:type==="supermarket"&&state.user?.role==="delivery"?$("#billArea")?.value||"":null,customer_id:type==="direct"?Number($("#billCustomer").value)||null:null,invoice_no:enteredBillNo,bill_no:$("#billManualNo")?.value.trim()||"",custom_invoice_no:Boolean(enteredBillNo && enteredBillNo!==defaultBillNo),invoice_date:$("#billDate").value,gst_no:$("#billGst").value,order_type:$("#orderType").value,bill_by:$("#billBy")?.value||"Owner",delivery_employee_id:(Number($("#deliveryBoy").value)||Number(state.user.employee_id)||null),reference_no:$("#billRef")?.value||"",note:$("#billNote").value,invoice_notes:$("#invoiceNotes").value,kilometer_reading:$("#billKmReading")?.value||"",vehicle_no:$("#billVehicleNo")?.value||"",landmark:$("#billLandmark")?.value.trim()||"",discount_mode:$("#discountPct").value==="0"&&$("#discountAmtInput").value!=="0"?"amount":"percent",discount_pct:Number($("#discountPct").value||0),discount_amount:Number($("#discountAmtInput").value||0),payment_mode:$("#paymentMode").value,payment_status:$("#paymentStatus").value,payment_date:$("#paymentDate").value,payment_reference:$("#paymentRef").value,rows};
  try{$("#billMessage").textContent="Saving bill...";const j=await api("/api/bills",{method:"POST",body:JSON.stringify(body)});$("#billMessage").textContent="";await loadData();render();toast(`Bill ${j.invoice_no} saved`);showChangeAlert("BILL CREATED",`Bill ${j.invoice_no} (${money(j.bill?.grand_total||calc.grand)}) saved & stock updated.`);const w=window.open("","_blank","width=1000,height=900");w.document.write(invoiceHtml(j.bill,j.items,j.payments));w.document.close();w.focus();}catch(err){$("#billMessage").textContent=err.message;}
}
function bindCustomerEditor(){
  outlineEditorFields($("#customerEditor"));
  $("#cancelEditor").onclick=()=>{$("#customerEditor").innerHTML="";};
  $("#printCustomerDraft")?.addEventListener("click",()=>printCustomerDetails({name:$("#cName").value,phone:$("#cPhone").value,whatsapp_no:$("#cWhatsApp").value,area:$("#cArea").value,batch_no:"Assigned after save",alternate_phone:$("#cAltPhone").value,email:$("#cEmail").value,gst_no:$("#cGst").value,pan_no:$("#cPan")?.value||"",aadhaar_no:$("#cAadhaar")?.value||"",company_name:$("#cCompany").value,contact_person:$("#cContact").value,city:$("#cCity").value,state:$("#cState").value,pincode:$("#cPin").value,address:$("#cAddress").value,notes:$("#cNotes").value}));
  $("#saveCustomer").onclick=async()=>{
    const id=$("#saveCustomer").dataset.id,b={name:$("#cName").value.trim(),phone:$("#cPhone").value,whatsapp_no:$("#cWhatsApp").value,area:$("#cArea").value.trim(),gst_no:$("#cGst").value,address:$("#cAddress").value,company_name:$("#cCompany").value,contact_person:$("#cContact").value,alternate_phone:$("#cAltPhone").value,email:$("#cEmail").value,pan_no:$("#cPan")?.value||"",aadhaar_no:$("#cAadhaar")?.value||"",city:$("#cCity").value,state:$("#cState").value,pincode:$("#cPin").value,notes:$("#cNotes").value,item_margins:Object.fromEntries([...document.querySelectorAll("[data-margin-item]")].map(x=>[x.dataset.marginItem,Number(x.value||0)]))};
    try{await api(id?`/api/customers/${id}`:"/api/customers",{method:id?"PUT":"POST",body:JSON.stringify(b)});await loadData();render();toast("Customer saved");showChangeAlert(id?"CUSTOMER UPDATED":"NEW CUSTOMER ADDED",`Customer "${b.name}" saved.`);}catch(e){toast(e.message);}
  };
}
async function deleteCustomer(id){if(!confirm("Delete this customer?"))return;try{await api(`/api/customers/${id}`,{method:"DELETE"});await loadData();render();toast("Customer deleted");showChangeAlert("CUSTOMER DELETED","Customer record deleted.");}catch(e){toast(e.message);}}
function bindStoreEditor(){
  outlineEditorFields($("#storeEditor"));
  $("#cancelMaster").onclick=()=>{$("#storeEditor").innerHTML="";};
  $("#printStoreDraft")?.addEventListener("click",()=>printStoreDetails({code_no:$("#sCodeNo")?.value,city:$("#sCity").value,area:$("#sArea").value,name:$("#sName").value,company_name:$("#sCompany").value,contact_person:$("#sContact").value,phone:$("#sPhone").value,email:$("#sEmail").value,gst_no:$("#sGst").value,pan_no:$("#sPan").value,landmark:$("#sLandmark").value,address:$("#sAddress").value,notes:$("#sNotes").value}));
  $("#saveStore").onclick=async()=>{const id=$("#saveStore").dataset.id,b={code_no:$("#sCodeNo")?.value.trim()||"",city:$("#sCity").value.trim(),area:$("#sArea").value.trim(),name:$("#sName").value.trim(),gst_no:$("#sGst").value.trim(),company_name:$("#sCompany").value,contact_person:$("#sContact").value,phone:$("#sPhone").value,whatsapp_no:$("#sWhatsApp").value,pincode:$("#sPin").value,email:$("#sEmail").value,pan_no:$("#sPan").value,landmark:$("#sLandmark").value,address:$("#sAddress").value,notes:$("#sNotes").value,item_margins:Object.fromEntries([...document.querySelectorAll("[data-margin-item]")].map(x=>[x.dataset.marginItem,Number(x.value||0)]))};try{await api(id?`/api/stores/${id}`:"/api/stores",{method:id?"PUT":"POST",body:JSON.stringify(b)});await loadData();render();toast("Store saved");showChangeAlert(id?"SUPERMARKET UPDATED":"NEW SUPERMARKET ADDED",`Supermarket "${b.name}" saved.`);}catch(e){toast(e.message);}};
}
function printStore(id){const s=state.stores.find(x=>Number(x.id)===Number(id));if(!s)return;printStoreDetails(s);}
function printStoreDetails(s){const idNo=s.code_no||('S'+String(s.id||'').padStart(4,"0"));const fields=[["ID No.",idNo],["Batch No.",s.batch_no||"Assigned after save"],["Store Name",s.name],["Company / Legal Name",s.company_name],["Contact Person",s.contact_person],["Phone",s.phone],["WhatsApp No.",s.whatsapp_no],["PIN Code",s.pincode],["Email",s.email],["Area",s.area],["City",s.city],["Landmark",s.landmark],["Address",s.address],["GSTIN",s.gst_no],["PAN",s.pan_no],["Notes",s.notes],["Item-specific margins",Object.entries(s.item_margins||{}).map(([id,p])=>`${state.items.find(i=>Number(i.id)===Number(id))?.name||`Item ${id}`} (${state.items.find(i=>Number(i.id)===Number(id))?.unit||"Unit"}): ${p}%`).join("; ")]];const w=window.open("","_blank","width=700,height=700");w.document.write(`<html><head><title>IZM HOMA Store Details</title><style>body{font:15px Arial;padding:30px;color:#0B4D4A}h1{border-bottom:3px solid #009688;padding-bottom:10px}table{width:100%;border-collapse:collapse}td{padding:10px;border-bottom:1px solid #D4E8E6}.label{font-weight:bold;width:35%}@media print{button{display:none}}</style></head><body><h1>IZM HOMA — Store Details</h1><table>${fields.map(r=>`<tr><td class="label">${r[0]}</td><td>${esc(r[1]||"—")}</td></tr>`).join("")}</table><p><button onclick="window.print()">Print</button></p></body></html>`);w.document.close();}
function printCustomerDetails(c){const fields=[["Batch No.",c.batch_no],["Name",c.name],["Company",c.company_name],["Contact Person",c.contact_person],["Phone",c.phone],["WhatsApp No.",c.whatsapp_no],["Area",c.area],["Alternate Phone",c.alternate_phone],["Email",c.email],["Address",c.address],["City",c.city],["State",c.state],["PIN Code",c.pincode],["GSTIN",c.gst_no],["PAN",c.pan_no],["Aadhaar No.",c.aadhaar_no],["Notes",c.notes],["Item-specific margins",Object.entries(c.item_margins||{}).map(([id,p])=>`${state.items.find(i=>Number(i.id)===Number(id))?.name||`Item ${id}`} (${state.items.find(i=>Number(i.id)===Number(id))?.unit||"Unit"}): ${p}%`).join("; ")]];const w=window.open("","_blank","width=700,height=700");w.document.write(`<html><head><title>IZM HOMA Customer Details</title><style>body{font:15px Arial;padding:30px;color:#0B4D4A}h1{border-bottom:3px solid #009688;padding-bottom:10px}table{width:100%;border-collapse:collapse}td{padding:10px;border-bottom:1px solid #D4E8E6}.label{font-weight:bold;width:35%}@media print{button{display:none}}</style></head><body><h1>IZM HOMA — Customer Details</h1><table>${fields.map(r=>`<tr><td class="label">${r[0]}</td><td>${esc(r[1]||"—")}</td></tr>`).join("")}</table><p><button onclick="window.print()">Print</button></p></body></html>`);w.document.close();}
async function deleteStore(id){if(!confirm("Deactivate this supermarket?"))return;try{await api(`/api/stores/${id}`,{method:"DELETE"});await loadData();render();toast("Supermarket deactivated");showChangeAlert("SUPERMARKET DEACTIVATED","Supermarket marked as deactivated.");}catch(e){toast(e.message);}}
async function reactivateStore(id){if(!confirm("Reactivate this supermarket?"))return;try{await api(`/api/stores/${id}/reactivate`,{method:"POST"});await loadData();render();toast("Supermarket reactivated");showChangeAlert("SUPERMARKET REACTIVATED","Supermarket reactivated.");}catch(e){toast(e.message);}}
function bindItemEditor(){
  outlineEditorFields($("#itemEditor"));
  $("#cancelMaster").onclick=()=>{$("#itemEditor").innerHTML="";};
  $("#saveItem").onclick=async()=>{const id=$("#saveItem").dataset.id,b={name:$("#iName").value.trim(),category:$("#iCat").value.trim(),unit:$("#iUnit").value,mrp:Number($("#iMrp").value||0),gst_rate:Number($("#iGst").value||0),reorder_level:Number($("#iReorder").value||0),stock_qty:id?Number(state.items.find(x=>Number(x.id)===Number(id))?.stock_qty||0):Number($("#iStock")?.value||0)};try{await api(id?`/api/items/${id}`:"/api/items",{method:id?"PUT":"POST",body:JSON.stringify(b)});await loadData();state.masterTab="items";render();toast("Item saved");showChangeAlert(id?"ITEM UPDATED":"NEW ITEM ADDED",`Item "${b.name}" (${b.unit}, MRP ₹${b.mrp}) saved.`);}catch(e){toast(e.message);}};
}
async function deleteItem(id){if(!confirm("Deactivate this item? It will remain in historical bills."))return;try{await api(`/api/items/${id}`,{method:"DELETE"});await loadData();render();toast("Item deactivated");showChangeAlert("ITEM DEACTIVATED","Item marked inactive.");}catch(e){toast(e.message);}}
function bindEmployeeEditor(){
  outlineEditorFields($("#employeeEditor"));$("#cancelMaster").onclick=()=>{$("#employeeEditor").innerHTML="";};let photoData=state.employees.find(e=>String(e.id)===$("#saveEmployee")?.dataset.id)?.photo_url||"";
  $("#ePhoto")?.addEventListener("change",async ev=>{const f=ev.target.files?.[0];if(!f)return;try{const img=new Image();img.src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)});await img.decode();const c=document.createElement("canvas"),scale=Math.min(1,600/Math.max(img.width,img.height));c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext("2d").drawImage(img,0,0,c.width,c.height);photoData=c.toDataURL("image/jpeg",.78);$("#ePhotoPreview").src=photoData;$("#ePhotoPreview").classList.remove("hidden");$("#ePhotoPlaceholder").classList.add("hidden");}catch{toast("Could not read that photo");}});
  $("#saveEmployee").onclick=async()=>{const id=$("#saveEmployee").dataset.id,b={name:$("#eName").value.trim(),fathers_name:$("#eFather").value.trim(),aadhaar_no:$("#eAadhaar").value.trim(),dob:$("#eDob").value,email:$("#eEmail").value.trim(),emergency_contact:$("#eEmergency").value.trim(),employment_type:$("#eEmployment").value,address:$("#eAddress").value,salary:Number($("#eSalary").value||0),joining_date:$("#eJoining").value,notes:$("#eNotes").value,active:$("#eActive").value==="1",photo_url:photoData,role:$("#eRole").value.trim(),vehicle_no:$("#eVehicleNo")?.value.trim()||"",access_role:$("#eAccess").value,phone:$("#ePhone").value.trim(),username:$("#eUser").value.trim(),password:$("#ePass").value,assigned_areas:[...document.querySelectorAll("[name=assignedArea]:checked")].map(x=>x.value)};if(!b.name){toast("Employee name is required");return;}if(!id&&(!b.username||!b.password)){toast("Username and password are required for a new employee login");return;}try{await api(id?`/api/employees/${id}`:"/api/employees",{method:id?"PUT":"POST",body:JSON.stringify(b)});await loadData();render();toast("Employee details saved");showChangeAlert(id?"EMPLOYEE UPDATED":"NEW EMPLOYEE ADDED",`Employee "${b.name}" saved.`);}catch(e){toast(e.message);}};
}
async function deleteEmployee(id){if(!confirm("Disable this employee login?"))return;try{await api(`/api/employees/${id}`,{method:"DELETE"});await loadData();render();toast("Employee disabled");showChangeAlert("EMPLOYEE DISABLED","Employee access disabled.");}catch(e){toast(e.message);}}
function bindBatchEditor(){
  outlineEditorFields($("#batchEditor"));
  $("#cancelBatch").onclick=()=>$("#batchEditor").innerHTML="";
  const calcTotal=()=>{const total=Number($("#bAtta")?.value||0)+Number($("#bMaida")?.value||0);if($("#bTotal"))$("#bTotal").value=total.toFixed(2);};$("#bAtta")?.addEventListener("input",calcTotal);$("#bMaida")?.addEventListener("input",calcTotal);$("#bProduced")?.addEventListener("change",()=>{if(!$("#saveBatch")?.dataset.id){const d=$("#bProduced").value.replaceAll("-","");$("#bNo").value=`Auto: SL-${d}-###`;}});
  $("#saveBatch").onclick=async()=>{const id=$("#saveBatch").dataset.id,b={batch_no:id?$("#bNo").value.trim():"",item_id:Number($("#bItem").value),quantity:Number($("#bQty").value||0),atta_kg:Number($("#bAtta").value||0),maida_kg:Number($("#bMaida").value||0),total_kg:Number($("#bAtta").value||0)+Number($("#bMaida").value||0),produced_on:$("#bProduced").value,expiry_on:$("#bExpiry").value,notes:$("#bNotes").value};try{await api(id?`/api/batches/${id}`:"/api/batches",{method:id?"PUT":"POST",body:JSON.stringify(b)});await loadData();render();toast("Batch saved");showChangeAlert(id?"BATCH UPDATED":"NEW BATCH ADDED",`Production batch (${num(b.quantity)} units) saved.`);}catch(e){toast(e.message);}};
}
async function deleteBatch(id){if(!confirm("Delete this batch?"))return;try{await api(`/api/batches/${id}`,{method:"DELETE"});await loadData();render();toast("Batch deleted");showChangeAlert("BATCH DELETED","Production batch deleted.");}catch(e){toast(e.message);}}

async function saveDelivery(){
  const bill=Number($("#dBill").value),emp=Number($("#dEmp").value);if(!bill||!emp){toast("Select bill and delivery boy");return;}
  try{await api("/api/deliveries",{method:"POST",body:JSON.stringify({bill_id:bill,employee_id:emp,status:$("#dStatus").value,delivery_date:$("#dDate").value,notes:$("#dNotes").value})});await loadData();render();toast("Delivery assigned");showChangeAlert("DELIVERY ASSIGNED","Bill assigned for delivery.");}catch(e){toast(e.message);}
}
async function updateDelivery(id){
  const s=document.querySelector(`[data-dstatus="${id}"]`).value;
  try{await api(`/api/deliveries/${id}`,{method:"PUT",body:JSON.stringify({status:s,delivery_date:today()})});await loadData();render();toast("Delivery updated");showChangeAlert("DELIVERY STATUS UPDATED",`Delivery status changed to "${s}".`);}catch(e){toast(e.message);}
}
async function saveStockGst(id){
  const item=state.items.find(x=>Number(x.id)===Number(id));if(!item)return;
  const gst=Number(document.querySelector(`[data-stock-gst="${id}"]`).value||0);
  try{await api(`/api/items/${id}`,{method:"PUT",body:JSON.stringify({name:item.name,category:item.category,unit:item.unit,mrp:Number(item.mrp||0),gst_rate:gst,reorder_level:Number(item.reorder_level||0),stock_qty:Number(item.stock_qty||0)})});await loadData();render();toast("GST updated");showChangeAlert("GST UPDATED",`GST for "${item.name}" updated to ${gst}%.`);}catch(e){toast(e.message);}
}
async function adjustStock(){
  const q=Number($("#adjQty").value||0);if(!q){toast("Enter a non-zero adjustment");return;}
  const item=state.items.find(x=>Number(x.id)===Number($("#adjItem").value));
  try{await api("/api/stock/adjust",{method:"POST",body:JSON.stringify({item_id:Number($("#adjItem").value),quantity:q,note:$("#adjNote").value})});await loadData();render();toast("Stock adjusted");showChangeAlert("STOCK ADJUSTED",`${item?.name||"Item"} stock adjusted by ${q>0?"+"+q:q}.`);}catch(e){toast(e.message);}
}
function bindExpenseEditor(){
  outlineEditorFields($("#expenseEditor"));
  $("#cancelExpense").onclick=()=>$("#expenseEditor").innerHTML="";
  $("#saveExpense").onclick=async()=>{const id=$("#saveExpense").dataset.id,b={title:$("#xTitle").value.trim(),category:$("#xCat").value,amount:Number($("#xAmt").value||0),expense_date:$("#xDate").value,notes:$("#xNotes").value,expense_by:$("#xBy").value,paid_to:$("#xPaidTo").value,payment_mode:$("#xMode").value,payment_status:$("#xStatus").value,reference_no:$("#xRef").value,receipt_no:$("#xReceipt").value,tax_amount:Number($("#xTax").value||0),approved_by:$("#xApproved").value};try{await api(id?`/api/expenses/${id}`:"/api/expenses",{method:id?"PUT":"POST",body:JSON.stringify(b)});await loadData();render();toast("Expense saved");showChangeAlert(id?"EXPENSE UPDATED":"EXPENSE ADDED",`Expense "${b.title}" (${money(b.amount)}) saved.`);}catch(e){toast(e.message);}};
}
async function deleteExpense(id){if(!confirm("Delete this expense?"))return;try{await api(`/api/expenses/${id}`,{method:"DELETE"});await loadData();render();toast("Expense deleted");showChangeAlert("EXPENSE DELETED","Expense record deleted.");}catch(e){toast(e.message);}}

$("#menuToggle")?.addEventListener("click",toggleMobileNav);
$("#navScrim")?.addEventListener("click",closeMobileNav);
$("#loginForm").onsubmit=async e=>{e.preventDefault();$("#err").textContent="";try{const j=await api("/api/login",{method:"POST",body:JSON.stringify({username:$("#user").value.trim(),password:$("#pass").value})});state.user=j.user;await loadData();startApp();}catch(err){$("#err").textContent=err.message||"Login failed.";}};
$("#logout").onclick=async()=>{try{await api("/api/logout",{method:"POST",body:"{}"})}catch{}location.reload();};
async function startApp(){
  if(!state.user){try{const j=await api("/api/me");state.user=j.user;}catch{return}}
  if(!state.user)return;
  $("#login").classList.add("hidden");$("#app").classList.remove("hidden");$("#who").textContent=state.user.display_name||state.user.username;$("#topWho").textContent=state.user.display_name||state.user.username;$("#roleText").textContent=state.user.role==="owner"?"Owner":state.user.role==="manager"?"Manager":state.user.role==="dispatch"?"Dispatch Person":"Delivery Person";$("#avatar").textContent=(state.user.display_name||state.user.username||"A")[0].toUpperCase();if(state.user.role==="dispatch"&&state.page==="dashboard")state.page="dispatch";render();if(state.user.role==="delivery"){let pollBusy=false;setInterval(async()=>{if(pollBusy||document.hidden||state.page!=="dashboard")return;pollBusy=true;try{const before=state.deliveries.length;const j=await api("/api/bootstrap");const incoming=j.deliveries||[];if(incoming.length>before)toast("New delivery task assigned — refresh when ready");state.deliveries=incoming;/* Do not replace page DOM or overwrite in-progress billing form while polling. */}catch{}finally{pollBusy=false;}},60000);}
}
(async()=>{try{const j=await api("/api/me");state.user=j.user;await loadData();startApp();}catch{}})();

1
const DEFAULT_USER = "admin";
const SESSION_DAYS = 7;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/api/health") return json({ ok: true, service: "IZM HOMA Business Control" });

      if (url.pathname === "/api/login" && request.method === "POST") return login(request, env);
      if (url.pathname === "/api/logout" && request.method === "POST") return logout(request, env);
      if (url.pathname === "/api/me") return me(request, env);

      const protectedRoutes = await routeProtected(request, env, url);
      if (protectedRoutes) return protectedRoutes;

      const assetResp = await env.ASSETS.fetch(request);
      const ct = assetResp.headers.get("content-type") || "";
      if (ct.includes("text/html") || url.pathname === "/" || url.pathname.endsWith(".html")) {
        const headers = new Headers(assetResp.headers);
        headers.set("cache-control", "no-store, no-cache, must-revalidate");
        return new Response(assetResp.body, { status: assetResp.status, headers });
      }
      return assetResp;
    } catch (e) {
      console.error(e);
      return json({ ok: false, error: e?.message || "Server error" }, 500);
    }
  }
};

async function routeProtected(request, env, url) {
  const u = await getSession(request, env);
  if (!u) {
    if (url.pathname.startsWith("/api/")) return json({ ok: false, error: "Not authenticated" }, 401);
    return null;
  }

  const p = url.pathname;
  const method = request.method;

  if (p === "/api/bootstrap" && method === "GET") return bootstrap(env, u);
  if (p === "/api/attendance/my" && method === "GET") {
    if (u.role !== "delivery") return json({ error: "Delivery staff access required" }, 403);
    return getMyAttendance(env, u);
  }
  if (p === "/api/attendance/check-in" && method === "POST") {
    if (u.role !== "delivery") return json({ error: "Delivery staff access required" }, 403);
    return createAttendanceCheckIn(request, env, u);
  }
  if (p === "/api/attendance/check-out" && method === "POST") {
    if (u.role !== "delivery") return json({ error: "Delivery staff access required" }, 403);
    return createAttendanceCheckOut(env, u);
  }
  if (p === "/api/attendance/leaves" && method === "POST") {
    if (u.role !== "delivery") return json({ error: "Delivery staff access required" }, 403);
    return createAttendanceLeave(request, env, u);
  }
  if (p === "/api/attendance/admin" && method === "GET") {
    return ownerOnly(u, () => getAttendanceAdminData(env, url));
  }
  const attendanceLeaveMatch = p.match(/^\/api\/attendance\/leaves\/(\d+)$/);
  if (attendanceLeaveMatch && method === "PUT") {
    return ownerOnly(u, () => reviewAttendanceLeave(request, env, u, Number(attendanceLeaveMatch[1])));
  }
  if (p === "/api/delivery-notes" && method === "GET") return getDeliveryNotes(env, u);
  if (p === "/api/delivery-notes" && method === "PUT") return saveDeliveryNotes(request, env, u);
  if (p === "/api/delivery-temp-note" && method === "GET") return getDeliveryTempNote(env,u);
  if (p === "/api/delivery-temp-note" && method === "PUT") return saveDeliveryTempNote(request,env,u);
  if (p === "/api/delivery-vehicle" && method === "PUT") return saveDeliveryVehicle(request,env,u);

  if (p === "/api/customers") {
    if (method === "GET") return listCustomers(env, u);
    if (method === "POST") return (u.role === "delivery" ? createCustomer(request, env, u) : ownerOnly(u, () => createCustomer(request, env, u)));
  }
  let m = p.match(/^\/api\/customers\/(\d+)$/);
  if (m) {
    if (method === "PUT") return ownerOnly(u, () => updateCustomer(request, env, Number(m[1])));
    if (method === "DELETE") return ownerOnly(u, () => deleteCustomer(env, Number(m[1])));
  }

  if (p === "/api/stores") {
    if (method === "GET") return listStores(env, u);
    if (method === "POST") return ownerOnly(u, () => createStore(request, env));
  }
  m = p.match(/^\/api\/stores\/(\d+)\/delivery-edit$/);
  if (m && method === "PUT") {
    if (u.role !== "delivery") return json({ error: "Delivery staff access required" }, 403);
    return updateStoreForDelivery(request, env, Number(m[1]), u);
  }
  m = p.match(/^\/api\/stores\/(\d+)$/);
  if (m) {
    if (method === "PUT") return ownerOnly(u, () => updateStore(request, env, Number(m[1])));
    if (method === "DELETE") return ownerOnly(u, () => deleteStore(env, Number(m[1])));
  }
  let mStoreAct = p.match(/^\/api\/stores\/(\d+)\/reactivate$/);
  if (mStoreAct && method === "POST") return ownerOnly(u, () => reactivateStore(env, Number(mStoreAct[1])));

  if (p === "/api/factory-dispatches") {
    if (method === "GET") return listFactoryDispatches(request, env, u);
    if (method === "POST") return createFactoryDispatch(request, env, u);
  }
  m = p.match(/^\/api\/factory-dispatches\/(\d+)$/);
  if (m) {
    if (method === "GET") return getFactoryDispatch(env, Number(m[1]), u);
    if (method === "DELETE") return ownerOnly(u, () => deleteFactoryDispatch(env, Number(m[1]), u));
  }

  if (p === "/api/items") {
    if (method === "GET") return listItems(env);
    if (method === "POST") return ownerOnly(u, () => createItem(request, env));
  }

  if (p === "/api/batches") {
    if (method === "GET") return listBatches(env);
    if (method === "POST") return ownerOnly(u, () => createBatch(request, env));
  }
  if (p === "/api/production-old-stock") {
    if (method === "GET") return ownerOnly(u, () => listProductionOldStock(env));
    if (method === "PUT") return ownerOnly(u, () => saveProductionOldStock(request, env));
  }
  m = p.match(/^\/api\/batches\/(\d+)$/);
  if (m) {
    if (method === "PUT") return ownerOnly(u, () => updateBatch(request, env, Number(m[1])));
    if (method === "DELETE") return ownerOnly(u, () => deleteBatch(env, Number(m[1])));
  }
  m = p.match(/^\/api\/items\/(\d+)$/);
  if (m) {
    if (method === "PUT") return ownerOnly(u, () => updateItem(request, env, Number(m[1])));
    if (method === "DELETE") return ownerOnly(u, () => deleteItem(env, Number(m[1])));
  }

  if (p === "/api/employees") {
    if (method === "GET") return listEmployees(env, u);
    if (method === "POST") return ownerOnly(u, () => createEmployee(request, env));
  }
  m = p.match(/^\/api\/employees\/(\d+)$/);
  if (m) {
    if (method === "PUT") return ownerOnly(u, () => updateEmployee(request, env, Number(m[1])));
    if (method === "DELETE") return ownerOnly(u, () => deleteEmployee(env, Number(m[1])));
  }

  if (p === "/api/expenses") {
    if (method === "GET") return listExpenses(env);
    if (method === "POST") return ownerOnly(u, () => createExpense(request, env));
  }
  m = p.match(/^\/api\/expenses\/(\d+)$/);
  if (m) {
    if (method === "PUT") return ownerOnly(u, () => updateExpense(request, env, Number(m[1])));
    if (method === "DELETE") return ownerOnly(u, () => deleteExpense(env, Number(m[1])));
  }

  if (p === "/api/stock" && method === "GET") return listStock(env);
  if (p === "/api/delivery-stock" && method === "GET") return listDeliveryStock(env,u,url);
  if (p === "/api/delivery-stock" && method === "POST") return saveDeliveryStock(request,env,u);
  if (p === "/api/delivery-stock/summary" && method === "GET") return getDeliveryStockSummary(env,u,url);
  if (p === "/api/stock/adjust" && method === "POST") return ownerOnly(u, () => adjustStock(request, env));

  if (p === "/api/deliveries") {
    if (method === "GET") return listDeliveries(env, u);
    if (method === "POST") return ownerOnly(u, () => createDelivery(request, env));
  }
  if (p === "/api/manual-challans") {
    if (method === "GET") return ownerOnly(u, () => listManualChallans(env));
    if (method === "POST") return ownerOnly(u, () => createManualChallan(request, env, u));
  }
  m = p.match(/^\/api\/deliveries\/(\d+)$/);
  if (m && method === "PUT") return deliveryUpdate(request, env, u, Number(m[1]));

  if (p === "/api/payments" && method === "GET") return listPayments(env);
  m = p.match(/^\/api\/bills\/(\d+)\/payment$/);
  if (m && method === "PUT") return updateBillPayment(request, env, u, Number(m[1]));
  m = p.match(/^\/api\/bills\/(\d+)$/);
  if (m && method === "PUT") return ownerOnly(u, () => updateBillDetails(request, env, Number(m[1]), u));

  if (p === "/api/bills/next-no" && method === "GET") return json({ok:true,next_invoice_no:await getNextInvoiceNo(env)});
  if (p === "/api/bills" && method === "GET") return listBills(env, u);
  if (p === "/api/bills" && method === "POST") return createBill(request, env, u);
  if (p === "/api/activity" && method === "GET") return ownerOnly(u, () => listActivity(env));
  m = p.match(/^\/api\/bills\/(\d+)$/);
  if (m && method === "GET") return getBill(env, Number(m[1]), u);
  m = p.match(/^\/api\/bills\/(\d+)\/cancel$/);
  if (m && method === "POST") return ownerOnly(u, () => cancelBill(env, Number(m[1]), u));

  if (p === "/api/reports/summary" && method === "GET") return reports(env, url);
  if (p === "/api/dashboard/metrics" && method === "GET") return dashboardMetrics(env, url);

  return null;
}

function ownerOnly(u, fn) {
  if (!["owner", "manager"].includes(u.role)) return json({ ok: false, error: "Owner or manager access required" }, 403);
  return fn();
}

async function login(request, env) {
  const body = await request.json().catch(() => ({}));
  const username = String(body.username || "").trim();
  const password = String(body.password || "");
  if (!username || !password) return json({ ok: false, error: "Username and password are required" }, 400);

  const adminUser = env.ADMIN_USER || DEFAULT_USER;
  if (username === adminUser && env.ADMIN_PASSWORD && password === env.ADMIN_PASSWORD) {
    return createSession(env, { username, role: "owner", display_name: "Owner", employee_id: null });
  }

  const account = await env.DB.prepare(
    "SELECT ua.*, e.name display_name FROM user_accounts ua LEFT JOIN employees e ON e.id=ua.employee_id WHERE ua.username=? AND ua.active=1"
  ).bind(username).first();

  if (!account || !(await verifyPassword(password, account.password_hash))) {
    return json({ ok: false, error: "Invalid username or password" }, 403);
  }
  return createSession(env, {
    username: account.username,
    role: account.role,
    display_name: account.display_name || account.username,
    employee_id: account.employee_id || null
  });
}

async function createSession(env, user) {
  const token = crypto.randomUUID() + crypto.randomUUID();
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  let activityId = null;
  try { const a = await env.DB.prepare("INSERT INTO login_activity(username,display_name,role,login_at) VALUES(?,?,?,datetime('now','localtime')) RETURNING id").bind(user.username, user.display_name, user.role).first(); activityId = a?.id || null; } catch (e) { }
  await env.DB.prepare(
    "INSERT INTO sessions(token,username,role,display_name,expires_at,activity_id) VALUES(?,?,?,?,?,?)"
  ).bind(token, user.username, user.role, user.display_name, expires, activityId).run();
  return new Response(JSON.stringify({ ok: true, user }), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "set-cookie": `izm_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`
    }
  });
}
async function logout(request, env) {
  const token = sessionToken(request);
  if (token) {
    try { await env.DB.prepare("UPDATE login_activity SET logout_at=datetime('now','localtime'),duration_seconds=MAX(0,CAST((julianday(datetime('now','localtime'))-julianday(login_at))*86400 AS INTEGER)) WHERE id=(SELECT activity_id FROM sessions WHERE token=?) AND logout_at IS NULL").bind(token).run(); } catch (e) { }
    await env.DB.prepare("DELETE FROM sessions WHERE token=?").bind(token).run();
  }
  return new Response(JSON.stringify({ ok: true }), {
    headers: { "content-type": "application/json", "set-cookie": "izm_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0" }
  });
}
async function me(request, env) {
  const u = await getSession(request, env);
  if (!u) return json({ ok: false, error: "Not authenticated" }, 401);
  return json({ ok: true, user: { username: u.username, display_name: u.display_name || u.username, role: u.role, employee_id: u.employee_id || null } });
}
function sessionToken(request) {
  const c = request.headers.get("cookie") || "";
  const m = c.match(/(?:^|;\s*)izm_session=([^;]+)/);
  return m ? m[1] : null;
}
async function getSession(request, env) {
  const t = sessionToken(request);
  if (!t) return null;
  const r = await env.DB.prepare(
    "SELECT s.*, ua.employee_id FROM sessions s LEFT JOIN user_accounts ua ON ua.username=s.username WHERE s.token=? AND s.expires_at>datetime('now')"
  ).bind(t).first();
  return r || null;
}
async function verifyPassword(password, hash) {
  return hash === await hashPassword(password);
}
async function hashPassword(password) {
  const data = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function getDeliveryNotesData(env, u) {
  if (u.role === "delivery") return (await env.DB.prepare("SELECT e.id employee_id,e.name employee_name,COALESCE(n.note,'') note,n.updated_at FROM employees e LEFT JOIN delivery_notes n ON n.employee_id=e.id WHERE e.id=?").bind(Number(u.employee_id)).all()).results;
  return (await env.DB.prepare("SELECT e.id employee_id,e.name employee_name,COALESCE(n.note,'') note,n.updated_at FROM employees e LEFT JOIN delivery_notes n ON n.employee_id=e.id WHERE e.active=1 ORDER BY e.name").all()).results;
}
async function getDeliveryNotes(env, u) { return json({ ok: true, notes: await getDeliveryNotesData(env, u) }); }
async function saveDeliveryNotes(req, env, u) {
  const b = await req.json(); const employeeId = u.role === "delivery" ? Number(u.employee_id) : Number(b.employee_id);
  if (!employeeId) return json({ error: "Select a delivery person" }, 400);
  if (u.role !== "delivery" && !['owner', 'manager'].includes(u.role)) return json({ error: "Not permitted" }, 403);
  const note = String(b.note || "").slice(0, 10000);
  await env.DB.prepare("INSERT INTO delivery_notes(employee_id,note,updated_at) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(employee_id) DO UPDATE SET note=excluded.note,updated_at=CURRENT_TIMESTAMP").bind(employeeId, note).run();
  return json({ ok: true, notes: await getDeliveryNotesData(env, u) });
}

async function getDeliveryTempNoteData(env, u) {
  const empId = Number(u.employee_id || 0);
  if (!empId) return null;
  const nowIso = new Date().toISOString();
  try {
    await env.DB.prepare("DELETE FROM delivery_temp_notes WHERE expires_at <= ?").bind(nowIso).run();
    const row = await env.DB.prepare("SELECT employee_id, note, updated_at, expires_at FROM delivery_temp_notes WHERE employee_id=? AND expires_at > ?").bind(empId, nowIso).first();
    return row || null;
  } catch (e) {
    return null;
  }
}
async function getDeliveryTempNote(env, u) {
  return json({ ok: true, tempNote: await getDeliveryTempNoteData(env, u) });
}
async function saveDeliveryTempNote(req, env, u) {
  const b = await req.json();
  const employeeId = u.role === "delivery" ? Number(u.employee_id) : Number(b.employee_id || u.employee_id || 0);
  if (!employeeId) return json({ error: "Delivery employee required" }, 400);
  if (u.role !== "delivery" && !["owner", "manager"].includes(u.role)) return json({ error: "Not permitted" }, 403);
  const note = String(b.note || "").slice(0, 10000);
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  await env.DB.prepare("DELETE FROM delivery_temp_notes WHERE expires_at <= ?").bind(nowIso).run();
  if (!note.trim()) {
    await env.DB.prepare("DELETE FROM delivery_temp_notes WHERE employee_id=?").bind(employeeId).run();
    return json({ ok: true, tempNote: null });
  }
  const existing = await env.DB.prepare("SELECT expires_at FROM delivery_temp_notes WHERE employee_id=? AND expires_at > ?").bind(employeeId, nowIso).first();
  const expiresAt = existing?.expires_at || new Date(now + 24 * 60 * 60 * 1000).toISOString();
  await env.DB.prepare("INSERT INTO delivery_temp_notes(employee_id, note, updated_at, expires_at) VALUES(?,?,CURRENT_TIMESTAMP,?) ON CONFLICT(employee_id) DO UPDATE SET note=excluded.note, updated_at=CURRENT_TIMESTAMP, expires_at=excluded.expires_at").bind(employeeId, note, expiresAt).run();
  return json({ ok: true, tempNote: await env.DB.prepare("SELECT employee_id, note, updated_at, expires_at FROM delivery_temp_notes WHERE employee_id=?").bind(employeeId).first() });
}
async function saveDeliveryVehicle(req, env, u) {
  const b = await req.json();
  const employeeId = u.role === "delivery" ? Number(u.employee_id) : Number(b.employee_id || 0);
  if (!employeeId) return json({ error: "Delivery employee required" }, 400);
  if (u.role !== "delivery" && !["owner", "manager"].includes(u.role)) return json({ error: "Not permitted" }, 403);
  const vehicleNo = String(b.vehicle_no || "").trim().slice(0, 40) || null;
  await env.DB.prepare("UPDATE employees SET vehicle_no=? WHERE id=?").bind(vehicleNo, employeeId).run();
  return json({ ok: true, vehicle_no: vehicleNo || "" });
}
async function getNextInvoiceNo(env) {
  const seq = await env.DB.prepare("SELECT last_no FROM invoice_sequences WHERE id=1").first();
  let nextNo = Number(seq?.last_no || 0) + 1;
  while (true) {
    const candidate = `IH-${String(nextNo).padStart(6, "0")}`;
    const exists = await env.DB.prepare("SELECT 1 FROM bills WHERE invoice_no=? LIMIT 1").bind(candidate).first();
    if (!exists) return candidate;
    nextNo++;
  }
}

async function bootstrap(env, u) {
  const [customers,items,employees,stores,bills,expenses,deliveries,batches,stats,deliveryNotes,factoryDispatches,deliveryTempNote,nextInvoiceNo,selfEmp,oldStock] = await Promise.all([
    listCustomersDataForUser(env,u),
    listItemsData(env),
    listEmployeesDataForUser(env, u),
    listStoresDataForUser(env, u),
    listBillsData(env, u),
    listExpensesData(env),
    listDeliveriesData(env, u),
    listBatchesData(env),
    getStats(env),
    getDeliveryNotesData(env,u),
    ["owner","manager","dispatch"].includes(u.role)?listFactoryDispatchesData(env,{limit:100}):Promise.resolve([]),
    getDeliveryTempNoteData(env,u),
    getNextInvoiceNo(env),
    u.employee_id ? env.DB.prepare("SELECT vehicle_no,assigned_areas FROM employees WHERE id=?").bind(u.employee_id).first() : Promise.resolve(null),
    listProductionOldStockData(env)
  ]);
  return json({ok:true,user:{username:u.username,display_name:u.display_name,role:u.role,employee_id:u.employee_id||null,vehicle_no:selfEmp?.vehicle_no||"",assigned_areas:selfEmp?.assigned_areas||""},
    customers,items,employees,stores,bills,expenses,deliveries,batches,stats,deliveryNotes,factoryDispatches,deliveryTempNote,nextInvoiceNo,oldStock});
}

async function listStoresDataForUser(env, u) {
  let a = await listStoresData(env);
  if (u.role !== "delivery") return a;
  a = a.filter(s => s.active !== 0);
  const e = await env.DB.prepare("SELECT assigned_areas FROM employees WHERE id=?").bind(u.employee_id).first();
  const rawCodes = String(e?.assigned_areas || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  if (!rawCodes.length) return a;
  return a.filter(s => storeAuthorizedForDelivery(s,rawCodes));
}

async function listCustomersData(env) {
  const rows = (await env.DB.prepare("SELECT * FROM customers ORDER BY name").all()).results;
  return attachMargins(env, rows, "customer_item_margins", "customer_id");
}
async function attachMargins(env, rows, tableName, ownerColumn) {
  if (!rows.length) return rows;
  const margins = (await env.DB.prepare(`SELECT ${ownerColumn} owner_id,item_id,margin_pct FROM ${tableName}`).all()).results;
  const map = {}; for (const m of margins) { (map[m.owner_id] ||= {})[m.item_id] = Number(m.margin_pct || 0); }
  return rows.map(r => ({ ...r, item_margins: map[r.id] || {} }));
}
async function saveMargins(env, tableName, ownerColumn, ownerId, margins) {
  if (!margins || typeof margins !== 'object') return;
  const stmts = [];
  for (const [itemId, value] of Object.entries(margins)) {
    const id = Number(itemId), pct = Number(value);
    if (Number.isFinite(id) && id > 0 && Number.isFinite(pct)) stmts.push(env.DB.prepare(`INSERT INTO ${tableName}(${ownerColumn},item_id,margin_pct,updated_at) VALUES(?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(${ownerColumn},item_id) DO UPDATE SET margin_pct=excluded.margin_pct,updated_at=CURRENT_TIMESTAMP`).bind(ownerId, id, Math.min(100, Math.max(0, pct))));
  }
  if (stmts.length) await env.DB.batch(stmts);
}
async function listCustomers(env, u) { return json({ ok: true, customers: await listCustomersDataForUser(env, u) }); }
async function listCustomersDataForUser(env, u) {
  const rows = await listCustomersData(env); if (u.role !== "delivery") return rows;
  const emp = await env.DB.prepare("SELECT assigned_areas FROM employees WHERE id=?").bind(u.employee_id).first();
  const codes = String(emp?.assigned_areas || "").split(",").map(x => x.trim().toUpperCase()).filter(Boolean);
  return rows.filter(c => codes.some(code => String(c.batch_no || "").toUpperCase().startsWith(code)));
}
async function createCustomer(req, env, user = null) {
  const b = await req.json();
  if (!String(b.name || "").trim()) return json({ error: "Customer name is required" }, 400);
  if (!String(b.city || "").trim() || !String(b.area || "").trim()) return json({ error: "Customer city and area are required to assign a locality batch number" }, 400);
  if (user?.role === "delivery") {
    const emp = await env.DB.prepare("SELECT assigned_areas FROM employees WHERE id=?").bind(user.employee_id).first();
    const codes = String(emp?.assigned_areas || "").split(",").map(x => x.trim().toUpperCase()).filter(Boolean);
    const candidate = areaBatchCode(b.city || "", b.area || "").toUpperCase();
    if (!codes.some(code => candidate.startsWith(code))) return json({ error: "You can add customers only in your assigned localities" }, 403);
  }
  const batchNo = await nextCustomerBatchNo(env, b.city || "", b.area || "");
  const r = await env.DB.prepare(
    `INSERT INTO customers(name,phone,customer_type,address,gst_no,email,alternate_phone,aadhaar_no,pan_no,company_name,contact_person,city,state,pincode,notes,area,batch_no,whatsapp_no)
     VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING *`
  ).bind(String(b.name).trim(), b.phone || null, b.customer_type || "Individual", b.address || null, b.gst_no || null, b.email || null, b.alternate_phone || null, b.aadhaar_no || null, b.pan_no || null, b.company_name || null, b.contact_person || null, b.city || null, b.state || null, b.pincode || null, b.notes || null, b.area || null, batchNo, b.whatsapp_no || null).first();
  await saveMargins(env, "customer_item_margins", "customer_id", r.id, b.item_margins);
  return json({ ok: true, customer: (await listCustomersData(env)).find(x => x.id === r.id) });
}
async function updateCustomer(req, env, id) {
  const b = await req.json();
  if (!String(b.name || "").trim()) return json({ error: "Customer name is required" }, 400);
  if (!String(b.city || "").trim() || !String(b.area || "").trim()) return json({ error: "Customer city and area are required to assign a locality batch number" }, 400);
  const old = await env.DB.prepare("SELECT city,area,batch_no FROM customers WHERE id=?").bind(id).first();
  const batchNo = old && String(old.city || "") === String(b.city || "") && String(old.area || "") === String(b.area || "") && old.batch_no ? old.batch_no : await nextCustomerBatchNo(env, b.city || "", b.area || "", id);
  const r = await env.DB.prepare(
    `UPDATE customers SET name=?,phone=?,customer_type=?,address=?,gst_no=?,email=?,alternate_phone=?,aadhaar_no=?,pan_no=?,company_name=?,contact_person=?,city=?,state=?,pincode=?,notes=?,area=?,batch_no=?,whatsapp_no=? WHERE id=? RETURNING *`
  ).bind(String(b.name).trim(), b.phone || null, b.customer_type || "Individual", b.address || null, b.gst_no || null, b.email || null, b.alternate_phone || null, b.aadhaar_no || null, b.pan_no || null, b.company_name || null, b.contact_person || null, b.city || null, b.state || null, b.pincode || null, b.notes || null, b.area || null, batchNo, b.whatsapp_no || null, id).first();
  if (r) await saveMargins(env, "customer_item_margins", "customer_id", id, b.item_margins);
  return r ? json({ ok: true, customer: (await listCustomersData(env)).find(x => x.id === id) }) : json({ error: "Customer not found" }, 404);
}
async function deleteCustomer(env, id) {
  const used = await env.DB.prepare("SELECT COUNT(*) c FROM bills WHERE customer_id=? AND status!='Cancelled'").bind(id).first();
  if (Number(used?.c || 0) > 0) return json({ error: "Customer has billing history and cannot be deleted. Edit it instead." }, 409);
  await env.DB.prepare("DELETE FROM customers WHERE id=?").bind(id).run();
  return json({ ok: true });
}


function areaBatchCode(city, area) {
  const a = String(area || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  const known = { "banashankari": "BNS", "frazer town": "FT", "koramangala": "KOR", "madiwala": "MDW", "rt nagar": "RTN", "shivajinagar": "SVJ", "rajajinagar": "RJN", "bel road": "BEL", "kammanhalli": "KMH", "richmond town": "RCT", "austin town": "AST", "indiranagar": "IND", "jss layout": "JSS", "chamarajapuram": "CHA", "royapetah": "RYP", "anna nagar": "ANN", "nungambakkam": "NGB", "sao tome panaji": "STP", "campel panaji": "CPP" };
  const c = String(city || "").toLowerCase();
  const isBengaluru = c.includes("bengaluru") || c.includes("bangalore");
  if (isBengaluru && known[a]) return known[a];
  if (isBengaluru && a) { const words = a.split(/\s+/).filter(Boolean); const code = words.length > 1 ? words.map(w => w[0]).join("").slice(0, 3).toUpperCase() : words[0].slice(0, 3).toUpperCase(); if (code) return code; }
  const cityCode = c.includes("chennai") ? "CHN" : c.includes("goa") ? "GOA" : c.includes("mysore") ? "MYS" : c.includes("mumbai") ? "MUM" : isBengaluru ? "BLR" : (String(city || "CITY").replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 3) || "OTH");
  return cityCode;
}
function storeMatchesDeliveryArea(store, code) {
  const normalized=String(code||"").trim().toUpperCase();
  if(normalized==="LUL")return /bengaluru|bangalore/i.test(String(store.city||""))&&/lulu/i.test(String(store.name||""));
  return Boolean(normalized)&&String(store.batch_no||"").toUpperCase().startsWith(normalized);
}
function storeAuthorizedForDelivery(store, codes) {
  return codes.some(code=>{
    if(storeMatchesDeliveryArea(store,code))return true;
    const batch=String(store.batch_no||"").toLowerCase();
    const area=String(store.area||"").toLowerCase();
    const city=String(store.city||"").toLowerCase();
    const normalized=String(code||"").toLowerCase();
    return batch.startsWith(normalized)||area.includes(normalized)||(Boolean(area)&&normalized.includes(area))||city.includes(normalized);
  });
}
async function nextBatchNoForArea(env, city, area, excludeStoreId = null, excludeCustomerId = null) {
  const code = areaBatchCode(city, area);
  const stores = (await env.DB.prepare("SELECT batch_no FROM stores WHERE active=1 AND (? IS NULL OR id<>?)").bind(excludeStoreId, excludeStoreId).all()).results;
  const customers = (await env.DB.prepare("SELECT batch_no FROM customers WHERE (? IS NULL OR id<>?)").bind(excludeCustomerId, excludeCustomerId).all()).results;
  let max = 0; for (const r of [...stores, ...customers]) { const m = String(r.batch_no || "").match(new RegExp("^" + code + "(\\d+)$")); if (m) max = Math.max(max, Number(m[1])); }
  return code + (max + 1);
}
async function nextStoreBatchNo(env, city, area, excludeId = null) { return nextBatchNoForArea(env, city, area, excludeId, null); }
async function nextCustomerBatchNo(env, city, area, excludeId = null) { return nextBatchNoForArea(env, city, area, null, excludeId); }

async function listStoresData(env) {
  const rows = (await env.DB.prepare("SELECT * FROM stores WHERE lower(city)!='direct' ORDER BY city,area,name").all()).results;
  return attachMargins(env, rows, "store_item_margins", "store_id");
}
async function listStores(env, u) {
  let stores = await listStoresData(env);
  if (u.role === "delivery") {
    const emp = await env.DB.prepare("SELECT assigned_areas FROM employees WHERE id=?").bind(u.employee_id).first();
    const rawCodes = String(emp?.assigned_areas || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
    if (rawCodes.length) stores = stores.filter(s => storeAuthorizedForDelivery(s,rawCodes));
  }
  return json({ ok: true, stores });
}
async function dummyGstForStore(env, city, area) {
  const stateCode = /chennai/i.test(String(city)) ? '33' : /goa/i.test(String(city)) ? '30' : /mumbai|maharashtra/i.test(String(city)) ? '27' : '29';
  const count = await env.DB.prepare("SELECT COUNT(*) n FROM stores").first();
  // Clearly marked placeholder only; this is not a valid/verified GSTIN.
  return `${stateCode}DUMMY${String(Number(count?.n || 0) + 1).padStart(4, '0')}X1Z5`;
}
async function createStore(req, env) {
  const b = await req.json();
  if (!b.city || !b.area || !b.name) return json({ error: "City, area and store name are required" }, 400);
  try {
    const batchNo = await nextStoreBatchNo(env, b.city.trim(), b.area.trim());
    const gstNo = String(b.gst_no || await dummyGstForStore(env, b.city, b.area)).trim();
    const codeNo = String(b.code_no || "").trim() || null;
    const r = await env.DB.prepare(`INSERT INTO stores(city,area,name,margin_pct,batch_no,gst_no,contact_person,phone,email,address,pan_no,company_name,notes,whatsapp_no,pincode,code_no,landmark) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING *`)
      .bind(b.city.trim(), b.area.trim(), b.name.trim(), Number(b.margin_pct || 0), batchNo, gstNo, b.contact_person || null, b.phone || null, b.email || null, b.address || null, b.pan_no || null, b.company_name || null, b.notes || null, b.whatsapp_no || null, b.pincode || null, codeNo, b.landmark || null).first();
    await saveMargins(env, "store_item_margins", "store_id", r.id, b.item_margins);
    return json({ ok: true, store: (await listStoresData(env)).find(x => x.id === r.id) });
  } catch (e) { return json({ error: "A store with the same city, area and name already exists." }, 409); }
}
async function updateStore(req, env, id) {
  const b = await req.json();
  const old = await env.DB.prepare("SELECT city,area,batch_no,gst_no,whatsapp_no,pincode,code_no,landmark FROM stores WHERE id=?").bind(id).first();
  const batchNo = old && old.city === b.city && old.area === b.area && old.batch_no ? old.batch_no : await nextStoreBatchNo(env, b.city, b.area, id);
  const gstNo = String(b.gst_no || old?.gst_no || await dummyGstForStore(env, b.city, b.area)).trim();
  const codeNo = String(b.code_no !== undefined ? b.code_no : (old?.code_no || ('S' + String(id).padStart(4, '0')))).trim() || null;
  const landmark = b.landmark !== undefined ? (String(b.landmark || "").trim() || null) : old?.landmark || null;
  const r = await env.DB.prepare(`UPDATE stores SET city=?,area=?,name=?,margin_pct=?,batch_no=?,gst_no=?,contact_person=?,phone=?,email=?,address=?,pan_no=?,company_name=?,notes=?,whatsapp_no=?,pincode=?,code_no=?,landmark=? WHERE id=? RETURNING *`)
    .bind(b.city, b.area, b.name, Number(b.margin_pct || 0), batchNo, gstNo, b.contact_person || null, b.phone || null, b.email || null, b.address || null, b.pan_no || null, b.company_name || null, b.notes || null, b.whatsapp_no || null, b.pincode || null, codeNo, landmark, id).first();
  if (r) await saveMargins(env, "store_item_margins", "store_id", id, b.item_margins);
  return r ? json({ ok: true, store: (await listStoresData(env)).find(x => x.id === id) }) : json({ error: "Store not found" }, 404);
}
async function updateStoreForDelivery(req, env, id, user) {
  const b = await req.json();
  const store = await env.DB.prepare("SELECT * FROM stores WHERE id=? AND active=1").bind(id).first();
  if (!store) return json({ error: "Active supermarket not found" }, 404);
  const emp = await env.DB.prepare("SELECT assigned_areas FROM employees WHERE id=?").bind(user.employee_id).first();
  const codes = String(emp?.assigned_areas || "").split(",").map(x => x.trim().toUpperCase()).filter(Boolean);
  if (!codes.length || !storeAuthorizedForDelivery(store, codes)) return json({ error: "This supermarket is not assigned to your route" }, 403);
  const fields = ["name","company_name","contact_person","phone","whatsapp_no","email","pincode","gst_no","landmark","notes"];
  const values = {};
  for (const field of fields) {
    const value = String(b[field] || "").trim();
    if (value.length > 500) return json({ error: `${field} cannot exceed 500 characters` }, 400);
    values[field] = value || null;
  }
  if (!values.name) return json({ error: "Supermarket name is required" }, 400);
  const updatedStore = { ...store, name: values.name };
  if (!storeAuthorizedForDelivery(updatedStore, codes)) return json({ error: "The updated supermarket name would remove it from your assigned route" }, 403);
  const updated = await env.DB.prepare(`UPDATE stores SET name=?,company_name=?,contact_person=?,phone=?,whatsapp_no=?,email=?,pincode=?,gst_no=?,landmark=?,notes=? WHERE id=? AND active=1 RETURNING *`)
    .bind(values.name,values.company_name,values.contact_person,values.phone,values.whatsapp_no,values.email,values.pincode,values.gst_no,values.landmark,values.notes,id).first();
  if (updated) await saveMargins(env,"store_item_margins","store_id",id,b.item_margins);
  return updated ? json({ ok: true, store: (await listStoresData(env)).find(x => x.id === id) }) : json({ error: "Active supermarket not found" }, 404);
}
async function deleteStore(env, id) {
  await env.DB.prepare("UPDATE stores SET active=0 WHERE id=?").bind(id).run();
  return json({ ok: true, deactivated: true });
}
async function reactivateStore(env, id) {
  await env.DB.prepare("UPDATE stores SET active=1 WHERE id=?").bind(id).run();
  return json({ ok: true, active: 1 });
}

async function listItemsData(env) {
  return (await env.DB.prepare(
    "SELECT i.*,COALESCE(p.mrp,0) mrp FROM items i LEFT JOIN item_prices p ON p.item_id=i.id ORDER BY i.name"
  ).all()).results;
}
async function listItems(env) { return json({ ok: true, items: await listItemsData(env) }); }
async function createItem(req, env) {
  const b = await req.json();
  if (!String(b.name || "").trim()) return json({ error: "Item name is required" }, 400);
  const gst = Number.isFinite(Number(b.gst_rate)) ? Math.max(0, Number(b.gst_rate)) : 18;
  const r = await env.DB.prepare(
    "INSERT INTO items(name,category,unit,rate,gst_rate,stock_qty,reorder_level,active) VALUES(?,?,?,?,?,?,?,1) RETURNING *"
  ).bind(b.name.trim(), b.category || "Food", b.unit || "Piece", 0, gst, Number(b.stock_qty || 0), Number(b.reorder_level || 0)).first();
  await env.DB.prepare("INSERT OR REPLACE INTO item_prices(item_id,mrp) VALUES(?,?)").bind(r.id, Number(b.mrp || 0)).run();
  await env.DB.prepare("INSERT OR IGNORE INTO store_item_margins(store_id,item_id,margin_pct) SELECT id,?,COALESCE(margin_pct,0) FROM stores WHERE active=1").bind(r.id).run();
  await env.DB.prepare("INSERT OR IGNORE INTO customer_item_margins(customer_id,item_id,margin_pct) SELECT id,?,0 FROM customers").bind(r.id).run();
  return json({ ok: true, item: (await listItemsData(env)).find(x => x.id === r.id) });
}
async function updateItem(req, env, id) {
  const b = await req.json();
  const gst = Number.isFinite(Number(b.gst_rate)) ? Math.max(0, Number(b.gst_rate)) : 18;
  const r = await env.DB.prepare(
    "UPDATE items SET name=?,category=?,unit=?,gst_rate=?,reorder_level=?,active=1 WHERE id=? RETURNING *"
  ).bind(b.name, b.category || "Food", b.unit || "Piece", gst, Number(b.reorder_level || 0), id).first();
  if (!r) return json({ error: "Item not found" }, 404);
  await env.DB.prepare("INSERT OR REPLACE INTO item_prices(item_id,mrp) VALUES(?,?)").bind(id, Number(b.mrp || 0)).run();
  return json({ ok: true, item: (await listItemsData(env)).find(x => x.id === id) });
}
async function deleteItem(env, id) {
  await env.DB.prepare("UPDATE items SET active=0 WHERE id=?").bind(id).run();
  return json({ ok: true });
}

async function listBatchesData(env) {
  return (await env.DB.prepare("SELECT b.*,i.name item_name,i.unit FROM batches b LEFT JOIN items i ON i.id=b.item_id ORDER BY b.produced_on DESC,b.id DESC").all()).results;
}
async function listBatches(env) { return json({ ok: true, batches: await listBatchesData(env) }); }
async function listProductionOldStockData(env) {
  return (await env.DB.prepare("SELECT p.*,i.name item_name,i.unit FROM production_old_stock p JOIN items i ON i.id=p.item_id ORDER BY p.stock_date DESC,i.name").all()).results;
}
async function listProductionOldStock(env) { return json({ ok: true, oldStock: await listProductionOldStockData(env) }); }
async function saveProductionOldStock(req, env) {
  const b = await req.json();
  const itemId = Number(b.item_id), stockDate = String(b.stock_date || "").trim(), quantity = Number(b.quantity);
  if (!Number.isInteger(itemId) || itemId < 1) return json({ error: "Select a valid item" }, 400);
  const parsedDate = new Date(stockDate + "T00:00:00.000Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(stockDate) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== stockDate) return json({ error: "Enter a valid stock date" }, 400);
  if (!Number.isFinite(quantity) || quantity < 0) return json({ error: "Old Stock must be zero or greater" }, 400);
  const item = await env.DB.prepare("SELECT id,name,stock_qty FROM items WHERE id=? AND active=1").bind(itemId).first();
  if (!item) return json({ error: "Active item not found" }, 404);
  const old = await env.DB.prepare("SELECT quantity FROM production_old_stock WHERE item_id=? AND stock_date=?").bind(itemId, stockDate).first();
  const delta = quantity - Number(old?.quantity || 0);
  const currentStock = Number(item.stock_qty || 0);
  const appliedDelta = delta < 0 ? -Math.min(currentStock, Math.abs(delta)) : delta;
  const statements = [
    env.DB.prepare("INSERT INTO production_old_stock(item_id,stock_date,quantity) VALUES(?,?,?) ON CONFLICT(item_id,stock_date) DO UPDATE SET quantity=excluded.quantity,updated_at=CURRENT_TIMESTAMP").bind(itemId, stockDate, quantity)
  ];
  if (appliedDelta !== 0) {
    statements.push(env.DB.prepare("UPDATE items SET stock_qty=MAX(0,stock_qty+?) WHERE id=?").bind(appliedDelta, itemId));
    statements.push(env.DB.prepare("INSERT INTO stock_movements(item_id,movement_type,quantity,r_qty,g_qty,note) VALUES(?,?,?,?,?,?)").bind(itemId, "OLD_STOCK", appliedDelta, 0, 0, `Old stock dated ${stockDate}`));
  }
  await env.DB.batch(statements);
  return json({ ok: true, oldStock: { item_id: itemId, stock_date: stockDate, quantity }, item_stock_qty: Math.max(0, currentStock + appliedDelta) });
}
async function createBatch(req, env) {
  const b = await req.json(); if (!b.item_id) return json({ error: "Item is required" }, 400);
  const produced = b.produced_on || new Date().toISOString().slice(0, 10), dateCode = produced.replaceAll("-", "");
  const count = await env.DB.prepare("SELECT COALESCE(MAX(CAST(substr(batch_no,13) AS INTEGER)),0) n FROM batches WHERE produced_on=?").bind(produced).first();
  const slotNo = `SL-${dateCode}-${String(Number(count?.n || 0) + 1).padStart(3, "0")}`; const qty = Math.max(0, Number(b.quantity || 0));
  const atta = Math.max(0, Number(b.atta_kg || 0)), maida = Math.max(0, Number(b.maida_kg || 0));
  try {
    const r = await env.DB.prepare("INSERT INTO batches(batch_no,item_id,quantity,produced_on,expiry_on,atta_kg,maida_kg,total_kg,notes,stock_applied_qty) VALUES(?,?,?,?,?,?,?,?,?,?) RETURNING *")
      .bind(slotNo, Number(b.item_id), qty, produced, b.expiry_on || null, atta, maida, atta + maida, b.notes || null, qty).first();
    if (qty > 0) await env.DB.batch([
      env.DB.prepare("UPDATE items SET stock_qty=stock_qty+? WHERE id=?").bind(qty, Number(b.item_id)),
      env.DB.prepare("INSERT INTO stock_movements(item_id,movement_type,quantity,r_qty,g_qty,note) VALUES(?,?,?,?,?,?)").bind(Number(b.item_id), "PRODUCTION", qty, 0, 0, "Production slot " + slotNo)
    ]);
    return json({ ok: true, batch: r });
  } catch (e) { console.error(e); return json({ error: "Could not save slot or update stock. Refresh Slots and try again." }, 409); }
}
async function updateBatch(req, env, id) {
  const b = await req.json(), old = await env.DB.prepare("SELECT * FROM batches WHERE id=?").bind(id).first(); if (!old) return json({ error: "Slot not found" }, 404);
  const itemId = Number(b.item_id), qty = Math.max(0, Number(b.quantity || 0)), oldApplied = Number(old.stock_applied_qty || 0), oldItem = Number(old.item_id);
  const atta = Math.max(0, Number(b.atta_kg || 0)), maida = Math.max(0, Number(b.maida_kg || 0));
  const r = await env.DB.prepare("UPDATE batches SET item_id=?,quantity=?,produced_on=?,expiry_on=?,atta_kg=?,maida_kg=?,total_kg=?,notes=?,stock_applied_qty=? WHERE id=? RETURNING *")
    .bind(itemId, qty, b.produced_on || null, b.expiry_on || null, atta, maida, atta + maida, b.notes || null, qty, id).first();
  const stmts = [];
  if (oldItem === itemId) stmts.push(env.DB.prepare("UPDATE items SET stock_qty=MAX(0,stock_qty+?-?) WHERE id=?").bind(qty, oldApplied, itemId));
  else { if (oldApplied) stmts.push(env.DB.prepare("UPDATE items SET stock_qty=MAX(0,stock_qty-?) WHERE id=?").bind(oldApplied, oldItem)); if (qty) stmts.push(env.DB.prepare("UPDATE items SET stock_qty=stock_qty+? WHERE id=?").bind(qty, itemId)); }
  if (oldApplied) stmts.push(env.DB.prepare("INSERT INTO stock_movements(item_id,movement_type,quantity,r_qty,g_qty,note) VALUES(?,?,?,?,?,?)").bind(oldItem, "PRODUCTION_ADJUSTMENT", -oldApplied, 0, 0, "Reverse old stock for slot " + old.batch_no));
  if (qty) stmts.push(env.DB.prepare("INSERT INTO stock_movements(item_id,movement_type,quantity,r_qty,g_qty,note) VALUES(?,?,?,?,?,?)").bind(itemId, "PRODUCTION_ADJUSTMENT", qty, 0, 0, "Apply updated stock for slot " + old.batch_no));
  if (stmts.length) await env.DB.batch(stmts); return json({ ok: true, batch: r });
}
async function deleteBatch(env, id) {
  const old = await env.DB.prepare("SELECT * FROM batches WHERE id=?").bind(id).first(); if (!old) return json({ ok: true });
  const stmts = []; const qty = Number(old.stock_applied_qty || 0); if (qty > 0) { stmts.push(env.DB.prepare("UPDATE items SET stock_qty=MAX(0,stock_qty-?) WHERE id=?").bind(qty, old.item_id)); stmts.push(env.DB.prepare("INSERT INTO stock_movements(item_id,movement_type,quantity,r_qty,g_qty,note) VALUES(?,?,?,?,?,?)").bind(old.item_id, "PRODUCTION_REVERSAL", -qty, 0, 0, "Deleted slot " + old.batch_no)); }
  stmts.push(env.DB.prepare("DELETE FROM batches WHERE id=?").bind(id)); await env.DB.batch(stmts); return json({ ok: true });
}

async function listEmployeesData(env) {
  return (await env.DB.prepare(
    "SELECT e.*, ua.username, ua.role access_role, COALESCE(e.assigned_areas, '') assigned_areas, (SELECT MAX(login_at) FROM login_activity la WHERE la.username=ua.username) last_login, (SELECT MAX(logout_at) FROM login_activity la WHERE la.username=ua.username) last_logout, (SELECT COALESCE(SUM(duration_seconds),0) FROM login_activity la WHERE la.username=ua.username) total_seconds FROM employees e LEFT JOIN user_accounts ua ON ua.employee_id=e.id ORDER BY e.name"
  ).all()).results;
}
async function listEmployees(env,u){return json({ok:true,employees:await listEmployeesDataForUser(env,u)});}
async function listEmployeesDataForUser(env,u){
  const rows=await listEmployeesData(env);if(u.role!=="delivery")return rows;
  return rows.map(e=>({id:e.id,name:e.name,role:e.role,phone:e.phone,active:e.active,assigned_areas:e.assigned_areas,username:e.username,access_role:e.access_role,vehicle_no:e.vehicle_no||""}));
}
async function getMyAttendance(env, u) {
  const employeeId = Number(u.employee_id || 0);
  if (!employeeId) return json({ error: "Delivery employee account is not linked" }, 403);
  const [visits, leaves] = await Promise.all([
    env.DB.prepare("SELECT id,employee_id,check_in_at,check_in_latitude,check_in_longitude,device_id,check_out_at FROM attendance_visits WHERE employee_id=? ORDER BY check_in_at DESC,id DESC LIMIT 500").bind(employeeId).all(),
    env.DB.prepare("SELECT id,employee_id,from_date,to_date,reason,status,requested_at,reviewed_at,reviewed_by FROM attendance_leave_requests WHERE employee_id=? ORDER BY requested_at DESC,id DESC LIMIT 500").bind(employeeId).all()
  ]);
  return json({ ok: true, visits: visits.results, leaves: leaves.results });
}
async function createAttendanceCheckIn(req, env, u) {
  const employeeId = Number(u.employee_id || 0);
  if (!employeeId) return json({ error: "Delivery employee account is not linked" }, 403);
  const employee = await env.DB.prepare("SELECT id FROM employees WHERE id=? AND active=1").bind(employeeId).first();
  if (!employee) return json({ error: "Active delivery employee not found" }, 403);
  const body = await req.json();
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid check-in details" }, 400);
  const latitude = Number(body.latitude), longitude = Number(body.longitude);
  const deviceId = typeof body.device_id === "string" ? body.device_id.trim() : "";
  if (typeof body.latitude !== "number" || typeof body.longitude !== "number" ||
      !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return json({ error: "A valid check-in location is required" }, 400);
  }
  if (deviceId.length < 8 || deviceId.length > 128) return json({ error: "A valid device ID is required" }, 400);
  const openVisit = await env.DB.prepare("SELECT id FROM attendance_visits WHERE employee_id=? AND check_out_at IS NULL").bind(employeeId).first();
  if (openVisit) return json({ error: "Check out of your current visit before checking in again" }, 409);
  try {
    const visit = await env.DB.prepare(
      "INSERT INTO attendance_visits(employee_id,check_in_latitude,check_in_longitude,device_id) VALUES(?,?,?,?) RETURNING id,employee_id,check_in_at,check_in_latitude,check_in_longitude,device_id,check_out_at"
    ).bind(employeeId, latitude, longitude, deviceId).first();
    return json({ ok: true, visit });
  } catch (error) {
    const existing = await env.DB.prepare("SELECT id FROM attendance_visits WHERE employee_id=? AND check_out_at IS NULL").bind(employeeId).first();
    if (existing) return json({ error: "Check out of your current visit before checking in again" }, 409);
    throw error;
  }
}
async function createAttendanceCheckOut(env, u) {
  const employeeId = Number(u.employee_id || 0);
  if (!employeeId) return json({ error: "Delivery employee account is not linked" }, 403);
  const visit = await env.DB.prepare(
    "UPDATE attendance_visits SET check_out_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=(SELECT id FROM attendance_visits WHERE employee_id=? AND check_out_at IS NULL ORDER BY check_in_at DESC LIMIT 1) AND employee_id=? AND check_out_at IS NULL RETURNING id,employee_id,check_in_at,check_out_at"
  ).bind(employeeId, employeeId).first();
  if (!visit) return json({ error: "There is no open visit to check out" }, 409);
  return json({ ok: true, visit });
}
async function createAttendanceLeave(req, env, u) {
  const employeeId = Number(u.employee_id || 0);
  if (!employeeId) return json({ error: "Delivery employee account is not linked" }, 403);
  const body = await req.json();
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid leave request" }, 400);
  const fromDate = String(body.from_date || ""), toDate = String(body.to_date || "");
  const reason = String(body.reason || "").trim();
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
  if (!validDate(fromDate) || !validDate(toDate) || fromDate > toDate) {
    return json({ error: "Enter a valid From Date and To Date in order" }, 400);
  }
  if (!reason) return json({ error: "Reason is required" }, 400);
  if (reason.length > 2000) return json({ error: "Reason must be 2,000 characters or fewer" }, 400);
  const leave = await env.DB.prepare(
    "INSERT INTO attendance_leave_requests(employee_id,from_date,to_date,reason,status) VALUES(?,?,?,?,'Requested') RETURNING id,employee_id,from_date,to_date,reason,status,requested_at"
  ).bind(employeeId, fromDate, toDate, reason).first();
  return json({ ok: true, leave });
}
async function getAttendanceAdminData(env, url) {
  const from = String(url.searchParams.get("from") || "");
  const to = String(url.searchParams.get("to") || "");
  const employeeParam = String(url.searchParams.get("employee_id") || "");
  const employeeId = employeeParam ? Number(employeeParam) : 0;
  const fromMs = Date.parse(from), toMs = Date.parse(to);
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs) || fromMs > toMs) {
    return json({ error: "Valid From and To date-times are required" }, 400);
  }
  if (employeeParam && (!Number.isInteger(employeeId) || employeeId < 1)) return json({ error: "Invalid delivery employee" }, 400);
  const fromDate = String(url.searchParams.get("from_date") || new Date(fromMs).toISOString().slice(0, 10));
  const toDate = String(url.searchParams.get("to_date") || new Date(toMs).toISOString().slice(0, 10));
  const validDate = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  };
  if (!validDate(fromDate) || !validDate(toDate) || fromDate > toDate) return json({ error: "Valid From and To dates are required" }, 400);
  const employeeClause = employeeId ? " AND e.id=?" : "";
  const employeeArgs = employeeId ? [employeeId] : [];
  const [employees, visits, leaves] = await Promise.all([
    env.DB.prepare(`SELECT e.id,e.name,e.role,e.active,ua.username FROM employees e JOIN user_accounts ua ON ua.employee_id=e.id AND ua.role='delivery' ORDER BY e.name`).all(),
    env.DB.prepare(`SELECT v.id,v.employee_id,e.name employee_name,v.check_in_at,v.check_out_at
      FROM attendance_visits v JOIN employees e ON e.id=v.employee_id
      WHERE v.check_in_at<=? AND COALESCE(v.check_out_at,strftime('%Y-%m-%dT%H:%M:%fZ','now'))>=?${employeeClause}
      ORDER BY e.name,v.check_in_at`).bind(to, from, ...employeeArgs).all(),
    env.DB.prepare(`SELECT l.id,l.employee_id,e.name employee_name,l.from_date,l.to_date,l.reason,l.status,l.requested_at,l.reviewed_at,l.reviewed_by
      FROM attendance_leave_requests l JOIN employees e ON e.id=l.employee_id
      WHERE l.from_date<=? AND l.to_date>=?${employeeClause}
      ORDER BY e.name,l.from_date DESC,l.id DESC`).bind(toDate, fromDate, ...employeeArgs).all()
  ]);
  return json({ ok: true, employees: employees.results, visits: visits.results, leaves: leaves.results, from, to });
}
async function reviewAttendanceLeave(req, env, u, id) {
  const body = await req.json();
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid leave review" }, 400);
  const status = String(body.status || "");
  if (!["Approved", "Rejected"].includes(status)) return json({ error: "Status must be Approved or Rejected" }, 400);
  const leave = await env.DB.prepare(
    "UPDATE attendance_leave_requests SET status=?,reviewed_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),reviewed_by=? WHERE id=? AND status='Requested' RETURNING id,employee_id,from_date,to_date,reason,status,requested_at,reviewed_at,reviewed_by"
  ).bind(status, u.display_name || u.username, id).first();
  if (leave) return json({ ok: true, leave });
  const existing = await env.DB.prepare("SELECT id FROM attendance_leave_requests WHERE id=?").bind(id).first();
  return existing ? json({ error: "This leave request has already been reviewed" }, 409) : json({ error: "Leave request not found" }, 404);
}
async function createEmployee(req, env) {
  const b = await req.json();
  if (!String(b.name || "").trim()) return json({ error: "Employee name is required" }, 400);
  if (!String(b.username || "").trim() || !String(b.password || "")) return json({ error: "Delivery login username and password are required" }, 400);
  const exists = await env.DB.prepare("SELECT 1 FROM user_accounts WHERE username=?").bind(b.username.trim()).first();
  if (exists) return json({ error: "That username already exists" }, 409);
  const emp = await env.DB.prepare(
    "INSERT INTO employees(name,role,phone,active,assigned_areas,fathers_name,aadhaar_no,dob,email,emergency_contact,employment_type,address,salary,joining_date,notes,photo_url,vehicle_no) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING *"
  ).bind(b.name.trim(),b.role||"Delivery Person",b.phone||null,b.active===false?0:1,Array.isArray(b.assigned_areas)?b.assigned_areas.join(","):String(b.assigned_areas||""),b.fathers_name||null,b.aadhaar_no||null,b.dob||null,b.email||null,b.emergency_contact||null,b.employment_type||"Full-time",b.address||null,Number(b.salary||0),b.joining_date||null,b.notes||null,b.photo_url||null,b.vehicle_no||null).first();
  const accessRole = ["manager", "dispatch"].includes(String(b.access_role||"").toLowerCase()) ? String(b.access_role).toLowerCase() : "delivery";
  await env.DB.prepare(
    "INSERT INTO user_accounts(username,password_hash,role,employee_id,active) VALUES(?,?,?,?,1)"
  ).bind(b.username.trim(), await hashPassword(b.password), accessRole, emp.id).run();
  return json({ ok: true, employee: (await listEmployeesData(env)).find(x => x.id === emp.id) });
}
async function updateEmployee(req,env,id) {
  const b=await req.json();
  const oldEmp=await env.DB.prepare("SELECT vehicle_no FROM employees WHERE id=?").bind(id).first();
  const vehicleNo=b.vehicle_no!==undefined?(String(b.vehicle_no||"").trim()||null):(oldEmp?.vehicle_no||null);
  const emp=await env.DB.prepare("UPDATE employees SET name=?,role=?,phone=?,active=?,assigned_areas=?,fathers_name=?,aadhaar_no=?,dob=?,email=?,emergency_contact=?,employment_type=?,address=?,salary=?,joining_date=?,notes=?,photo_url=?,vehicle_no=? WHERE id=? RETURNING *")
    .bind(b.name,b.role||"Delivery Person",b.phone||null,b.active===false?0:1,Array.isArray(b.assigned_areas)?b.assigned_areas.join(","):String(b.assigned_areas||""),b.fathers_name||null,b.aadhaar_no||null,b.dob||null,b.email||null,b.emergency_contact||null,b.employment_type||"Full-time",b.address||null,Number(b.salary||0),b.joining_date||null,b.notes||null,b.photo_url||null,vehicleNo,id).first();
  if(!emp) return json({error:"Employee not found"},404);
  if(b.username) {
    await env.DB.prepare("UPDATE user_accounts SET username=? WHERE employee_id=?").bind(b.username,id).run();
  }
  if (b.access_role) {
    const accessRole = ["manager", "dispatch"].includes(String(b.access_role || "").toLowerCase()) ? String(b.access_role).toLowerCase() : "delivery";
    await env.DB.prepare("UPDATE user_accounts SET role=? WHERE employee_id=?").bind(accessRole, id).run();
  }
  if (b.password) {
    await env.DB.prepare("UPDATE user_accounts SET password_hash=? WHERE employee_id=?").bind(await hashPassword(b.password), id).run();
  }
  return json({ ok: true, employee: (await listEmployeesData(env)).find(x => x.id === id) });
}
async function deleteEmployee(env, id) {
  await env.DB.prepare("UPDATE employees SET active=0 WHERE id=?").bind(id).run();
  await env.DB.prepare("UPDATE user_accounts SET active=0 WHERE employee_id=?").bind(id).run();
  return json({ ok: true });
}

async function listExpensesData(env) { return (await env.DB.prepare("SELECT * FROM expenses ORDER BY expense_date DESC,id DESC").all()).results; }
async function listExpenses(env) { return json({ ok: true, expenses: await listExpensesData(env) }); }
async function createExpense(req, env) {
  const b = await req.json();
  if (!b.title || !Number(b.amount)) return json({ error: "Title and amount are required" }, 400);
  const r = await env.DB.prepare("INSERT INTO expenses(title,category,amount,expense_date,notes,expense_by,paid_to,payment_mode,reference_no,receipt_no,tax_amount,payment_status,approved_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING *")
    .bind(b.title, b.category || "General", Number(b.amount), b.expense_date || today(), b.notes || null, b.expense_by || null, b.paid_to || null, b.payment_mode || null, b.reference_no || null, b.receipt_no || null, Math.max(0, Number(b.tax_amount || 0)), b.payment_status || "Paid", b.approved_by || null).first();
  return json({ ok: true, expense: r });
}
async function updateExpense(req, env, id) {
  const b = await req.json();
  const r = await env.DB.prepare("UPDATE expenses SET title=?,category=?,amount=?,expense_date=?,notes=?,expense_by=?,paid_to=?,payment_mode=?,reference_no=?,receipt_no=?,tax_amount=?,payment_status=?,approved_by=? WHERE id=? RETURNING *")
    .bind(b.title, b.category, Number(b.amount), b.expense_date, b.notes || null, b.expense_by || null, b.paid_to || null, b.payment_mode || null, b.reference_no || null, b.receipt_no || null, Math.max(0, Number(b.tax_amount || 0)), b.payment_status || "Paid", b.approved_by || null, id).first();
  return r ? json({ ok: true, expense: r }) : json({ error: "Expense not found" }, 404);
}
async function deleteExpense(env, id) { await env.DB.prepare("DELETE FROM expenses WHERE id=?").bind(id).run(); return json({ ok: true }); }

async function listStock(env) {
  const items = await listItemsData(env);
  return json({
    ok: true, items, movements: (await env.DB.prepare(
      "SELECT sm.*,i.name item_name,b.invoice_no FROM stock_movements sm JOIN items i ON i.id=sm.item_id LEFT JOIN bills b ON b.id=sm.bill_id ORDER BY sm.id DESC LIMIT 300"
    ).all()).results
  });
}
async function adjustStock(req, env) {
  const b = await req.json();
  const itemId = Number(b.item_id), qty = Number(b.quantity || 0);
  if (!itemId || !qty) return json({ error: "Item and non-zero quantity are required" }, 400);
  const item = await env.DB.prepare("SELECT id,stock_qty FROM items WHERE id=?").bind(itemId).first();
  if (!item) return json({ error: "Item not found" }, 404);
  const next = Number(item.stock_qty || 0) + qty;
  if (next < 0) return json({ error: "Stock cannot go below zero" }, 400);
  await env.DB.batch([
    env.DB.prepare("UPDATE items SET stock_qty=? WHERE id=?").bind(next, itemId),
    env.DB.prepare("INSERT INTO stock_movements(item_id,movement_type,quantity,r_qty,g_qty,note) VALUES(?,?,?,?,?,?)").bind(itemId, "ADJUSTMENT", qty, 0, 0, b.note || "Manual stock adjustment")
  ]);
  return json({ ok: true });
}

async function listDeliveryStock(env,user,url=null){
  const dateParam=url?.searchParams?.get("date");
  const date=/^\d{4}-\d{2}-\d{2}$/.test(dateParam||"")?dateParam:today();
  const empId=user.role==="delivery"?Number(user.employee_id):Number(url?.searchParams?.get("employee_id")||0);
  if(user.role==="delivery"&&!empId) return json({ok:true,items:[],date});
  const whereEmp=empId?"ds.employee_id=? AND ":"";
  const bindBase=empId?[empId,date]:[date];
  const items=(await env.DB.prepare(`SELECT ds.stock_date,ds.employee_id,e.name employee_name,i.id item_id,i.name,i.unit,ds.qty_taken,ds.updated_at,
    COALESCE((SELECT SUM(COALESCE(bi.sale_qty,0)) FROM bill_items bi JOIN bills b ON b.id=bi.bill_id WHERE (b.delivery_employee_id=ds.employee_id OR EXISTS(SELECT 1 FROM deliveries d WHERE d.bill_id=b.id AND d.employee_id=ds.employee_id)) AND b.invoice_date=ds.stock_date AND bi.item_id=i.id AND b.status<>'Cancelled'),0) qty_sold,
    COALESCE((SELECT SUM(COALESCE(bi.r_qty,0)) FROM bill_items bi JOIN bills b ON b.id=bi.bill_id WHERE (b.delivery_employee_id=ds.employee_id OR EXISTS(SELECT 1 FROM deliveries d WHERE d.bill_id=b.id AND d.employee_id=ds.employee_id)) AND b.invoice_date=ds.stock_date AND bi.item_id=i.id AND b.status<>'Cancelled'),0) r_qty,
    COALESCE((SELECT SUM(COALESCE(bi.g_qty,0)) FROM bill_items bi JOIN bills b ON b.id=bi.bill_id WHERE (b.delivery_employee_id=ds.employee_id OR EXISTS(SELECT 1 FROM deliveries d WHERE d.bill_id=b.id AND d.employee_id=ds.employee_id)) AND b.invoice_date=ds.stock_date AND bi.item_id=i.id AND b.status<>'Cancelled'),0) g_qty
    FROM delivery_daily_stock ds JOIN items i ON i.id=ds.item_id LEFT JOIN employees e ON e.id=ds.employee_id
    WHERE ${whereEmp}ds.stock_date=? ORDER BY e.name,i.name,i.unit`).bind(...bindBase).all()).results;
  return json({ok:true,date,items:items.map(x=>{const net=Math.max(0,Number(x.qty_sold||0)-Number(x.r_qty||0)-Number(x.g_qty||0));return {...x,qty_used:net,qty_left:Math.max(0,Number(x.qty_taken||0)-net)};})});
}
async function saveDeliveryStock(req,env,user){
  if(!["delivery","owner","manager"].includes(user.role)) return json({error:"Delivery or manager login required"},403);
  const b=await req.json(), itemId=Number(b.item_id), qty=Number(b.qty_taken);
  const employeeId=user.role==="delivery"?Number(user.employee_id):Number(b.employee_id||0);
  if(!employeeId) return json({error:"Select delivery person"},400);
  if(!itemId||!Number.isFinite(qty)||qty<0) return json({error:"Choose an item and enter a valid quantity"},400);
  const item=await env.DB.prepare("SELECT id FROM items WHERE id=? AND active=1").bind(itemId).first();
  if(!item)return json({error:"Item not found"},404);
  const date=/^\d{4}-\d{2}-\d{2}$/.test(b.stock_date||"")?b.stock_date:today();
  const upd=await env.DB.prepare("UPDATE delivery_daily_stock SET qty_taken=?,updated_at=CURRENT_TIMESTAMP WHERE employee_id=? AND stock_date=? AND item_id=?").bind(qty,employeeId,date,itemId).run();
  if(!(upd.meta?.changes>0)) await env.DB.prepare("INSERT INTO delivery_daily_stock(employee_id,stock_date,item_id,qty_taken,updated_at) VALUES(?,?,?,?,CURRENT_TIMESTAMP)").bind(employeeId,date,itemId,qty).run();
  return listDeliveryStock(env,user,{searchParams:new URLSearchParams({date,employee_id:String(employeeId)})});
}
async function getDeliveryStockSummary(env,user,url){
  if(!["owner","manager","delivery"].includes(user.role)) return json({error:"Unauthorized"},403);
  const from=url.searchParams.get("from")||"";
  const to=url.searchParams.get("to")||"";
  const month=url.searchParams.get("month")||"";
  const empParam=Number(url.searchParams.get("employee_id")||0);
  const empId=user.role==="delivery"?Number(user.employee_id):empParam;
  const conds=[], args=[];
  if(empId){conds.push("ds.employee_id=?");args.push(empId);}
  if(/^\d{4}-\d{2}-\d{2}$/.test(from)){conds.push("ds.stock_date>=?");args.push(from);}
  if(/^\d{4}-\d{2}-\d{2}$/.test(to)){conds.push("ds.stock_date<=?");args.push(to);}
  if(/^\d{4}-\d{2}$/.test(month)){conds.push("substr(ds.stock_date,1,7)=?");args.push(month);}
  const where=conds.length?"WHERE "+conds.join(" AND "):"";
  const raw=(await env.DB.prepare(`SELECT ds.stock_date,ds.employee_id,COALESCE(e.name,'Staff #'||ds.employee_id) employee_name,ds.item_id,i.name item_name,i.unit,ds.qty_taken,ds.updated_at,
    COALESCE((SELECT SUM(COALESCE(bi.sale_qty,0)) FROM bill_items bi JOIN bills b ON b.id=bi.bill_id WHERE (b.delivery_employee_id=ds.employee_id OR EXISTS(SELECT 1 FROM deliveries d WHERE d.bill_id=b.id AND d.employee_id=ds.employee_id)) AND b.invoice_date=ds.stock_date AND bi.item_id=ds.item_id AND b.status<>'Cancelled'),0) qty_sold,
    COALESCE((SELECT SUM(COALESCE(bi.r_qty,0)) FROM bill_items bi JOIN bills b ON b.id=bi.bill_id WHERE (b.delivery_employee_id=ds.employee_id OR EXISTS(SELECT 1 FROM deliveries d WHERE d.bill_id=b.id AND d.employee_id=ds.employee_id)) AND b.invoice_date=ds.stock_date AND bi.item_id=ds.item_id AND b.status<>'Cancelled'),0) r_qty,
    COALESCE((SELECT SUM(COALESCE(bi.g_qty,0)) FROM bill_items bi JOIN bills b ON b.id=bi.bill_id WHERE (b.delivery_employee_id=ds.employee_id OR EXISTS(SELECT 1 FROM deliveries d WHERE d.bill_id=b.id AND d.employee_id=ds.employee_id)) AND b.invoice_date=ds.stock_date AND bi.item_id=ds.item_id AND b.status<>'Cancelled'),0) g_qty
    FROM delivery_daily_stock ds JOIN items i ON i.id=ds.item_id LEFT JOIN employees e ON e.id=ds.employee_id
    ${where}
    ORDER BY ds.stock_date DESC, e.name, i.name, i.unit LIMIT 1500`).bind(...args).all()).results;
  const dailyRows=raw.map(x=>{
    const taken=Number(x.qty_taken||0), sold=Number(x.qty_sold||0), rQty=Number(x.r_qty||0), gQty=Number(x.g_qty||0);
    const used=Math.max(0,sold-rQty-gQty), left=Math.max(0,taken-used);
    return {...x,qty_taken:taken,qty_sold:sold,r_qty:rQty,g_qty:gQty,qty_used:used,qty_left:left};
  });
  const dateMap={}, monthMap={}, monthItemMap={};
  for(const r of dailyRows){
    const dKey=r.stock_date;
    if(!dateMap[dKey]) dateMap[dKey]={stock_date:dKey,entries:0,staffSet:new Set(),total_taken:0,total_sold:0,total_r_qty:0,total_g_qty:0,total_used:0,total_left:0};
    const dm=dateMap[dKey];
    dm.entries++; dm.staffSet.add(r.employee_id);
    dm.total_taken+=r.qty_taken; dm.total_sold+=r.qty_sold; dm.total_r_qty+=r.r_qty; dm.total_g_qty+=r.g_qty; dm.total_used+=r.qty_used; dm.total_left+=r.qty_left;

    const mKey=String(r.stock_date||"").slice(0,7);
    if(!monthMap[mKey]) monthMap[mKey]={month:mKey,daysSet:new Set(),entries:0,total_taken:0,total_sold:0,total_r_qty:0,total_g_qty:0,total_used:0,total_left:0};
    const mm=monthMap[mKey];
    mm.entries++; mm.daysSet.add(dKey);
    mm.total_taken+=r.qty_taken; mm.total_sold+=r.qty_sold; mm.total_r_qty+=r.r_qty; mm.total_g_qty+=r.g_qty; mm.total_used+=r.qty_used; mm.total_left+=r.qty_left;

    const miKey=`${mKey}__${r.item_id}`;
    if(!monthItemMap[miKey]) monthItemMap[miKey]={month:mKey,item_id:r.item_id,item_name:r.item_name,unit:r.unit,total_taken:0,total_sold:0,total_r_qty:0,total_g_qty:0,total_used:0,total_left:0};
    const mim=monthItemMap[miKey];
    mim.total_taken+=r.qty_taken; mim.total_sold+=r.qty_sold; mim.total_r_qty+=r.r_qty; mim.total_g_qty+=r.g_qty; mim.total_used+=r.qty_used; mim.total_left+=r.qty_left;
  }
  const dateSummary=Object.values(dateMap).map(x=>({stock_date:x.stock_date,entries:x.entries,staff_count:x.staffSet.size,total_taken:x.total_taken,total_sold:x.total_sold,total_r_qty:x.total_r_qty,total_g_qty:x.total_g_qty,total_used:x.total_used,total_left:x.total_left})).sort((a,b)=>b.stock_date.localeCompare(a.stock_date));
  const monthSummary=Object.values(monthMap).map(x=>({month:x.month,days_count:x.daysSet.size,entries:x.entries,total_taken:x.total_taken,total_sold:x.total_sold,total_r_qty:x.total_r_qty,total_g_qty:x.total_g_qty,total_used:x.total_used,total_left:x.total_left})).sort((a,b)=>b.month.localeCompare(a.month));
  const monthItemSummary=Object.values(monthItemMap).sort((a,b)=>b.month.localeCompare(a.month)||a.item_name.localeCompare(b.item_name));
  return json({ok:true,dailyRows,dateSummary,monthSummary,monthItemSummary});
}

async function listDeliveriesData(env,u){
  let q=`SELECT d.*,b.invoice_no,b.grand_total,b.balance_amount,b.status bill_status,CASE WHEN b.status='Paid' THEN 0 ELSE COALESCE(b.balance_amount,b.grand_total) END amount_to_collect,b.invoice_date,b.landmark,b.vehicle_no,c.name customer_name,c.phone customer_phone,c.address customer_address,bc.city,bc.area,bc.store_name,bc.batch_no,e.name employee_name
         FROM deliveries d JOIN bills b ON b.id=d.bill_id LEFT JOIN customers c ON c.id=b.customer_id LEFT JOIN bill_context bc ON bc.bill_id=b.id LEFT JOIN employees e ON e.id=d.employee_id`;
  const args = [];
  if (u.role === "delivery") { q += " WHERE d.employee_id=?"; args.push(u.employee_id); }
  q += " ORDER BY d.id DESC LIMIT 300";
  return (await env.DB.prepare(q).bind(...args).all()).results;
}
async function listDeliveries(env, u) { return json({ ok: true, deliveries: await listDeliveriesData(env, u) }); }
async function createDelivery(req, env) {
  const b = await req.json();
  if (!b.bill_id || !b.employee_id) return json({ error: "Bill and delivery boy are required" }, 400);
  const existing = await env.DB.prepare("SELECT id FROM deliveries WHERE bill_id=? ORDER BY id DESC LIMIT 1").bind(Number(b.bill_id)).first();
  if (existing) {
    const r = await env.DB.prepare("UPDATE deliveries SET employee_id=?,status=?,delivery_date=?,notes=? WHERE id=? RETURNING *")
      .bind(Number(b.employee_id), b.status || "Assigned", b.delivery_date || today(), b.notes || null, existing.id).first();
    return json({ ok: true, delivery: r, updated: true });
  }
  const r = await env.DB.prepare(
    "INSERT INTO deliveries(bill_id,employee_id,challan_no,status,delivery_date,notes) VALUES(?,?,?,?,?,?) RETURNING *"
  ).bind(b.bill_id, b.employee_id, `DC-${String(b.bill_id).padStart(6, "0")}`, b.status || "Assigned", b.delivery_date || today(), b.notes || null).first();
  return json({ ok: true, delivery: r });
}
async function deliveryUpdate(req, env, u, id) {
  const b = await req.json();
  const d = await env.DB.prepare("SELECT * FROM deliveries WHERE id=?").bind(id).first();
  if (!d) return json({ error: "Delivery not found" }, 404);
  if (u.role === "delivery" && Number(d.employee_id) !== Number(u.employee_id)) return json({ error: "This delivery is not assigned to you" }, 403);
  const r = await env.DB.prepare("UPDATE deliveries SET status=?,delivery_date=?,notes=? WHERE id=? RETURNING *")
    .bind(b.status || d.status, b.delivery_date || d.delivery_date, b.notes || d.notes, id).first();
  return json({ ok: true, delivery: r });
}



async function updateBillDetails(req,env,id,user){
  const b=await req.json();
  const old=await env.DB.prepare("SELECT * FROM bills WHERE id=?").bind(id).first();
  if(!old)return json({error:"Invoice not found"},404);
  if(old.status==="Cancelled")return json({error:"Cancelled invoices cannot be edited"},409);
  const invoiceNo=b.invoice_no!==undefined?String(b.invoice_no||"").trim():old.invoice_no;
  if(!invoiceNo)return json({error:"Invoice Number is required"},400);
  if(invoiceNo!==old.invoice_no){
    const clash=await env.DB.prepare("SELECT 1 FROM bills WHERE invoice_no=? AND id<>? LIMIT 1").bind(invoiceNo,id).first();
    if(clash)return json({error:`Invoice Number '${invoiceNo}' already exists`},409);
  }
  const billNo=b.bill_no!==undefined?(String(b.bill_no||"").trim()||null):old.bill_no;
  const invoiceDate=String(b.invoice_date||old.invoice_date).slice(0,10);
  const deliveryId=b.delivery_employee_id===null||b.delivery_employee_id===""?null:Number(b.delivery_employee_id)||null;
  const landmark=b.landmark!==undefined?(String(b.landmark||"").trim()||null):old.landmark;
  await env.DB.prepare("UPDATE bills SET invoice_no=?,bill_no=?,invoice_date=?,order_type=?,delivery_employee_id=?,reference_no=?,note=?,invoice_notes=?,kilometer_reading=?,vehicle_no=?,landmark=?,bill_by=?,edited_at=CURRENT_TIMESTAMP,edited_by=? WHERE id=?")
    .bind(invoiceNo,billNo,invoiceDate,b.order_type||old.order_type,deliveryId,b.reference_no??old.reference_no,b.note??old.note,b.invoice_notes??old.invoice_notes,b.kilometer_reading===""?null:(b.kilometer_reading===undefined?old.kilometer_reading:Number(b.kilometer_reading)),b.vehicle_no??old.vehicle_no,landmark,b.bill_by||old.bill_by||"Owner", user?.display_name||user?.username||"Owner/Manager", id).run();
  if(deliveryId){
    const existing=await env.DB.prepare("SELECT id FROM deliveries WHERE bill_id=? ORDER BY id DESC LIMIT 1").bind(id).first();
    if(existing)await env.DB.prepare("UPDATE deliveries SET employee_id=?,delivery_date=? WHERE id=?").bind(deliveryId,invoiceDate,existing.id).run();
    else await env.DB.prepare("INSERT INTO deliveries(bill_id,employee_id,challan_no,status,delivery_date,notes) VALUES(?,?,?,?,?,?)").bind(id,deliveryId,`DC-${String(id).padStart(6,"0")}`,"Assigned",invoiceDate,b.note||null).run();
  }
  return json({ ok: true, bill: await env.DB.prepare("SELECT * FROM bills WHERE id=?").bind(id).first() });
}

async function updateBillPayment(req, env, user, id) {
  const b = await req.json();
  const bill = await env.DB.prepare("SELECT * FROM bills WHERE id=?").bind(id).first();
  if (!bill) return json({ error: "Invoice not found" }, 404);
  if (bill.status === "Cancelled") return json({ error: "Cancelled invoices cannot be edited" }, 409);
  if (user.role === "delivery") {
    const assigned = await env.DB.prepare("SELECT 1 FROM deliveries WHERE bill_id=? AND employee_id=? LIMIT 1").bind(id, user.employee_id).first();
    if (!assigned) return json({ error: "This invoice is not assigned to you" }, 403);
  } else if (!["owner", "manager"].includes(user.role)) return json({ error: "Access denied" }, 403);
  const paymentStatus = String(b.payment_status || bill.status) === "Paid" ? "Paid" : "Not Paid";
  const paymentDate = String(b.payment_date || bill.payment_date || bill.invoice_date || today()).slice(0, 10);
  const mode = String(b.payment_mode ?? bill.payment_mode ?? "").trim() || null;
  const reference = String(b.payment_reference ?? bill.reference_no ?? "").trim() || null;
  if (paymentStatus === "Paid" && !mode) return json({ error: "Choose a payment mode when marking an invoice Paid" }, 400);
  await env.DB.prepare("UPDATE bills SET status=?,payment_date=?,payment_mode=?,reference_no=?,paid_amount=?,balance_amount=?,edited_at=CURRENT_TIMESTAMP,edited_by=? WHERE id=?")
    .bind(paymentStatus, paymentDate, mode, reference, paymentStatus === "Paid" ? Number(bill.grand_total || 0) : 0, paymentStatus === "Paid" ? 0 : Number(bill.grand_total || 0), user.display_name || user.username || user.role, id).run();
  const existing = await env.DB.prepare("SELECT id FROM payments WHERE bill_id=? ORDER BY id DESC LIMIT 1").bind(id).first();
  if (paymentStatus === "Paid") {
    if (existing) await env.DB.prepare("UPDATE payments SET amount=?,payment_date=?,mode=?,reference=?,notes=? WHERE id=?").bind(Number(bill.grand_total || 0), paymentDate, mode, reference, "Payment updated for " + bill.invoice_no, existing.id).run();
    else await env.DB.prepare("INSERT INTO payments(bill_id,amount,payment_date,mode,reference,notes) VALUES(?,?,?,?,?,?)").bind(id, Number(bill.grand_total || 0), paymentDate, mode, reference, "Payment recorded for " + bill.invoice_no).run();
  } else if (existing) {
    await env.DB.prepare("DELETE FROM payments WHERE bill_id=?").bind(id).run();
  }
  return json({ ok: true, bill: await env.DB.prepare("SELECT * FROM bills WHERE id=?").bind(id).first() });
}

async function listPayments(env) {
  const rows = (await env.DB.prepare(
    "SELECT p.*,b.invoice_no,b.grand_total,c.name customer_name FROM payments p LEFT JOIN bills b ON b.id=p.bill_id LEFT JOIN customers c ON c.id=b.customer_id ORDER BY p.id DESC LIMIT 300"
  ).all()).results;
  return json({ ok: true, payments: rows });
}

async function listBillsData(env, u) {
  let q = `SELECT b.*,c.name customer_name,c.phone customer_phone,bc.city,bc.area,bc.store_name,bc.margin_pct,bc.batch_no
         FROM bills b LEFT JOIN customers c ON c.id=b.customer_id LEFT JOIN bill_context bc ON bc.bill_id=b.id`;
  const args = [];
  if (u.role === "delivery") { q += " JOIN deliveries dx ON dx.bill_id=b.id AND dx.employee_id=?"; args.push(u.employee_id); }
  q += " GROUP BY b.id ORDER BY b.id DESC LIMIT 300";
  return (await env.DB.prepare(q).bind(...args).all()).results;
}
async function listBills(env, u) { return json({ ok: true, bills: await listBillsData(env, u) }); }

async function createBill(req, env, user) {
  const b = await req.json();
  if (user.role === "delivery") b.delivery_employee_id = user.employee_id;
  const rows = Array.isArray(b.rows) ? b.rows : [];
  const saleType = b.sale_type === "direct" ? "direct" : "supermarket";
  if (!rows.length) return json({ error: "Add at least one item" }, 400);

  let store = null;
  if (saleType === "supermarket") {
    store = await env.DB.prepare("SELECT * FROM stores WHERE (id=? OR batch_no=?) AND active=1").bind(Number(b.store_id) || 0, String(b.batch_no || "")).first();
    if (!store) return json({ error: "Select a valid batch number for a supermarket bill" }, 400);
    if (user.role === "delivery") {
      const emp = await env.DB.prepare("SELECT assigned_areas FROM employees WHERE id=?").bind(user.employee_id).first();
      const codes = String(emp?.assigned_areas || "").split(",").map(x => x.trim().toUpperCase()).filter(Boolean);
      const selectedArea=String(b.billing_area||"").trim().toUpperCase();
      if(!selectedArea)return json({error:"Select a billing area"},400);
      if(selectedArea==="__OTHERS__"){
        const assignedToArea=codes.some(code=>storeMatchesDeliveryArea(store,code));
        if(!storeAuthorizedForDelivery(store,codes)||assignedToArea)return json({error:"Select a store from the chosen delivery area"},403);
      }else if(!codes.includes(selectedArea)||!storeMatchesDeliveryArea(store,selectedArea)){
        return json({error:"Selected store does not belong to the chosen delivery area"},403);
      }
    }
  } else {
    if (!b.customer_id) return json({ error: "Select the direct customer" }, 400);
  }

  let gross = 0;
  const clean = [];
  for (const x of rows) {
    const item = await env.DB.prepare(
      "SELECT i.*,COALESCE(p.mrp,0) mrp FROM items i LEFT JOIN item_prices p ON p.item_id=i.id WHERE i.id=? AND i.active=1"
    ).bind(Number(x.item_id)).first();
    if (!item) return json({ error: "One selected item is no longer active" }, 400);
    const qty = Math.max(0, Number(x.qty || 0));
    const rq = Math.max(0, Number(x.r_qty || 0));
    const gq = Math.max(0, Number(x.g_qty || 0));
    if (qty <= 0) return json({ error: `Quantity is required for ${item.name}` }, 400);
    if (rq + gq > qty) return json({ error: `R-Qty + G-Qty cannot exceed Qty for ${item.name}` }, 400);
    const net = qty - rq - gq;
    let margin = 0;
    if (store) {
      const mr = await env.DB.prepare("SELECT margin_pct FROM store_item_margins WHERE store_id=? AND item_id=?").bind(store.id, item.id).first();
      margin = mr ? Number(mr.margin_pct || 0) : Number(store.margin_pct || 0);
    } else {
      const mr = await env.DB.prepare("SELECT margin_pct FROM customer_item_margins WHERE customer_id=? AND item_id=?").bind(Number(b.customer_id), item.id).first();
      margin = mr ? Number(mr.margin_pct || 0) : 0;
    }
    const rate = Math.round((Number(item.mrp || 0) * (1 - margin / 100)) * 100) / 100;
    const amount = Math.round(net * rate * 100) / 100;
    gross += amount;
    clean.push({ item, qty, rq, gq, net, rate, amount, margin, gstRate: Math.max(0, Number(item.gst_rate || 0)) });
  }

  const discountMode = b.discount_mode === "amount" ? "amount" : "percent";
  let discountPct = Math.max(0, Number(b.discount_pct || 0));
  let discountAmount = Math.max(0, Number(b.discount_amount || 0));
  if (discountMode === "amount") {
    discountAmount = Math.min(gross, discountAmount);
    discountPct = gross ? Math.round(discountAmount / gross * 10000) / 100 : 0;
  } else {
    discountPct = Math.min(100, discountPct);
    discountAmount = Math.round(gross * discountPct / 100 * 100) / 100;
  }

  let taxable = 0, cgst = 0, sgst = 0, grand = 0;
  const taxed = clean.map(x => {
    const lineDiscount = gross ? Math.round(discountAmount * (x.amount / gross) * 100) / 100 : 0;
    const lineTaxable = Math.max(0, Math.round((x.amount - lineDiscount) * 100) / 100);
    const lineGst = Math.round(lineTaxable * x.gstRate / 100 * 100) / 100;
    const lineCgst = lineGst;
    const lineSgst = 0;
    taxable += lineTaxable; cgst += lineGst;
    const total = Math.round((lineTaxable + lineGst) * 100) / 100; grand += total;
    return { ...x, lineDiscount, lineTaxable, lineCgst, lineSgst, total, lineGst };
  });
  taxable = Math.round(taxable * 100) / 100; cgst = Math.round(cgst * 100) / 100; sgst = Math.round(sgst * 100) / 100; grand = Math.round(grand * 100) / 100;

  const paymentMode = String(b.payment_mode || "").trim();
  const paymentStatus = String(b.payment_status || "Paid") === "Not Paid" ? "Not Paid" : "Paid";
  if (paymentStatus === "Paid" && !paymentMode) return json({ error: "Select a payment mode for a paid bill." }, 400);

  let invoiceNo="";
  const requestedNo=String(b.invoice_no||"").trim();
  if(b.custom_invoice_no && requestedNo){
    const clash=await env.DB.prepare("SELECT 1 FROM bills WHERE invoice_no=? LIMIT 1").bind(requestedNo).first();
    if(clash) return json({error:`Invoice Number '${requestedNo}' already exists. Please enter a unique Invoice Number.`},409);
    invoiceNo=requestedNo;
  } else {
    while(true){
      await env.DB.prepare("UPDATE invoice_sequences SET last_no=last_no+1 WHERE id=1").run();
      const seq=await env.DB.prepare("SELECT last_no FROM invoice_sequences WHERE id=1").first();
      const candidate=`IH-${String(seq.last_no).padStart(6,"0")}`;
      const clash=await env.DB.prepare("SELECT 1 FROM bills WHERE invoice_no=? LIMIT 1").bind(candidate).first();
      if(!clash){invoiceNo=candidate;break;}
    }
  }
  const landmark=String(b.landmark||"").trim()||null;
  const billNo=String(b.bill_no||"").trim()||null;

  const bill = await env.DB.prepare(`INSERT INTO bills(
    invoice_no,bill_no,customer_id,invoice_date,payment_date,amount,status,customer_type,gst_no,order_type,delivery_employee_id,
    reference_no,note,invoice_notes,kilometer_reading,vehicle_no,landmark,gross_amount,discount_pct,discount_amount,taxable_amount,cgst_pct,cgst_amount,
    sgst_pct,sgst_amount,grand_total,payment_mode,paid_amount,balance_amount,created_by,bill_by
  ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING *`).bind(
    invoiceNo,billNo,b.customer_id||null,b.invoice_date||today(),b.payment_date||b.invoice_date||today(),grand,paymentStatus,null,b.gst_no||null,
    b.order_type||"Delivery",b.delivery_employee_id||null,b.reference_no||null,b.note||null,b.invoice_notes||null,(b.kilometer_reading!==undefined&&b.kilometer_reading!==null&&String(b.kilometer_reading)!==""?Number(b.kilometer_reading):null),b.vehicle_no||null,landmark,
    gross,discountPct,discountAmount,taxable,0,cgst,0,sgst,grand,paymentMode||null,paymentStatus==="Paid"?grand:0,paymentStatus==="Paid"?0:grand,(user.role==="owner"?user.username:(user.display_name||user.username)),String(b.bill_by||"Owner")
  ).first();

  const statements = [];
  if (store) {
    statements.push(env.DB.prepare("INSERT INTO bill_context(bill_id,city,area,store_id,store_name,margin_pct,batch_no) VALUES(?,?,?,?,?,?,?)")
      .bind(bill.id, store.city, store.area, store.id, store.name, store.margin_pct, store.batch_no));
  } else {
    const customer = await env.DB.prepare("SELECT city,area,batch_no FROM customers WHERE id=?").bind(Number(b.customer_id)).first();
    statements.push(env.DB.prepare("INSERT INTO bill_context(bill_id,city,area,store_id,store_name,margin_pct,batch_no) VALUES(?,?,?,?,?,?,?)")
      .bind(bill.id, customer?.city || null, customer?.area || null, null, null, 0, customer?.batch_no || null));
  }
  if (paymentStatus === "Paid") statements.push(env.DB.prepare("INSERT INTO payments(bill_id,amount,payment_date,mode,reference,notes) VALUES(?,?,?,?,?,?)")
    .bind(bill.id, grand, b.payment_date || b.invoice_date || today(), paymentMode, b.payment_reference || null, "Full payment for " + invoiceNo));

  for (const x of taxed) {
    statements.push(
      env.DB.prepare(`INSERT INTO bill_items(bill_id,item_id,item_name,unit_type,rate,sale_qty,r_qty,g_qty,total_qty,amount,gst_rate,taxable_amount,cgst_amount,sgst_amount)
                      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(
        bill.id, x.item.id, x.item.name, x.item.unit, x.rate, x.qty, x.rq, x.gq, x.qty, x.amount, x.gstRate, x.lineTaxable, x.lineCgst, x.lineSgst
      ),
      env.DB.prepare("UPDATE items SET stock_qty=MAX(0,stock_qty-?) WHERE id=?").bind(x.qty, x.item.id),
      env.DB.prepare("INSERT INTO stock_movements(item_id,bill_id,movement_type,quantity,r_qty,g_qty,note) VALUES(?,?,?,?,?,?,?)")
        .bind(x.item.id, bill.id, "SALE", x.qty, x.rq, x.gq, "Invoice " + invoiceNo)
    );
  }
  if (b.delivery_employee_id) {
    statements.push(env.DB.prepare(
      "INSERT INTO deliveries(bill_id,employee_id,challan_no,status,delivery_date,notes) VALUES(?,?,?,?,?,?)"
    ).bind(bill.id, b.delivery_employee_id, `DC-${String(bill.id).padStart(6, "0")}`, "Assigned", b.invoice_date || today(), b.note || null));
  }
  await env.DB.batch(statements);
  const d=await getBillData(env,bill.id);
  const nextInvoiceNo=await getNextInvoiceNo(env);
  return json({ok:true,invoice_no:invoiceNo,next_invoice_no:nextInvoiceNo,...d});
}

async function getBill(env, id, u) {
  const d = await getBillData(env, id);
  if (!d.bill) return json({ error: "Bill not found" }, 404);
  if (u.role === "delivery") {
    const assigned = await env.DB.prepare("SELECT 1 FROM deliveries WHERE bill_id=? AND employee_id=? LIMIT 1").bind(id, u.employee_id).first();
    if (!assigned) return json({ error: "This bill is not assigned to you" }, 403);
  }
  return json({ ok: true, ...d });
}
async function getBillData(env, id) {
  const bill = await env.DB.prepare(
    `SELECT b.*,c.name customer_name,c.phone customer_phone,c.address customer_address,
            bc.city,bc.area,bc.store_name,bc.margin_pct,bc.batch_no, e.name delivery_name
     FROM bills b LEFT JOIN customers c ON c.id=b.customer_id
     LEFT JOIN bill_context bc ON bc.bill_id=b.id LEFT JOIN employees e ON e.id=b.delivery_employee_id WHERE b.id=?`
  ).bind(id).first();
  if (!bill) return { bill: null, items: [], payments: [] };
  const items = (await env.DB.prepare(
    "SELECT bi.*, (bi.sale_qty-bi.r_qty-bi.g_qty) net_qty FROM bill_items bi WHERE bill_id=? ORDER BY id"
  ).bind(id).all()).results;
  const payments = (await env.DB.prepare("SELECT * FROM payments WHERE bill_id=? ORDER BY id DESC").bind(id).all()).results;
  return { bill, items, payments };
}

async function cancelBill(env, id, user) {
  const bill = await env.DB.prepare("SELECT * FROM bills WHERE id=?").bind(id).first();
  if (!bill) return json({ error: "Bill not found" }, 404);
  if (bill.status === "Cancelled") return json({ ok: true });
  const items = (await env.DB.prepare("SELECT * FROM bill_items WHERE bill_id=?").bind(id).all()).results;
  const stmts = [
    env.DB.prepare("UPDATE bills SET status='Cancelled' WHERE id=?").bind(id),
    env.DB.prepare("DELETE FROM deliveries WHERE bill_id=?").bind(id),
    env.DB.prepare("DELETE FROM payments WHERE bill_id=?").bind(id)
  ];
  for (const x of items) {
    stmts.push(
      env.DB.prepare("UPDATE items SET stock_qty=stock_qty+? WHERE id=?").bind(x.sale_qty, x.item_id),
      env.DB.prepare("INSERT INTO stock_movements(item_id,bill_id,movement_type,quantity,r_qty,g_qty,note) VALUES(?,?,?,?,?,?,?)")
        .bind(x.item_id, id, "CANCEL_REVERSAL", x.sale_qty, x.r_qty, x.g_qty, "Cancelled invoice " + bill.invoice_no)
    );
  }
  await env.DB.batch(stmts);
  return json({ ok: true });
}

async function listManualChallansData(env) {
  const rows = (await env.DB.prepare(`SELECT mc.*,e.name delivery_name FROM manual_challans mc LEFT JOIN employees e ON e.id=mc.delivery_employee_id ORDER BY mc.id DESC LIMIT 300`).all()).results;
  for (const r of rows) r.items = (await env.DB.prepare("SELECT * FROM manual_challan_items WHERE challan_id=? ORDER BY id").bind(r.id).all()).results;
  return rows;
}
async function listManualChallans(env) { return json({ ok: true, challans: await listManualChallansData(env) }); }
async function createManualChallan(req, env, user) {
  const b = await req.json(); const rows = Array.isArray(b.rows) ? b.rows : [];
  if (!String(b.destination || "").trim()) return json({ error: "Destination is required" }, 400);
  if (!rows.length) return json({ error: "Add at least one challan item" }, 400);
  const clean = [];
  for (const x of rows) {
    const item = await env.DB.prepare("SELECT i.id,i.name,i.unit,COALESCE(p.mrp,0) mrp FROM items i LEFT JOIN item_prices p ON p.item_id=i.id WHERE i.id=? AND i.active=1").bind(Number(x.item_id)).first();
    if (!item) return json({ error: "A challan item is invalid" }, 400);
    const qty = Math.max(0, Number(x.quantity || 0)); if (!qty) return json({ error: `Enter quantity for ${item.name}` }, 400);
    const rate = Math.max(0, Number(x.rate ?? item.mrp)); clean.push({ item, qty, rate, amount: Math.round(qty * rate * 100) / 100 });
  }
  const result = await env.DB.prepare("INSERT INTO manual_challans(challan_no,challan_date,destination,batch_no,delivery_employee_id,status,notes,created_by) VALUES(NULL,?,?,?,?,?,?,?) RETURNING id")
    .bind(b.challan_date || today(), String(b.destination).trim(), b.batch_no || null, Number(b.delivery_employee_id) || null, b.status || "Prepared", b.notes || null, user.username).first();
  const challanNo = `DCN-${String(result.id).padStart(6, '0')}`;
  const stmts = [env.DB.prepare("UPDATE manual_challans SET challan_no=? WHERE id=?").bind(challanNo, result.id)];
  for (const x of clean) stmts.push(env.DB.prepare("INSERT INTO manual_challan_items(challan_id,item_id,item_name,unit,quantity,rate,amount) VALUES(?,?,?,?,?,?,?)").bind(result.id, x.item.id, x.item.name, x.item.unit, x.qty, x.rate, x.amount));
  await env.DB.batch(stmts);
  const challan = (await listManualChallansData(env)).find(x => x.id === result.id);
  return json({ ok: true, challan });
}

async function listFactoryDispatchesData(env, options = {}) {
  let q = `SELECT fd.*, e.name employee_name FROM factory_dispatches fd LEFT JOIN employees e ON e.id=fd.employee_id`;
  const args = [];
  const conds = [];
  if (options.from) { conds.push("fd.dispatch_date >= ?"); args.push(options.from); }
  if (options.to) { conds.push("fd.dispatch_date <= ?"); args.push(options.to); }
  if (conds.length) q += " WHERE " + conds.join(" AND ");
  q += " ORDER BY fd.dispatch_date DESC, fd.id DESC";
  if (options.limit) { q += " LIMIT ?"; args.push(options.limit); } else { q += " LIMIT 300"; }

  let rows = [];
  try {
    rows = (await env.DB.prepare(q).bind(...args).all()).results;
    for (const r of rows) {
      r.items = (await env.DB.prepare("SELECT * FROM factory_dispatch_items WHERE dispatch_id=? ORDER BY id").bind(r.id).all()).results;
    }
  } catch (e) {
    console.error("listFactoryDispatchesData error:", e);
  }
  return rows;
}

async function listFactoryDispatches(req, env, u) {
  if (!["owner", "manager", "dispatch"].includes(u.role)) return json({ error: "Unauthorized" }, 403);
  const url = new URL(req.url);
  const from = url.searchParams.get("from") || "";
  const to = url.searchParams.get("to") || "";
  const dispatches = await listFactoryDispatchesData(env, { from, to });
  return json({ ok: true, dispatches });
}

async function getFactoryDispatch(env, id, u) {
  if (!["owner", "manager", "dispatch"].includes(u.role)) return json({ error: "Unauthorized" }, 403);
  const d = await env.DB.prepare("SELECT fd.*, e.name employee_name FROM factory_dispatches fd LEFT JOIN employees e ON e.id=fd.employee_id WHERE fd.id=?").bind(id).first();
  if (!d) return json({ error: "Dispatch record not found" }, 404);
  d.items = (await env.DB.prepare("SELECT * FROM factory_dispatch_items WHERE dispatch_id=? ORDER BY id").bind(id).all()).results;
  return json({ ok: true, dispatch: d });
}

async function createFactoryDispatch(req, env, u) {
  if (!["owner", "manager", "dispatch"].includes(u.role)) return json({ error: "Unauthorized" }, 403);
  const b = await req.json();
  const rows = Array.isArray(b.rows) ? b.rows : [];
  if (!rows.length) return json({ error: "Add at least one item leaving the factory" }, 400);

  const dispatchDate = b.dispatch_date || today();
  const dateCode = dispatchDate.replaceAll("-", "");
  const takenBy = String(b.taken_by || "").trim();
  if (!takenBy) return json({ error: "Please enter or select who takes the items" }, 400);

  const clean = [];
  let totalQty = 0;
  for (const r of rows) {
    const itemId = Number(r.item_id);
    const item = await env.DB.prepare("SELECT id, name, unit, stock_qty FROM items WHERE id=? AND active=1").bind(itemId).first();
    if (!item) return json({ error: "Invalid item in dispatch list" }, 400);
    const qty = Math.max(0, Number(r.quantity || 0));
    if (!qty) return json({ error: `Enter a valid quantity for ${item.name}` }, 400);
    clean.push({
      item_id: item.id,
      item_name: item.name,
      unit: item.unit || "Piece",
      quantity: qty,
      slot_no: r.slot_no || null,
      notes: r.notes || null
    });
    totalQty += qty;
  }

  const countRes = await env.DB.prepare("SELECT COUNT(*) c FROM factory_dispatches WHERE dispatch_date=?").bind(dispatchDate).first();
  const seq = String(Number(countRes?.c || 0) + 1).padStart(3, "0");
  const dispatchNo = `FD-${dateCode}-${seq}`;

  const empId = Number(b.employee_id) || null;
  const vehicleNo = b.vehicle_no || null;
  const destination = b.destination || null;
  const notes = b.notes || null;

  const res = await env.DB.prepare(
    "INSERT INTO factory_dispatches(dispatch_no, dispatch_date, employee_id, taken_by, vehicle_no, destination, notes, total_qty, created_by) VALUES(?,?,?,?,?,?,?,?,?) RETURNING id"
  ).bind(dispatchNo, dispatchDate, empId, takenBy, vehicleNo, destination, notes, totalQty, u.username).first();

  const dispatchId = res.id;
  const stmts = [];

  for (const x of clean) {
    stmts.push(env.DB.prepare(
      "INSERT INTO factory_dispatch_items(dispatch_id, item_id, item_name, unit, quantity, slot_no, notes) VALUES(?,?,?,?,?,?,?)"
    ).bind(dispatchId, x.item_id, x.item_name, x.unit, x.quantity, x.slot_no, x.notes));

    stmts.push(env.DB.prepare("UPDATE items SET stock_qty=MAX(0, stock_qty - ?) WHERE id=?").bind(x.quantity, x.item_id));
    stmts.push(env.DB.prepare(
      "INSERT INTO stock_movements(item_id, movement_type, quantity, r_qty, g_qty, note) VALUES(?,?,?,?,?,?)"
    ).bind(x.item_id, "FACTORY_DISPATCH", -x.quantity, 0, 0, `Factory dispatch ${dispatchNo} to ${takenBy}`));
  }

  await env.DB.batch(stmts);

  const finalDispatch = (await listFactoryDispatchesData(env, { limit: 10 })).find(x => x.id === dispatchId);
  return json({ ok: true, dispatch: finalDispatch });
}

async function deleteFactoryDispatch(env, id, u) {
  const d = await env.DB.prepare("SELECT * FROM factory_dispatches WHERE id=?").bind(id).first();
  if (!d) return json({ error: "Dispatch not found" }, 404);

  const items = (await env.DB.prepare("SELECT * FROM factory_dispatch_items WHERE dispatch_id=?").bind(id).all()).results;
  const stmts = [];

  for (const it of items) {
    stmts.push(env.DB.prepare("UPDATE items SET stock_qty=stock_qty + ? WHERE id=?").bind(it.quantity, it.item_id));
    stmts.push(env.DB.prepare(
      "INSERT INTO stock_movements(item_id, movement_type, quantity, r_qty, g_qty, note) VALUES(?,?,?,?,?,?)"
    ).bind(it.item_id, "DISPATCH_RESTORE", it.quantity, 0, 0, `Cancelled factory dispatch ${d.dispatch_no}`));
  }

  stmts.push(env.DB.prepare("DELETE FROM factory_dispatches WHERE id=?").bind(id));
  await env.DB.batch(stmts);

  return json({ ok: true, cancelled: true });
}

async function getStats(env) {
  const [customers, lowStock, stores, deliveryBoys] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) v FROM customers").first(),
    env.DB.prepare("SELECT COUNT(*) v FROM items WHERE active=1 AND stock_qty<=reorder_level").first(),
    env.DB.prepare("SELECT COUNT(*) v FROM stores WHERE active=1").first(),
    env.DB.prepare("SELECT COUNT(*) v FROM employees WHERE active=1").first()
  ]);
  return { customers: Number(customers?.v || 0), lowStock: Number(lowStock?.v || 0), stores: Number(stores?.v || 0), deliveryBoys: Number(deliveryBoys?.v || 0) };
}
async function dashboardMetrics(env, url) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('date') || '') ? url.searchParams.get('date') : today();
  const month = /^\d{4}-\d{2}$/.test(url.searchParams.get('month') || '') ? url.searchParams.get('month') : date.slice(0, 7);
  const [daily, monthly, expenses, avg] = await Promise.all([
    env.DB.prepare("SELECT COALESCE(SUM(grand_total),0) v FROM bills WHERE status='Paid' AND invoice_date=?").bind(date).first(),
    env.DB.prepare("SELECT COALESCE(SUM(grand_total),0) v FROM bills WHERE status='Paid' AND substr(invoice_date,1,7)=?").bind(month).first(),
    env.DB.prepare("SELECT COALESCE(SUM(amount),0) v FROM expenses WHERE substr(expense_date,1,7)=?").bind(month).first(),
    env.DB.prepare("SELECT COALESCE(SUM(grand_total),0)/MAX(1,julianday('now','localtime')-julianday(MIN(invoice_date))+1) v FROM bills WHERE status='Paid'").first()
  ]);
  const sales = Number(daily?.v || 0), average = Number(avg?.v || 0);
  return json({ ok: true, date, month, dailySales: sales, monthSales: Number(monthly?.v || 0), monthExpenses: Number(expenses?.v || 0), averageDailySales: average, averageStatus: sales > average * 1.05 ? 'above' : sales < average * 0.95 ? 'below' : 'average' });
}
async function listActivity(env){const r=await env.DB.prepare("SELECT * FROM login_activity ORDER BY id DESC LIMIT 200").all();return json({ok:true,activity:r.results||[]});}
async function reports(env,url){
  const batch=String(url.searchParams.get('batch')||'').trim();
  const from=String(url.searchParams.get('from')||'').trim();
  const to=String(url.searchParams.get('to')||'').trim();
  const dateValid=x=>/^\d{4}-\d{2}-\d{2}$/.test(x);
  const fromDate=dateValid(from)?from:new Date(Date.now()-29*86400000).toISOString().slice(0,10);
  const toDate=dateValid(to)?to:new Date().toISOString().slice(0,10);
  if(fromDate>toDate)return json({error:"From date must be on or before To date"},400);
  const where="b.status='Paid' AND b.invoice_date>=? AND b.invoice_date<=?";
  const batchClause=batch?" AND COALESCE(bc.batch_no,c.batch_no,'')=?":"";
  const baseArgs=[fromDate,toDate,...(batch?[batch]:[])];
  const [sales,bills,paid,items,expenses,payments,daily,monthly,stores,categories,productionDaily,productionRows,itemOptions,batchOptions,filteredBills,stockTakenDaily,stockTakenMonthly] = await Promise.all([
    env.DB.prepare(`SELECT COALESCE(SUM(b.grand_total),0) v FROM bills b LEFT JOIN bill_context bc ON bc.bill_id=b.id LEFT JOIN customers c ON c.id=b.customer_id WHERE ${where}${batchClause}`).bind(...baseArgs).first(),
    env.DB.prepare(`SELECT COUNT(*) v FROM bills b LEFT JOIN bill_context bc ON bc.bill_id=b.id LEFT JOIN customers c ON c.id=b.customer_id WHERE b.status!='Cancelled' AND b.invoice_date>=? AND b.invoice_date<=?${batchClause}`).bind(...baseArgs).first(),
    env.DB.prepare(`SELECT COALESCE(SUM(p.amount),0) v FROM payments p JOIN bills b ON b.id=p.bill_id LEFT JOIN bill_context bc ON bc.bill_id=b.id LEFT JOIN customers c ON c.id=b.customer_id WHERE b.invoice_date>=? AND b.invoice_date<=?${batchClause}`).bind(...baseArgs).first(),
    env.DB.prepare(`SELECT bi.item_name, SUM(bi.sale_qty-bi.r_qty-bi.g_qty) net_qty, SUM(bi.sale_qty) physical_qty, SUM(bi.amount) amount FROM bill_items bi JOIN bills b ON b.id=bi.bill_id LEFT JOIN bill_context bc ON bc.bill_id=b.id LEFT JOIN customers c ON c.id=b.customer_id WHERE ${where}${batchClause} GROUP BY bi.item_name ORDER BY amount DESC LIMIT 12`).bind(...baseArgs).all(),
    env.DB.prepare("SELECT COALESCE(SUM(amount),0) v FROM expenses WHERE expense_date>=? AND expense_date<=?").bind(fromDate, toDate).first(),
    env.DB.prepare(`SELECT COALESCE(p.mode,'Unknown') mode,COUNT(*) count,SUM(p.amount) amount FROM payments p JOIN bills b ON b.id=p.bill_id LEFT JOIN bill_context bc ON bc.bill_id=b.id LEFT JOIN customers c ON c.id=b.customer_id WHERE b.invoice_date>=? AND b.invoice_date<=?${batchClause} GROUP BY COALESCE(p.mode,'Unknown') ORDER BY amount DESC`).bind(...baseArgs).all(),
    env.DB.prepare(`WITH filtered AS (SELECT b.id,b.invoice_date,b.grand_total FROM bills b LEFT JOIN bill_context bc ON bc.bill_id=b.id LEFT JOIN customers c ON c.id=b.customer_id WHERE ${where}${batchClause}), db AS (SELECT invoice_date date,SUM(grand_total) sales,COUNT(*) bills FROM filtered GROUP BY invoice_date), di AS (SELECT f.invoice_date date,SUM(bi.r_qty) rqty,SUM(bi.g_qty) gqty,SUM(bi.sale_qty-bi.r_qty-bi.g_qty) netqty,SUM(bi.sale_qty) physicalqty FROM filtered f JOIN bill_items bi ON bi.bill_id=f.id GROUP BY f.invoice_date) SELECT db.date,db.sales,db.bills,COALESCE(di.rqty,0) rqty,COALESCE(di.gqty,0) gqty,COALESCE(di.netqty,0) netqty,COALESCE(di.physicalqty,0) physicalqty FROM db LEFT JOIN di ON di.date=db.date ORDER BY db.date`).bind(...baseArgs).all(),
    env.DB.prepare("SELECT substr(invoice_date,1,7) month,SUM(grand_total) sales,COUNT(*) bills FROM bills WHERE status!='Cancelled' GROUP BY substr(invoice_date,1,7) ORDER BY month").all(),
    env.DB.prepare(`SELECT COALESCE(NULLIF(bc.store_name,''),c.name,'Direct Customer') name,COALESCE(bc.batch_no,c.batch_no,'') batch_no,SUM(b.grand_total) sales,COUNT(*) bills FROM bills b LEFT JOIN bill_context bc ON bc.bill_id=b.id LEFT JOIN customers c ON c.id=b.customer_id WHERE ${where}${batchClause} GROUP BY 1,2 ORDER BY sales DESC LIMIT 30`).bind(...baseArgs).all(),
    env.DB.prepare("SELECT COALESCE(category,'General') category,SUM(amount) amount FROM expenses WHERE expense_date>=? AND expense_date<=? GROUP BY COALESCE(category,'General') ORDER BY amount DESC").bind(fromDate, toDate).all(),
    env.DB.prepare("SELECT produced_on date,SUM(quantity) quantity FROM batches WHERE produced_on>=? AND produced_on<=? GROUP BY produced_on ORDER BY produced_on").bind(fromDate, toDate).all(),
    env.DB.prepare("SELECT b.produced_on date,i.name item_name,COALESCE(i.unit,'') unit,SUM(b.quantity) quantity FROM batches b JOIN items i ON i.id=b.item_id WHERE b.produced_on>=? AND b.produced_on<=? GROUP BY b.produced_on,i.name,COALESCE(i.unit,'') ORDER BY b.produced_on,i.name,COALESCE(i.unit,'')").bind(fromDate, toDate).all(),
    env.DB.prepare("SELECT DISTINCT name FROM items WHERE active=1 ORDER BY name").all(),
    env.DB.prepare("SELECT batch_no value, (batch_no || ' · ' || COALESCE(NULLIF(name,''),'Store/Customer')) label FROM stores WHERE active=1 AND batch_no IS NOT NULL UNION SELECT batch_no value,(batch_no || ' · ' || name) label FROM customers WHERE batch_no IS NOT NULL ORDER BY value").all(),
    env.DB.prepare(`SELECT b.invoice_no,COALESCE(bc.batch_no,c.batch_no,'') batch_no,COALESCE(NULLIF(bc.store_name,''),c.name,'Individual') store_name,COALESCE(bc.area,c.area,'') area,COALESCE(bc.city,c.city,'') city,b.invoice_date,b.grand_total,b.status FROM bills b LEFT JOIN bill_context bc ON bc.bill_id=b.id LEFT JOIN customers c ON c.id=b.customer_id WHERE b.invoice_date>=? AND b.invoice_date<=?${batchClause} ORDER BY b.invoice_date DESC,b.id DESC LIMIT 500`).bind(...baseArgs).all(),
    env.DB.prepare(`SELECT ds.stock_date,ds.employee_id,COALESCE(e.name,'Staff #'||ds.employee_id) employee_name,ds.item_id,i.name item_name,COALESCE(i.unit,'') unit,ds.qty_taken FROM delivery_daily_stock ds JOIN items i ON i.id=ds.item_id LEFT JOIN employees e ON e.id=ds.employee_id WHERE ds.stock_date>=? AND ds.stock_date<=? ORDER BY ds.stock_date DESC,e.name,i.name`).bind(fromDate,toDate).all(),
    env.DB.prepare(`SELECT substr(ds.stock_date,1,7) month,COUNT(DISTINCT ds.stock_date) days_count,COUNT(*) entries,SUM(ds.qty_taken) total_taken FROM delivery_daily_stock ds GROUP BY substr(ds.stock_date,1,7) ORDER BY month DESC`).all()
  ]);
  return json({ok:true,summary:{sales:Number(sales?.v||0),bills:Number(bills?.v||0),paid:Number(paid?.v||0),expenses:Number(expenses?.v||0)},topItems:items.results,paymentModes:payments.results,dailySales:daily.results,monthlySales:monthly.results,storeSales:stores.results,expenseCategories:categories.results,productionDaily:productionDaily.results,productionItems:productionRows.results||[],itemOptions:itemOptions.results,batchOptions:batchOptions.results,factoryStockDaily:stockTakenDaily.results||[],factoryStockMonthly:stockTakenMonthly.results||[],selectedBatch:batch,fromDate,toDate});
}

function today() { return new Date().toISOString().slice(0, 10); }
function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra } });
}

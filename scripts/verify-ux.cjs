/* Read-only regression checks. Fixtures never connect to Supabase or submit actions. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const root = path.resolve(__dirname, '..');

function clientFor(role = 'tenant', fixtures = {}, signedIn = true) {
  const tables = { profiles: [{ id: 'tenant-a', role, full_name: 'ผู้ใช้ทดสอบ' }], ...fixtures };
  return {
    auth: { getUser: async () => ({ data: { user: signedIn ? { id: 'tenant-a' } : null } }) },
    from(table) {
      let rows = [...(tables[table] ?? [])], single = false;
      const query = {
        select() { return query; },
        eq(key,value) { rows = rows.filter(row => row[key] === value); return query; },
        in(key,values) { rows = rows.filter(row => values.includes(row[key])); return query; },
        is(key,value) { rows = rows.filter(row => row[key] == value); return query; },
        neq(key,value) { rows = rows.filter(row => row[key] !== value); return query; },
        order() { return query; },
        limit(count) { rows = rows.slice(0,count); return query; },
        maybeSingle() { single = true; return query; },
        then(resolve,reject) { return Promise.resolve({ data: single ? rows[0] ?? null : rows, error: null }).then(resolve,reject); },
      };
      return query;
    },
  };
}

function load(relative, client = clientFor()) {
  const cache = new Map();
  const noopAction = async () => ({});
  const link = ({children,prefetch,replace,scroll,...props}) => React.createElement('a',props,children);
  function read(file) {
    file = path.resolve(file);
    if (cache.has(file)) return cache.get(file).exports;
    const module = { exports: {} }; cache.set(file,module);
    const source = fs.readFileSync(file,'utf8');
    const js = ts.transpileModule(source,{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
    const requireForFile = spec => {
      if(spec==='next/link') return link;
      if(spec==='next/navigation') return { redirect: url => {throw new Error('REDIRECT:'+url);}, notFound: () => {throw new Error('NOT_FOUND');}, usePathname: () => '/dashboard' };
      if(spec==='@/lib/supabase/server') return {createClient:async()=>client};
      if(spec==='@/components/feedback-provider') return {useFeedback:()=>({toast(){},confirm:async()=>false})};
      if(/(?:room|invoice|payment)-actions$/.test(spec)) return {RoomActions:()=>null,InvoiceActions:()=>React.createElement('span',null,'ADMIN_ACTION'),PaymentActions:()=>null};
      if(spec.endsWith('/print-button')||spec==='./print-button') return {PrintButton:()=>React.createElement('button',null,'พิมพ์')};
      if(spec.endsWith('/actions')||spec==='./actions') return new Proxy({}, {get:(_,key)=>key==='__esModule'?true:noopAction});
      if(spec.startsWith('@/')||spec.startsWith('.')) {
        const base=spec.startsWith('@/')?path.join(root,'src',spec.slice(2)):path.resolve(path.dirname(file),spec);
        const found=['.tsx','.ts',''].map(ext=>base+ext).find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
        if(!found)throw new Error('Missing module: '+spec);
        return read(found);
      }
      return require(spec);
    };
    const execute=vm.runInThisContext('(function(require,module,exports){'+js+'\n})',{filename:file});
    execute(requireForFile,module,module.exports);
    return module.exports;
  }
  return read(path.join(root,relative));
}

const invoice = { id:'invoice-a', lease_id:'lease-a', room_id:'room-a', invoice_number:'INV-A', billing_month:'2026-09-01', due_date:'2026-09-05', total_amount:1200, rent_amount:1000, water_amount:100, electric_amount:100, other_amount:0, status:'issued', rooms:{room_number:'101'}, leases:{profiles:{full_name:'ผู้เช่า ก'}} };
const payment = { id:'payment-a', invoice_id:'invoice-a', amount:500, paid_at:'2026-09-02T03:00:00Z', method:'cash', reference:null, invoices:invoice };
const fixture = owner => ({ invoices:[invoice], payments:[payment], leases:[{id:'lease-a',tenant_id:owner}], app_settings:[{id:true,apartment_name:'ทดสอบ'}] });

for (const page of [
  {file:'src/app/invoices/[invoiceId]/page.tsx',params:{invoiceId:'invoice-a'}},
  {file:'src/app/receipts/[paymentId]/page.tsx',params:{paymentId:'payment-a'}},
]) {
  test(page.file+': tenant can read own document',async()=>{
    const Page=load(page.file,clientFor('tenant',fixture('tenant-a'))).default;
    const html=renderToStaticMarkup(await Page({params:Promise.resolve(page.params)}));
    assert.match(html,/INV-A/); assert.doesNotMatch(html,/ADMIN_ACTION/);
    assert.match(html,/\/my-account/);
  });
  test(page.file+': tenant cannot read another lease even if query returns its document',async()=>{
    const Page=load(page.file,clientFor('tenant',fixture('tenant-b'))).default;
    await assert.rejects(()=>Page({params:Promise.resolve(page.params)}),/NOT_FOUND/);
  });
  test(page.file+': signed-out user is redirected',async()=>{
    const Page=load(page.file,clientFor('tenant',fixture('tenant-a'),false)).default;
    await assert.rejects(()=>Page({params:Promise.resolve(page.params)}),/REDIRECT:\/login/);
  });
}

test('staff retain invoice management controls',async()=>{
  const Page=load('src/app/invoices/[invoiceId]/page.tsx',clientFor('staff',fixture('tenant-b'))).default;
  const html=renderToStaticMarkup(await Page({params:Promise.resolve({invoiceId:'invoice-a'})}));
  assert.match(html,/ADMIN_ACTION/);
});

test('calendar validation rejects malformed and impossible months',()=>{
  const {validMonth,workflowHref}=load('src/lib/workflow.ts');
  for(const month of ['2026-00','2026-13','2026-1','0000-01','2026-09<script>',''])assert.equal(validMonth(month),false);
  for(const month of ['2026-01','2026-12','2024-02'])assert.equal(validMonth(month),true);
  assert.equal(workflowHref('/meters',{month:'2026-13',roomId:'a&b'},'meter-form'),'/meters?roomId=a%26b#meter-form');
});

test('monthly actions carry exact room, month, and invoice on desktop and mobile',()=>{
  const {MonthlyRoomList}=load('src/app/monthly-workflow/monthly-room-list.tsx');
  const base={roomId:'room-a',roomNumber:'101',tenantName:'ผู้เช่า ก',meterDone:false,invoiceId:null,invoiceNumber:null,invoiceTotal:0,paidAmount:0,balance:0,status:'missing_meter'};
  const rooms=[base,{...base,roomId:'room-b',roomNumber:'102',status:'ready_invoice'},{...base,roomId:'room-c',roomNumber:'103',status:'unpaid',invoiceId:'invoice-c'},{...base,roomId:'room-d',roomNumber:'104',status:'complete',invoiceId:'invoice-d'}];
  const html=renderToStaticMarkup(React.createElement(MonthlyRoomList,{rooms,month:'2026-08'})).replaceAll('&amp;','&');
  assert.ok(html.includes('/meters?month=2026-08&roomId=room-a#meter-form'));
  assert.ok(html.includes('/invoices?month=2026-08&roomId=room-b#invoice-form'));
  assert.ok(html.includes('/payments?month=2026-08&roomId=room-c&invoiceId=invoice-c#payment-form'));
  assert.ok(html.includes('/invoices/invoice-d'));
});

test('room cards include floors above four and link to room details',()=>{
  const {RoomDirectory}=load('src/app/rooms/room-directory.tsx');
  const rooms=[{id:'room-801',room_number:'801',floor:8,room_type:'ห้องแอร์',size_sqm:30,monthly_rent:4500,deposit:4500,water_rate:18,electric_rate:7,status:'vacant'}];
  const html=renderToStaticMarkup(React.createElement(RoomDirectory,{rooms,canArchive:true}));
  assert.match(html,/ชั้น 8/);assert.match(html,/ห้อง 801/);assert.match(html,/href="\/rooms\/room-801"/);
});

const options=[{id:'aug-a',room_id:'room-a',billing_month:'2026-08-01',invoice_number:'AUG-A',outstanding:900,total_amount:1000,due_date:'2026-08-05',room_number:'101',tenant_name:'ผู้เช่า ก'},{id:'sep-a',room_id:'room-a',billing_month:'2026-09-01',invoice_number:'SEP-A',outstanding:1200,total_amount:1200,due_date:'2026-09-05',room_number:'101',tenant_name:'ผู้เช่า ก'}];
for(const [name,props,expected] of [
  ['room and month',{initialRoomId:'room-a',initialMonth:'2026-09'},'sep-a'],
  ['specific invoice',{initialInvoiceId:'aug-a'},'aug-a'],
  ['missing invoice',{initialInvoiceId:'unknown'},''],
  ['missing room',{initialRoomId:'other-room'},''],
  ['no context',{},''],
])test('payment selection: '+name,()=>{
  const {PaymentForm}=load('src/app/payments/payment-form.tsx');
  const html=renderToStaticMarkup(React.createElement(PaymentForm,{invoices:options,...props}));
  assert.ok(html.includes('name="invoiceId" value="'+expected+'"'), 'Must never silently select an unrelated bill');
  if(expected){const month=options.find(item=>item.id===expected).billing_month.slice(0,7);assert.ok(html.includes('/monthly-workflow?month='+month), 'Workflow must show the selected invoice month');}
});

test('staff navigation does not expose owner-only sections',()=>{
  const {AppShell}=load('src/components/app-shell.tsx');
  const staff=renderToStaticMarkup(React.createElement(AppShell,{role:'staff'},React.createElement('p',null,'งาน')));
  const owner=renderToStaticMarkup(React.createElement(AppShell,{role:'owner'},React.createElement('p',null,'งาน')));
  for(const href of ['/reports','/tenants','/settings','/utilities','/audit-logs']){
    assert.ok(!staff.includes('href="'+href+'"'));
    assert.ok(owner.includes('href="'+href+'"'));
  }
});


test('tenant cannot access management details for a room',async()=>{
  const Page=load('src/app/rooms/[roomId]/page.tsx',clientFor('tenant')).default;
  await assert.rejects(()=>Page({params:Promise.resolve({roomId:'00000000-0000-0000-0000-000000000001'})}),/REDIRECT:\/my-account/);
});

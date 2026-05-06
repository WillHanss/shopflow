// ── State ──────────────────────────────────────────
const defaultProducts = [
  {id:1,name:'Camiseta Básica',price:299,stock:50,category:'Ropa',icon:'👕'},
  {id:2,name:'Jeans Slim',price:699,stock:30,category:'Ropa',icon:'👖'},
  {id:3,name:'Tenis Casual',price:999,stock:20,category:'Calzado',icon:'👟'},
  {id:4,name:'Sudadera',price:549,stock:15,category:'Ropa',icon:'🧥'},
  {id:5,name:'Gorra Snapback',price:249,stock:40,category:'Accesorios',icon:'🧢'},
  {id:6,name:'Mochila Urban',price:799,stock:12,category:'Accesorios',icon:'🎒'},
];
const ICONS = ['👕','👖','👟','🧥','🧢','🎒','👗','🕶️','👜','⌚'];
let allProducts = [...defaultProducts];
let cart = [];

const SERVICES = [
  {name:'API Gateway', url:'http://localhost/health',      dotId:'dot-gateway', port:'80'},
  {name:'user-service', url:'http://localhost:3001/health', dotId:'dot-users',   port:'3001'},
  {name:'catalog-service',url:'http://localhost:3002/health',dotId:'dot-catalog',port:'3002'},
  {name:'cart-service', url:'http://localhost:3003/health', dotId:'dot-cart',    port:'3003'},
  {name:'order-service',url:'http://localhost:3004/health', dotId:'dot-orders',  port:'3004'},
];

// ── Tabs ──────────────────────────────────────────
function showTab(tab) {
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  document.getElementById('page-'+tab).classList.add('active');
  event.target.classList.add('active');
  if(tab==='servicios') { checkAllServices(); loadStock(); }
  if(tab==='pedidos') loadOrders();
}

// ── Products ──────────────────────────────────────
function renderProducts(products) {
  const grid = document.getElementById('products-grid');
  if(!products.length){grid.innerHTML='<p style="color:#9ca3af;padding:20px">No se encontraron productos.</p>';return;}
  grid.innerHTML = products.map(p=>{
    const outOfStock = p.stock === 0;
    const low = p.stock > 0 && p.stock <= 5;
    const stockClass = outOfStock?'out':low?'low':'ok';
    const stockText = outOfStock?'Sin stock':low?`⚠️ Solo ${p.stock}`:`✅ ${p.stock} disponibles`;
    return `<div class="card">
      <div class="card-img">${p.icon||'📦'}</div>
      <div class="card-body">
        <h3>${p.name}</h3>
        <div class="cat-tag">${p.category}</div>
        <div class="price">$${p.price.toLocaleString('es-MX')}</div>
        <div class="stock-tag ${stockClass}">${stockText}</div>
        <button class="add-btn" ${outOfStock?'disabled':''} onclick="addToCart(${p.id},'${p.name}',${p.price})">
          ${outOfStock?'Sin stock':'+ Agregar'}
        </button>
      </div>
    </div>`;
  }).join('');
}

function filterProducts(){
  const q=document.getElementById('search-input').value.toLowerCase();
  renderProducts(q ? allProducts.filter(p=>p.name.toLowerCase().includes(q)) : allProducts);
}

async function loadProducts(){
  try{
    const res=await fetch('http://localhost:3002/products',{signal:AbortSignal.timeout(2500)});
    const data=await res.json();
    allProducts=data.products.map((p,i)=>({...p,icon:ICONS[i%ICONS.length]}));
  }catch{ /* usa defaults */ }
  renderProducts(allProducts);
}

// ── Cart ──────────────────────────────────────────
function addToCart(id,name,price){
  const ex=cart.find(i=>i.id===id);
  if(ex) ex.qty++;
  else cart.push({id,name,price,qty:1});
  updateCartUI();
  showToast(`✅ ${name} agregado`);
}
function removeFromCart(id){
  cart=cart.filter(i=>i.id!==id);
  updateCartUI();
}
function updateCartUI(){
  const count=cart.reduce((s,i)=>s+i.qty,0);
  document.getElementById('cart-count').textContent=count;
  const total=cart.reduce((s,i)=>s+i.price*i.qty,0);
  document.getElementById('cart-total').textContent='$'+total.toLocaleString('es-MX');
  const el=document.getElementById('cart-items');
  el.innerHTML=cart.length===0
    ?'<div class="cart-empty">Tu carrito está vacío</div>'
    :cart.map(i=>`<div class="ci">
        <span class="cn">${i.name}</span>
        <span class="cq">x${i.qty}</span>
        <span class="cp">$${(i.price*i.qty).toLocaleString('es-MX')}</span>
        <button class="cr" onclick="removeFromCart(${i.id})">🗑</button>
      </div>`).join('');
}
function toggleCart(){
  document.getElementById('cart-panel').classList.toggle('open');
  document.getElementById('overlay').classList.toggle('open');
}

async function checkout(){
  if(!cart.length) return showToast('⚠️ Agrega productos primero');
  const body={
    userId:'user-'+Math.random().toString(36).slice(2,7),
    items:cart.map(i=>({productId:i.id,name:i.name,price:i.price,qty:i.qty})),
    total:cart.reduce((s,i)=>s+i.price*i.qty,0)
  };
  try{
    const res=await fetch('http://localhost:3004/orders',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(body),
      signal:AbortSignal.timeout(4000)
    });
    const order=await res.json();
    if(res.ok){
      showToast(`🎉 Pedido ${order.id} creado — stock actualizado`);
      cart=[];
      updateCartUI();
      toggleCart();
      await loadProducts(); // refresca stock en la tienda
    } else {
      showToast('❌ Error: '+order.error);
    }
  }catch(e){
    showToast('⚠️ order-service no disponible: '+e.message);
  }
}

// ── Services ──────────────────────────────────────
const svcState = {};

async function checkService(svc){
  try{
    const res=await fetch(svc.url,{signal:AbortSignal.timeout(2500)});
    const data=await res.json();
    svcState[svc.name]={ok:true,data};
    document.getElementById(svc.dotId).className='dot ok';
    return {ok:true,data};
  }catch(e){
    svcState[svc.name]={ok:false,error:e.message};
    document.getElementById(svc.dotId).className='dot err';
    return {ok:false,error:e.message};
  }
}

async function checkAllServices(){
  await Promise.all(SERVICES.map(s=>checkService(s)));
  renderServiceCards();
}

function renderServiceCards(){
  const container=document.getElementById('svc-cards');
  container.innerHTML=SERVICES.map(svc=>{
    const state=svcState[svc.name]||{};
    const ok=state.ok;
    const info=ok&&state.data?JSON.stringify(state.data,null,2):'Sin respuesta';
    return `<div class="svc-card ${ok?'ok':'err'}">
      <div class="svc-name">${svc.name}</div>
      <div class="svc-url">localhost:${svc.port}</div>
      <div class="svc-status">${ok?'✅ ACTIVO':'❌ INACTIVO'}</div>
      <div class="svc-info">${info}</div>
    </div>`;
  }).join('');
}

async function loadStock(){
  try{
    const res=await fetch('http://localhost:3002/products',{signal:AbortSignal.timeout(2500)});
    const data=await res.json();
    const tbody=document.getElementById('stock-tbody');
    tbody.innerHTML=data.products.map(p=>{
      const cls=p.stock===0?'out':p.stock<=5?'low':'ok';
      const label=p.stock===0?'❌ Sin stock':p.stock<=5?`⚠️ ${p.stock}`:`✅ ${p.stock}`;
      return `<tr class="stock-row">
        <td>${p.id}</td><td>${p.name}</td><td>${p.category}</td>
        <td>$${p.price.toLocaleString('es-MX')}</td>
        <td class="stock-tag ${cls}">${label}</td>
      </tr>`;
    }).join('');
  }catch{
    document.getElementById('stock-tbody').innerHTML='<tr><td colspan="5" style="text-align:center;color:#9ca3af">catalog-service no disponible</td></tr>';
  }
}

async function loadOrders(){
  try{
    const res=await fetch('http://localhost:3004/orders',{signal:AbortSignal.timeout(2500)});
    const data=await res.json();
    const tbody=document.getElementById('orders-tbody');
    const noOrders=document.getElementById('no-orders');
    if(!data.orders||!data.orders.length){tbody.innerHTML='';noOrders.style.display='block';return;}
    noOrders.style.display='none';
    tbody.innerHTML=data.orders.map(o=>`<tr>
      <td style="font-family:monospace;font-size:.75rem">${o.id}</td>
      <td>${o.userId}</td>
      <td>${o.items.map(i=>`${i.name} x${i.qty}`).join(', ')}</td>
      <td>$${o.total.toLocaleString('es-MX')}</td>
      <td><span class="badge ${o.status}">${o.status}</span></td>
      <td style="font-size:.75rem">${new Date(o.createdAt).toLocaleString('es-MX')}</td>
    </tr>`).join('');
  }catch{
    document.getElementById('orders-tbody').innerHTML='<tr><td colspan="6" style="text-align:center;color:#9ca3af">order-service no disponible</td></tr>';
  }
}

// ── API Tester ─────────────────────────────────────
async function callApi(){
  const url=document.getElementById('api-select').value;
  const box=document.getElementById('api-response');
  box.style.display='block';
  box.textContent='⏳ Llamando a '+url+' ...';
  try{
    const res=await fetch(url,{signal:AbortSignal.timeout(3000)});
    const data=await res.json();
    box.textContent=JSON.stringify(data,null,2);
  }catch(e){
    box.textContent='❌ Error: '+e.message;
  }
}

async function callApiAll(){
  const box=document.getElementById('api-response');
  box.style.display='block';
  box.textContent='⏳ Haciendo health check a todos los servicios...\n\n';
  for(const svc of SERVICES){
    try{
      const res=await fetch(svc.url,{signal:AbortSignal.timeout(2500)});
      const data=await res.json();
      box.textContent+=`✅ ${svc.name} (${svc.url})\n${JSON.stringify(data)}\n\n`;
    }catch(e){
      box.textContent+=`❌ ${svc.name} (${svc.url})\nError: ${e.message}\n\n`;
    }
  }
}

// ── Toast ──────────────────────────────────────────
function showToast(msg){
  const t=document.getElementById('toast');
  t.textContent=msg;
  t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),2800);
}

// ── Init ──────────────────────────────────────────
loadProducts();
checkAllServices();
setInterval(checkAllServices,15000);

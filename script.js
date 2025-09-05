// Datos iniciales de productos (ejemplo)
const PRODUCTS = [
  { id: 'p1', name: 'Polera Urbana Negra', price: 59.9, img: 'images/polera-negra.jpg'},
  { id: 'p2', name: 'Sudadera Gris', price: 89.0, img: 'images/sudadera-gris.jpg'},
  { id: 'p3', name: 'Jean Slim Fit', price: 119.5, img: 'images/jean-slim.jpg'},
  { id: 'p4', name: 'Gorra Logo', price: 29.9, img: 'images/gorra.jpg'}
];

// DOM
const productsEl = document.getElementById('products');
const searchEl = document.getElementById('search');
const sortEl = document.getElementById('sort');
const cartBtn = document.getElementById('cart-btn');
const cartCountEl = document.getElementById('cart-count');
const cartModal = document.getElementById('cart-modal');
const cartItemsEl = document.getElementById('cart-items');
const cartTotalEl = document.getElementById('cart-total');
const closeCartBtn = document.getElementById('close-cart');
const checkoutBtn = document.getElementById('checkout');
const clearCartBtn = document.getElementById('clear-cart');

let cart = JSON.parse(localStorage.getItem('cart_v1') || '{}');

function saveCart(){ localStorage.setItem('cart_v1', JSON.stringify(cart)); }
function updateCartUI(){
  const qty = Object.values(cart).reduce((s,n)=>s+n,0);
  cartCountEl.textContent = qty;
  cartItemsEl.innerHTML = '';
  let total = 0;
  for(const [id,qty] of Object.entries(cart)){
    const p = PRODUCTS.find(x=>x.id===id);
    if(!p) continue;
    total += p.price * qty;
    const li = document.createElement('li');
    li.innerHTML = `<div><strong>${p.name}</strong><div class="muted">S/ ${p.price.toFixed(2)} x ${qty}</div></div>
                    <div>
                      <button data-id="${id}" class="dec">−</button>
                      <button data-id="${id}" class="inc">+</button>
                    </div>`;
    cartItemsEl.appendChild(li);
  }
  cartTotalEl.textContent = total.toFixed(2);
  // attach inc/dec
  cartItemsEl.querySelectorAll('.inc').forEach(btn=>{
    btn.onclick = ()=>{ const id = btn.dataset.id; cart[id] = (cart[id]||0)+1; saveCart(); updateCartUI(); };
  });
  cartItemsEl.querySelectorAll('.dec').forEach(btn=>{
    btn.onclick = ()=>{ const id = btn.dataset.id; cart[id] = Math.max(0,(cart[id]||0)-1); if(cart[id]===0) delete cart[id]; saveCart(); updateCartUI(); };
  });
}

function addToCart(id){
  cart[id] = (cart[id]||0) + 1;
  saveCart();
  updateCartUI();
}

function renderProducts(list){
  productsEl.innerHTML = '';
  list.forEach(p=>{
    const card = document.createElement('div'); card.className='card';
    card.innerHTML = `
      <img src="${p.img}" alt="${p.name}" onerror="this.src='images/placeholder.png'"/>
      <h4>${p.name}</h4>
      <div class="price">S/ ${p.price.toFixed(2)}</div>
      <div class="actions">
        <button class="buy" data-id="${p.id}">Agregar</button>
        <button class="secondary view" data-id="${p.id}">Ver</button>
      </div>
    `;
    productsEl.appendChild(card);
  });
  // attach buy buttons
  productsEl.querySelectorAll('.buy').forEach(b=>{
    b.onclick = ()=> addToCart(b.dataset.id);
  });
}

function applyFilters(){
  const q = searchEl.value.trim().toLowerCase();
  let out = PRODUCTS.filter(p => p.name.toLowerCase().includes(q));
  const sort = sortEl.value;
  if(sort === 'price-asc') out.sort((a,b)=>a.price-b.price);
  if(sort === 'price-desc') out.sort((a,b)=>b.price-a.price);
  renderProducts(out);
}

// init
updateCartUI();
applyFilters();

// listeners
searchEl.oninput = applyFilters;
sortEl.onchange = applyFilters;
cartBtn.onclick = ()=> cartModal.classList.remove('hidden');
closeCartBtn.onclick = ()=> cartModal.classList.add('hidden');
checkoutBtn.onclick = ()=> {
  alert('Pago simulado. Implementar integración con pasarela en producción.');
  cart = {}; saveCart(); updateCartUI(); cartModal.classList.add('hidden');
};
clearCartBtn.onclick = ()=> { if(confirm('Vaciar carrito?')){ cart={}; saveCart(); updateCartUI(); } };

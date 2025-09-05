// script.js (type="module")
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";

/* ======= 1) Pega tu configuración de Firebase aquí =======
  - Ve a Firebase Console -> tu proyecto -> Add Web App -> copia firebaseConfig
  - Reemplaza el objeto vacío abajo con tu config.
*/
const firebaseConfig = {
  apiKey: "AIzaSyD1y0bfv6Void6mnMluxlTDJQ-mWNVAvY8",
  authDomain: "la-ropa-5d96a.firebaseapp.com",
  projectId: "la-ropa-5d96a",
  storageBucket: "la-ropa-5d96a.appspot.com",
  messagingSenderId: "63244343069",
  appId: "1:63244343069:web:f920a8e8f6cf991326bf4",
  measurementId: "G-3RYZ8MMMN1"
};

/* ======================================================== */

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

/* ---------- Datos de ejemplo (modifícalos / agrega imágenes en images/) --------- */
const PRODUCTS = [
  { id: 'p1', name: 'Polera Urbana Negra', price: 59.9, img: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTf29l7sf7xrxVRHfvrUY7HVePeR3-9aNvhpg&s'},
  { id: 'p2', name: 'Sudadera Gris', price: 89.0, img: 'https://www.gzuck.com/producto-img/400/5041606744_2.jpg'},
  { id: 'p3', name: 'Jean Slim Fit', price: 119.5, img: 'https://www.gzuck.com/assets/upload/home/s1/1752159479-CP-DESKTOP.webp'},
  { id: 'p4', name: 'Gorra Logo', price: 29.9, img: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS7B8iTV7YB9VbFmgI8fAbrX-Waqj2HRJ0NlQ&s'}
];
/* ------------------------------------------------------------------------------- */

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

const loginBtn = document.getElementById('login-btn');
const authModal = document.getElementById('auth-modal');
const closeAuthBtn = document.getElementById('close-auth');
const showLoginBtn = document.getElementById('show-login');
const showSignupBtn = document.getElementById('show-signup');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const userBox = document.getElementById('user-box');
const userEmailEl = document.getElementById('user-email');
const logoutBtn = document.getElementById('logout-btn');

let cart = JSON.parse(localStorage.getItem('cart_v2') || '{}');
let currentUser = null;

/* ---------- Helper: guardar localmente y en Firestore si el usuario está autenticado ---------- */
function saveCartLocal(){
  localStorage.setItem('cart_v2', JSON.stringify(cart));
  if(currentUser) saveCartToFirestore();
}

async function saveCartToFirestore(){
  if(!currentUser) return;
  const ref = doc(db, 'carts', currentUser.uid);
  try {
    await setDoc(ref, { items: cart }, { merge: true });
  } catch(err){ console.error('Error guardando carrito en Firestore', err); }
}

async function loadCartFromFirestore(uid){
  try {
    const ref = doc(db, 'carts', uid);
    const snap = await getDoc(ref);
    if(snap.exists()){
      const remote = snap.data().items || {};
      // Si hay carrito local y remoto, hacemos merge (remote wins on same product)
      cart = { ...cart, ...remote };
      saveCartLocal();
    }
  } catch(err){ console.error('Error cargando carrito', err); }
}

/* ---------- Carrito UI ---------- */
function updateCartUI(){
  const qty = Object.values(cart).reduce((s,n)=>s+n,0);
  cartCountEl.textContent = qty;
  cartItemsEl.innerHTML = '';
  let total = 0;
  for(const [id,qty] of Object.entries(cart)){
    const p = PRODUCTS.find(x=>x.id===id); if(!p) continue;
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
  cartItemsEl.querySelectorAll('.inc').forEach(btn=>{
    btn.onclick = ()=>{ const id = btn.dataset.id; cart[id] = (cart[id]||0)+1; saveCartLocal(); updateCartUI(); };
  });
  cartItemsEl.querySelectorAll('.dec').forEach(btn=>{
    btn.onclick = ()=>{ const id = btn.dataset.id; cart[id] = Math.max(0,(cart[id]||0)-1); if(cart[id]===0) delete cart[id]; saveCartLocal(); updateCartUI(); };
  });
}

/* ---------- Producto render ---------- */
function renderProducts(list){
  productsEl.innerHTML = '';
  list.forEach(p=>{
    const card = document.createElement('div'); card.className='card';
    card.innerHTML = `
      <img src="${p.img}" alt="${p.name}" loading="lazy" onerror="this.src='images/placeholder.png'"/>
      <h4>${p.name}</h4>
      <div class="price">S/ ${p.price.toFixed(2)}</div>
      <div class="actions">
        <button class="buy" data-id="${p.id}">Agregar</button>
        <button class="ghost view" data-id="${p.id}">Ver</button>
      </div>
    `;
    productsEl.appendChild(card);
  });
  productsEl.querySelectorAll('.buy').forEach(b=>{
    b.onclick = ()=>{ addToCart(b.dataset.id); };
  });
}

function addToCart(id){
  cart[id] = (cart[id]||0) + 1; saveCartLocal(); updateCartUI();
}

function applyFilters(){
  const q = searchEl.value.trim().toLowerCase();
  let out = PRODUCTS.filter(p => p.name.toLowerCase().includes(q));
  const sort = sortEl.value;
  if(sort === 'price-asc') out.sort((a,b)=>a.price-b.price);
  if(sort === 'price-desc') out.sort((a,b)=>b.price-a.price);
  renderProducts(out);
}

/* ---------- Auth (signup / login / logout) ---------- */
onAuthStateChanged(auth, async (user)=>{
  currentUser = user;
  if(user){
    loginBtn.classList.add('hidden');
    userBox.classList.remove('hidden');
    userEmailEl.textContent = user.email;
    // cargar carrito remoto y sincronizar
    await loadCartFromFirestore(user.uid);
  } else {
    loginBtn.classList.remove('hidden');
    userBox.classList.add('hidden');
    userEmailEl.textContent = '';
  }
  updateCartUI();
});

loginBtn.onclick = ()=> authModal.classList.remove('hidden');
closeAuthBtn.onclick = ()=> authModal.classList.add('hidden');
showLoginBtn.onclick = ()=>{
  showLoginBtn.classList.add('active'); showSignupBtn.classList.remove('active');
  loginForm.classList.remove('hidden'); signupForm.classList.add('hidden');
};
showSignupBtn.onclick = ()=>{
  showSignupBtn.classList.add('active'); showLoginBtn.classList.remove('active');
  signupForm.classList.remove('hidden'); loginForm.classList.add('hidden');
};

signupForm.onsubmit = async (e)=>{
  e.preventDefault();
  const email = document.getElementById('signup-email').value;
  const pass = document.getElementById('signup-pass').value;
  try {
    const userCred = await createUserWithEmailAndPassword(auth, email, pass);
    // crear doc inicial de carrito (opcional)
    await setDoc(doc(db,'carts', userCred.user.uid), { items: cart }, { merge: true });
    authModal.classList.add('hidden');
    alert('Cuenta creada con éxito');
  } catch(err){ alert('Error al crear cuenta: '+err.message); }
};

loginForm.onsubmit = async (e)=>{
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const pass = document.getElementById('login-pass').value;
  try {
    await signInWithEmailAndPassword(auth, email, pass);
    authModal.classList.add('hidden');
  } catch(err){ alert('Error al iniciar sesión: '+err.message); }
};

logoutBtn.onclick = async ()=> {
  await signOut(auth);
  // tras logout, mantenemos carrito en local
  alert('Sesión cerrada');
};

/* ---------- UI listeners ---------- */
updateCartUI();
applyFilters();

searchEl.oninput = applyFilters;
sortEl.onchange = applyFilters;
cartBtn.onclick = ()=> cartModal.classList.remove('hidden');
closeCartBtn.onclick = ()=> cartModal.classList.add('hidden');
checkoutBtn.onclick = ()=> {
  alert('Pago simulado. Integra una pasarela real en producción.');
  cart = {}; saveCartLocal(); updateCartUI(); cartModal.classList.add('hidden');
};
clearCartBtn.onclick = ()=> { if(confirm('Vaciar carrito?')){ cart={}; saveCartLocal(); updateCartUI(); } };

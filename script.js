let cart = JSON.parse(localStorage.getItem('shoppingCart')) || [];
let productStock = JSON.parse(localStorage.getItem('productStock')) || {};
const defaultStock = 5;

const productList = document.querySelector('.product-list');
const cartIconBtn = document.querySelector('.cart');
const cartModal = document.getElementById('cart-modal');
const closeCartBtn = document.getElementById('close-cart');
const cartItemsContainer = document.getElementById('cart-items-container');
const cartTotalElement = document.getElementById('cart-total');
const checkoutBtn = document.getElementById('checkout-btn');
const globalCartBadge = document.getElementById('global-cart-badge');

const parsePrice = (text) => Number(String(text).replace(/[^\d.-]/g, '')) || 0;
const formatVND = (num) => Number.isFinite(num) ? num.toLocaleString('en-US') + 'VND' : '0VND';

cart = cart.map(item => ({ ...item, price: parsePrice(item.price), quantity: Math.max(1, parseInt(item.quantity) || 1) }));

document.querySelectorAll('.wrapper').forEach((wrapper, index) => {
    wrapper.dataset.productId = index;
    productStock[index] = productStock[index] ?? defaultStock;
    
    wrapper.querySelector('.product-details .btn').insertAdjacentHTML('beforebegin', `
        <div class="stock">Còn lại: <span class="stock-count">${productStock[index]}</span></div>
    `);
    updateStockDisplay(index);
});

function updateStockDisplay(id) {
    const wrapper = document.querySelector(`.wrapper[data-product-id="${id}"]`);
    if (!wrapper) return;
    const stock = productStock[id] ?? 0;
    wrapper.querySelector('.stock-count').innerText = stock;
    wrapper.querySelector('.btn').disabled = stock === 0;
}

function syncState() {
    localStorage.setItem('shoppingCart', JSON.stringify(cart));
    localStorage.setItem('productStock', JSON.stringify(productStock));

    if (globalCartBadge) globalCartBadge.innerText = cart.reduce((acc, item) => acc + item.quantity, 0);

    cartItemsContainer.innerHTML = cart.length === 0 
        ? '<p style="text-align:center; color:#757575; padding:20px 0;">Giỏ hàng trống.</p>' 
        : '';
        
    let total = 0;
    cart.forEach((item, idx) => {
        total += item.price * item.quantity;
        const itemDiv = document.createElement('div');
        itemDiv.classList.add('cart-item');
        itemDiv.innerHTML = `
            <img src="${item.imgSrc}" alt="${item.title}" class="cart-item-img">
            <div class="cart-item-details">
                <div class="cart-item-title">${item.title}</div>
                <div class="cart-item-price">${formatVND(item.price)}</div>
            </div>
            <div class="quantity-controls">
                <button class="qty-btn minus" data-index="${idx}">-</button>
                <input type="number" class="qty-input" value="${item.quantity}" min="1" data-index="${idx}">
                <button class="qty-btn plus" data-index="${idx}">+</button>
            </div>
            <button class="remove-btn" data-index="${idx}">Xóa</button>`;
        cartItemsContainer.appendChild(itemDiv);
    });
    cartTotalElement.innerText = formatVND(total);
}

productList.addEventListener('click', (e) => {
    if (!e.target.classList.contains('btn')) return;
    e.preventDefault();

    const wrapper = e.target.closest('.wrapper');
    const id = wrapper.dataset.productId;
    
    if ((productStock[id] ?? 0) === 0) return alert('Sản phẩm đã hết hàng.');

    const existing = cart.find(item => item.productId === id);
    if (existing) existing.quantity += 1;
    else cart.push({ 
        productId: id,
        title: wrapper.querySelector('.title').innerText, 
        price: parsePrice(wrapper.querySelector('.price').innerText), 
        imgSrc: wrapper.querySelector('.img').src, 
        quantity: 1 
    });

    
    productStock[id]--;
    updateStockDisplay(id);
    syncState();
    cartModal.style.display = 'block';
});

cartItemsContainer.addEventListener('input', handleCartAdjustment);
cartItemsContainer.addEventListener('click', handleCartAdjustment);

function handleCartAdjustment(e) {
    const idx = e.target.dataset.index;
    if (idx === undefined || !cart[idx]) return;

    const item = cart[idx];
    const id = item.productId;
    const stock = productStock[id] ?? 0;

    if (e.type === 'click' && e.target.classList.contains('plus') && stock > 0) {
        item.quantity++;
        productStock[id]--;
    } else if (e.type === 'click' && e.target.classList.contains('minus') && item.quantity > 1) {
        item.quantity--;
        productStock[id]++;
    } else if (e.type === 'click' && e.target.classList.contains('remove-btn')) {
        productStock[id] += item.quantity;
        cart.splice(idx, 1);
    } else if (e.type === 'input' && e.target.classList.contains('qty-input')) {
        let newQty = Math.max(1, parseInt(e.target.value) || 1);
        const delta = newQty - item.quantity;
        
        if (delta > 0 && delta > stock) newQty = item.quantity + stock; 
        productStock[id] += (item.quantity - newQty);
        item.quantity = newQty;
    } else return; 

    updateStockDisplay(id);
    syncState();
}

cartIconBtn.addEventListener('click', () => { syncState(); cartModal.style.display = 'block'; });
closeCartBtn.addEventListener('click', () => cartModal.style.display = 'none');
window.addEventListener('click', (e) => { if (e.target === cartModal) cartModal.style.display = 'none'; });

checkoutBtn.addEventListener('click', () => {
    if (cart.length === 0) return alert("Giỏ hàng của bạn đang trống!");
    
    alert(`Cảm ơn bạn đã đặt hàng!\nTổng thanh toán là: ${cartTotalElement.innerText}`);
    cart = [];
    syncState();
    cartModal.style.display = 'none';
});

syncState();
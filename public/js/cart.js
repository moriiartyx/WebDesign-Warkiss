// cart.js - a simple shopping cart that lives in the browser's localStorage.
//
// The cart is saved as a list of { id, qty } objects, for example:
//   [ { "id": "1", "qty": 2 }, { "id": "4", "qty": 1 } ]
// Only ids and quantities are stored. Names, prices and images are looked
// up from /api/products, so they always match products.json.
//
// You do NOT need to change this file to style your cart.
// To change how a cart row looks, edit cartItemHTML() and cartSummaryHTML()
// below, or just style the class names they use in your CSS.

const CART_KEY = 'cart';

// ---------- HTML templates: change these to restyle the cart page ----------

// HTML for one row in the cart. "product" comes from products.json.
// HTML for one row in the cart. "product" comes from products.json.
function cartItemHTML(product, qty) {
    return `
    <li class="list-group-item">
      <div class="row align-items-center g-3">
        <div class="col-4 col-md-2">
          <img src="${product.image}" alt="" class="img-fluid rounded">
        </div>
        <div class="col-8 col-md-4">
          <a href="/product/${product.id}" class="text-decoration-none text-reset fw-semibold">${product.name}</a>
          <p class="text-muted mb-0">${euro(product.price)} each</p>
        </div>
        <div class="col-6 col-md-2">
          <label for="qty-${product.id}" class="form-label small mb-1">Quantity</label>
          <input type="number" class="form-control" id="qty-${product.id}" min="1" max="99"
                 value="${qty}" data-qty="${product.id}">
        </div>
        <div class="col-3 col-md-2 text-md-end">
          <p class="fw-bold mb-0">${euro(product.price * qty)}</p>
        </div>
        <div class="col-3 col-md-2 text-end">
          <button type="button" class="btn btn-outline-dark btn-sm" data-remove="${product.id}">
            Remove <span class="visually-hidden">${product.name}</span>
          </button>
        </div>
      </div>
    </li>`;
}

// HTML for the total at the bottom of the cart
function cartSummaryHTML(total) {
    return `
    <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mt-4">
      <p class="fs-5 mb-0">Total: <strong>${euro(total)}</strong></p>
      <a href="/checkout" class="btn btn-dark btn-lg">Go to checkout</a>
    </div>`;
}

// HTML shown when the cart has nothing in it
function emptyCartHTML() {
    return `
    <div class="text-center my-5">
      <p class="lead">Your cart is empty.</p>
      <a href="/shop" class="btn btn-dark">Visit the shop</a>
    </div>`;
}

// ---------- reading and saving the cart ----------

// get the cart from localStorage (an empty list if nothing is saved yet)
function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch (error) {
    // the saved data was broken, so start again with an empty cart
    return [];
  }
}

// save the cart to localStorage and update the count in the nav
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}

// add one of a product (or more, if qty is given)
function addToCart(id, qty = 1) {
  const cart = getCart();
  const item = cart.find((i) => i.id === id);
  if (item) {
    item.qty += qty; // already in the cart: increase the quantity
  } else {
    cart.push({ id: id, qty: qty }); // not in the cart yet: add it
  }
  saveCart(cart);
}

// change the quantity of a product that is already in the cart
function setQuantity(id, qty) {
  const cart = getCart();
  const item = cart.find((i) => i.id === id);
  if (item) {
    item.qty = qty;
    saveCart(cart);
  }
}

// take a product out of the cart completely
function removeFromCart(id) {
  const cart = getCart().filter((i) => i.id !== id);
  saveCart(cart);
}

// empty the whole cart (useful after checkout)
function clearCart() {
  saveCart([]);
}

// total number of items, e.g. 2 coffees + 1 mug = 3
function cartCount() {
  return getCart().reduce((sum, i) => sum + i.qty, 0);
}

// ---------- updating the page ----------

// format a number as euro, e.g. 12.5 -> "€12.50"
function euro(amount) {
  return '€' + Number(amount).toFixed(2);
}

// put the item count into every element with data-cart-count
function updateCartCount() {
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    el.textContent = cartCount();
  });
}

// build the cart page from what is in localStorage
async function renderCart() {
  const container = document.getElementById('cart-items');
  const cart = getCart();

  if (cart.length === 0) {
    container.innerHTML = emptyCartHTML();
    return;
  }

  // get the full product details from the server
  const response = await fetch('/api/products');
  const products = await response.json();

  let rows = '';
  let total = 0;
  cart.forEach((item) => {
    const product = products.find((p) => p.id === item.id);
    if (product) {
      rows += cartItemHTML(product, item.qty);
      total += product.price * item.qty;
    }
  });

    container.innerHTML = `<ul class="list-group">${rows}</ul>` + cartSummaryHTML(total);
}

// ---------- listening for clicks and changes ----------

// one click listener for the whole page. It checks what was clicked.
document.addEventListener('click', (event) => {
  // an "Add to cart" button
  const addButton = event.target.closest('[data-add-to-cart]');
  if (addButton) {
    const id = addButton.dataset.addToCart;
    addToCart(id);
    // show a message near the button (screen readers read it out too)
    const message = addButton.parentElement.querySelector('[data-cart-message]')
                 || document.querySelector('[data-cart-message]');
    if (message) {
      const card = addButton.closest('article');
      const name = card ? card.querySelector('h1, h2').textContent : 'Item';
      message.textContent = `Added ${name} to your cart.`;
    }
  }

  // a "Remove" button on the cart page
  const removeButton = event.target.closest('[data-remove]');
  if (removeButton) {
    removeFromCart(removeButton.dataset.remove);
    renderCart();
  }
});

// a quantity box on the cart page was changed
document.addEventListener('change', async (event) => {
  if (event.target.matches('[data-qty]')) {
    const id = event.target.dataset.qty;
    const qty = parseInt(event.target.value, 10);
    if (qty > 0) {
      setQuantity(id, qty);
    } else {
      removeFromCart(id);
    }
    await renderCart();
    // redrawing the cart replaces the box, so put keyboard focus back on it
    const box = document.getElementById('qty-' + id);
    if (box) box.focus();
  }
});

// when the page first loads
updateCartCount();
if (document.getElementById('cart-items')) {
  renderCart();
}
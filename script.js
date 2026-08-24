// =========================================================
// Hivaali Organics — script.js
// Shared JS for all pages (index, about, products, contact)
// Includes backend integration, Cart drawer, and Scroll Reveal
// =========================================================

const API_URL = "http://localhost:5000/api";

// Local cart state
let cartItems = [];

// =========================================================
// Auth Helpers
// =========================================================
function getAuthToken() {
  return localStorage.getItem("token");
}

function getCurrentUser() {
  const userStr = localStorage.getItem("user");
  try {
    return userStr ? JSON.parse(userStr) : null;
  } catch (e) {
    return null;
  }
}

// Update Navbar to reflect Login/Hi user name
function updateNavbarAuth() {
  const user = getCurrentUser();
  const userItem = document.getElementById("nav-user-item");
  const userLink = document.getElementById("nav-user-link");
  const contactLink = document.getElementById("nav-contact-link");
  
  if (user) {
    if (userLink) {
      userLink.textContent = `Hi, ${user.name.split(" ")[0]}`;
      userLink.href = "contact.html"; // goes to dashboard
    }
    // Swap active highlights
    if (window.location.pathname.includes("contact.html")) {
      if (contactLink) contactLink.classList.remove("active");
      if (userLink) userLink.classList.add("active");
    }
  } else {
    if (userLink) {
      userLink.textContent = "Login";
      userLink.href = "contact.html";
      userLink.classList.remove("active");
    }
    if (window.location.pathname.includes("contact.html") && contactLink) {
      contactLink.classList.add("active");
    }
  }
}

// =========================================================
// Scroll Reveal System (Intersection Observer)
// =========================================================
function initScrollReveal() {
  const observerOptions = {
    root: null,
    rootMargin: "0px 0px -50px 0px", // triggers slightly before entering
    threshold: 0.1
  };

  const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("revealed");
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  document.querySelectorAll(".reveal-on-scroll").forEach(el => {
    // Add grid stagger delays automatically
    const grid = el.closest(".category-grid, .product-grid, .values-grid");
    if (grid) {
      const cards = Array.from(grid.querySelectorAll(".category-card, .product-card, .value-card"));
      const position = cards.indexOf(el);
      if (position !== -1) {
        el.classList.add(`reveal-delay-${(position % 4) + 1}`);
      }
    }
    observer.observe(el);
  });
}

// =========================================================
// Cart State & Drawer Logic
// =========================================================
const cartDrawer = document.getElementById("cart-drawer");
const cartOverlay = document.getElementById("cart-drawer-overlay");
const cartToggleBtn = document.getElementById("cart-toggle-btn");
const cartCloseBtn = document.getElementById("cart-close-btn");

if (cartToggleBtn && cartDrawer && cartOverlay) {
  cartToggleBtn.addEventListener("click", (e) => {
    e.preventDefault();
    openCartDrawer();
  });
  
  cartCloseBtn.addEventListener("click", () => {
    closeCartDrawer();
  });
  
  cartOverlay.addEventListener("click", () => {
    closeCartDrawer();
  });
}

function openCartDrawer() {
  cartDrawer.classList.add("active");
  cartOverlay.classList.add("active");
  renderCart();
}

function closeCartDrawer() {
  cartDrawer.classList.remove("active");
  cartOverlay.classList.remove("active");
  
  // Close checkout sub-form
  const checkoutFormContainer = document.getElementById("checkout-form-container");
  const checkoutBtn = document.getElementById("cart-checkout-btn");
  if (checkoutFormContainer) checkoutFormContainer.style.display = "none";
  if (checkoutBtn) checkoutBtn.style.display = "block";
}

async function fetchCart() {
  const token = getAuthToken();
  if (token) {
    try {
      const res = await fetch(`${API_URL}/cart`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        cartItems = data.items || [];
        updateCartBadge();
        return;
      }
    } catch (e) {
      console.warn("Failed to fetch cart from API. Using offline guest cart fallback.", e);
    }
  }
  
  // Guest cart fallback
  const localCart = localStorage.getItem("guest_cart");
  cartItems = localCart ? JSON.parse(localCart) : [];
  updateCartBadge();
}

async function addToCart(productId, name, price, image, category) {
  const token = getAuthToken();
  if (token) {
    try {
      const res = await fetch(`${API_URL}/cart`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ productId, quantity: 1 })
      });
      if (res.ok) {
        await fetchCart();
        openCartDrawer();
        return;
      }
    } catch (e) {
      console.warn("Cart API add item failed. Saving to offline cart.", e);
    }
  }
  
  // Guest local cart
  const existing = cartItems.find(item => item.product && (item.product._id === productId || item.product.id === productId));
  if (existing) {
    existing.quantity += 1;
  } else {
    cartItems.push({
      product: { _id: productId, name, price, image, category },
      quantity: 1
    });
  }
  localStorage.setItem("guest_cart", JSON.stringify(cartItems));
  updateCartBadge();
  openCartDrawer();
}

async function updateCartItemQuantity(productId, quantity) {
  if (quantity <= 0) {
    await removeCartItem(productId);
    return;
  }
  
  const token = getAuthToken();
  if (token) {
    try {
      const res = await fetch(`${API_URL}/cart/${productId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ quantity })
      });
      if (res.ok) {
        await fetchCart();
        renderCart();
        return;
      }
    } catch (e) {
      console.warn("Cart API update quantity failed. Updating offline cart.", e);
    }
  }
  
  // Guest cart update
  const item = cartItems.find(item => item.product && (item.product._id === productId || item.product.id === productId));
  if (item) {
    item.quantity = quantity;
  }
  localStorage.setItem("guest_cart", JSON.stringify(cartItems));
  updateCartBadge();
  renderCart();
}

async function removeCartItem(productId) {
  const token = getAuthToken();
  if (token) {
    try {
      const res = await fetch(`${API_URL}/cart/${productId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        await fetchCart();
        renderCart();
        return;
      }
    } catch (e) {
      console.warn("Cart API delete failed. Updating offline cart.", e);
    }
  }
  
  // Guest cart delete
  cartItems = cartItems.filter(item => item.product && (item.product._id !== productId && item.product.id !== productId));
  localStorage.setItem("guest_cart", JSON.stringify(cartItems));
  updateCartBadge();
  renderCart();
}

function updateCartBadge() {
  const count = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const badge = document.getElementById("cart-badge-count");
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? "flex" : "none";
  }
}

function renderCart() {
  const container = document.getElementById("cart-items-container");
  const emptyMsg = document.getElementById("cart-empty-message");
  const footer = document.getElementById("cart-drawer-footer");
  
  if (!container) return;
  
  if (cartItems.length === 0) {
    container.innerHTML = "";
    emptyMsg.style.display = "block";
    footer.style.display = "none";
    return;
  }
  
  emptyMsg.style.display = "none";
  footer.style.display = "block";
  container.innerHTML = "";
  
  let subtotal = 0;
  
  cartItems.forEach(item => {
    if (!item.product) return;
    const p = item.product;
    const pId = p._id || p.id;
    const itemTotal = p.price * item.quantity;
    subtotal += itemTotal;
    
    const itemEl = document.createElement("div");
    itemEl.className = "cart-item";
    
    const imgSrc = p.image || `images/products/${p.category}-category.jpg`;
    
    itemEl.innerHTML = `
      <img src="${imgSrc}" alt="${p.name}" onerror="this.src='images/products/${p.category}-category.jpg'">
      <div class="cart-item-info">
        <div>
          <div class="cart-item-name">${p.name}</div>
          <div class="cart-item-price">₹${p.price}</div>
        </div>
        <div class="cart-item-actions">
          <div class="quantity-controls">
            <button class="qty-btn minus-btn" data-id="${pId}">-</button>
            <span class="qty-val">${item.quantity}</span>
            <button class="qty-btn plus-btn" data-id="${pId}">+</button>
          </div>
          <button class="remove-item-btn" data-id="${pId}">Remove</button>
        </div>
      </div>
    `;
    container.appendChild(itemEl);
  });
  
  const delivery = 50;
  const grandTotal = subtotal + delivery;
  
  document.getElementById("cart-subtotal").textContent = `₹${subtotal.toFixed(2)}`;
  document.getElementById("cart-delivery").textContent = `₹${delivery.toFixed(2)}`;
  document.getElementById("cart-total").textContent = `₹${grandTotal.toFixed(2)}`;
  
  // Quantity handlers
  container.querySelectorAll(".minus-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      const item = cartItems.find(x => x.product && (x.product._id === id || x.product.id === id));
      if (item) updateCartItemQuantity(id, item.quantity - 1);
    });
  });
  
  container.querySelectorAll(".plus-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      const item = cartItems.find(x => x.product && (x.product._id === id || x.product.id === id));
      if (item) updateCartItemQuantity(id, item.quantity + 1);
    });
  });
  
  container.querySelectorAll(".remove-item-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-id");
      removeCartItem(id);
    });
  });
}

// =========================================================
// Dynamic Products Loader
// =========================================================
async function loadProductsFromApi() {
  const grids = {
    achaar: document.getElementById("achaar-grid"),
    juice: document.getElementById("juice-grid"),
    chawal: document.getElementById("chawal-grid"),
    daal: document.getElementById("daal-grid")
  };
  
  if (!grids.achaar) return; // not on products.html
  
  try {
    const res = await fetch(`${API_URL}/products`);
    if (!res.ok) throw new Error("Backend response not OK");
    const products = await res.json();
    
    if (products && products.length > 0) {
      // Clear fallback hardcoded listings
      Object.values(grids).forEach(grid => {
        if (grid) grid.innerHTML = "";
      });
      
      products.forEach(p => {
        const grid = grids[p.category];
        if (!grid) return;
        
        const card = document.createElement("div");
        card.className = "product-card reveal-on-scroll reveal-scale-in revealed";
        card.setAttribute("data-product-id", p._id);
        
        const imgSrc = p.image || `images/products/${p.category}-category.jpg`;
        
        card.innerHTML = `
          <img src="${imgSrc}" alt="${p.name}" onerror="this.src='images/products/${p.category}-category.jpg'">
          <h3 class="product-name">${p.name}</h3>
          <p class="product-price">₹${p.price}</p>
          <button class="btn btn-primary add-to-cart">Add to Cart</button>
        `;
        grid.appendChild(card);
      });
      
      setupAddToCartListeners();
    }
  } catch (err) {
    console.warn("Could not fetch products from backend API. Using HTML fallbacks.", err);
    // Keep local HTML products, just hook up click listeners
    setupAddToCartListeners();
  }
}

function setupAddToCartListeners() {
  document.querySelectorAll(".product-card").forEach(card => {
    const button = card.querySelector(".add-to-cart");
    if (!button) return;
    
    // Replace listener cleanly
    const newButton = button.cloneNode(true);
    button.parentNode.replaceChild(newButton, button);
    
    newButton.addEventListener("click", () => {
      const productId = card.getAttribute("data-product-id") || card.getAttribute("id");
      const name = card.querySelector(".product-name").textContent;
      const priceText = card.querySelector(".product-price").textContent;
      const price = parseFloat(priceText.replace("₹", ""));
      const image = card.querySelector("img").getAttribute("src");
      
      const categorySection = card.closest(".product-category");
      const category = categorySection ? categorySection.id : "achaar";
      
      addToCart(productId, name, price, image, category);
    });
  });
}

// =========================================================
// Checkout / Placing Orders
// =========================================================
const checkoutBtn = document.getElementById("cart-checkout-btn");
const checkoutFormContainer = document.getElementById("checkout-form-container");
const checkoutBackBtn = document.getElementById("checkout-back-btn");
const checkoutForm = document.getElementById("checkout-form");

if (checkoutBtn && checkoutFormContainer) {
  checkoutBtn.addEventListener("click", () => {
    if (!getAuthToken()) {
      alert("You must log in to checkout!");
      closeCartDrawer();
      window.location.href = "contact.html";
      return;
    }
    checkoutFormContainer.style.display = "block";
    checkoutBtn.style.display = "none";
  });
  
  checkoutBackBtn.addEventListener("click", () => {
    checkoutFormContainer.style.display = "none";
    checkoutBtn.style.display = "block";
  });
  
  checkoutForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const token = getAuthToken();
    if (!token) return;
    
    const shippingAddress = {
      line1: document.getElementById("shipping-address").value.trim(),
      city: document.getElementById("shipping-city").value.trim(),
      state: document.getElementById("shipping-state").value.trim(),
      pincode: document.getElementById("shipping-pincode").value.trim(),
      phone: document.getElementById("shipping-phone").value.trim()
    };
    
    try {
      const res = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ shippingAddress })
      });
      
      if (res.ok) {
        const order = await res.json();
        alert(`Order placed successfully! Order ID: #${order._id.substring(order._id.length - 8).toUpperCase()}`);
        
        checkoutForm.reset();
        checkoutFormContainer.style.display = "none";
        checkoutBtn.style.display = "block";
        
        // Empty local cart
        cartItems = [];
        localStorage.removeItem("guest_cart");
        updateCartBadge();
        closeCartDrawer();
        
        // Refresh orders if on profile dashboard
        if (window.location.pathname.includes("contact.html")) {
          loadProfileAndOrders();
        }
      } else {
        const errObj = await res.json();
        alert(`Order failed: ${errObj.message}`);
      }
    } catch (err) {
      console.error("Order submit failed", err);
      alert("Checkout connection failed. Please check backend is running.");
    }
  });
}

// =========================================================
// Signup & Login Form API Integration
// =========================================================
const authForm = document.getElementById("auth-form");
if (authForm) {
  const tabSignup = document.getElementById("tab-signup");
  const tabLogin = document.getElementById("tab-login");
  const formTitle = document.getElementById("form-title");
  
  const groupName = document.getElementById("group-name");
  const groupConfirmPassword = document.getElementById("group-confirm-password");
  const groupMessage = document.getElementById("group-message");
  
  const inputName = document.getElementById("signup-name");
  const inputEmail = document.getElementById("signup-email");
  const inputPassword = document.getElementById("signup-password");
  const inputConfirmPassword = document.getElementById("signup-confirm-password");
  const submitBtn = document.getElementById("submit-btn");
  
  const togglePass1 = document.getElementById("toggle-pass-1");
  const togglePass2 = document.getElementById("toggle-pass-2");
  
  const strengthMeterContainer = document.getElementById("strength-meter-container");
  const strengthBar = document.getElementById("strength-bar");
  const strengthText = document.getElementById("password-strength-text");
  
  const emailError = document.getElementById("email-error");
  const passwordError = document.getElementById("password-error");
  const confirmPasswordError = document.getElementById("confirm-password-error");
  const formSuccessMessage = document.getElementById("form-success-message");
  
  let isLoginMode = false;

  function setMode(loginMode) {
    isLoginMode = loginMode;
    emailError.textContent = "";
    passwordError.textContent = "";
    if (confirmPasswordError) confirmPasswordError.textContent = "";
    formSuccessMessage.textContent = "";
    
    if (isLoginMode) {
      tabLogin.classList.add("active");
      tabSignup.classList.remove("active");
      formTitle.textContent = "Log In to Your Account";
      
      groupName.style.display = "none";
      groupConfirmPassword.style.display = "none";
      groupMessage.style.display = "none";
      
      inputName.removeAttribute("required");
      inputConfirmPassword.removeAttribute("required");
      
      strengthMeterContainer.style.display = "none";
      submitBtn.textContent = "Log In";
    } else {
      tabSignup.classList.add("active");
      tabLogin.classList.remove("active");
      formTitle.textContent = "Create an Account";
      
      groupName.style.display = "block";
      groupConfirmPassword.style.display = "block";
      groupMessage.style.display = "block";
      
      inputName.setAttribute("required", "");
      inputConfirmPassword.setAttribute("required", "");
      
      strengthMeterContainer.style.display = "block";
      submitBtn.textContent = "Create Account";
    }
  }

  tabSignup.addEventListener("click", () => setMode(false));
  tabLogin.addEventListener("click", () => setMode(true));

  togglePass1.addEventListener("click", () => {
    const type = inputPassword.getAttribute("type") === "password" ? "text" : "password";
    inputPassword.setAttribute("type", type);
    togglePass1.classList.toggle("visible");
  });

  if (togglePass2) {
    togglePass2.addEventListener("click", () => {
      const type = inputConfirmPassword.getAttribute("type") === "password" ? "text" : "password";
      inputConfirmPassword.setAttribute("type", type);
      togglePass2.classList.toggle("visible");
    });
  }

  // Password Strength Logic
  inputPassword.addEventListener("input", () => {
    if (isLoginMode) return;
    
    const val = inputPassword.value;
    let score = 0;
    
    if (val.length === 0) {
      strengthBar.className = "strength-bar";
      strengthBar.style.width = "0%";
      strengthText.textContent = "Password strength";
      return;
    }
    
    if (val.length >= 8) score += 1;
    if (val.length >= 12) score += 1;
    if (/[a-z]/.test(val)) score += 1;
    if (/[A-Z]/.test(val)) score += 1;
    if (/[0-9]/.test(val)) score += 1;
    if (/[^a-zA-Z0-9]/.test(val)) score += 1;
    
    strengthBar.className = "strength-bar";
    if (score <= 2) {
      strengthBar.classList.add("weak");
      strengthBar.style.width = "33%";
      strengthText.textContent = "Weak Password";
      strengthText.style.color = "#d32f2f";
    } else if (score <= 4) {
      strengthBar.classList.add("medium");
      strengthBar.style.width = "66%";
      strengthText.textContent = "Medium Password";
      strengthText.style.color = "#d35400";
    } else {
      strengthBar.classList.add("strong");
      strengthBar.style.width = "100%";
      strengthText.textContent = "Strong Password (Perfect!)";
      strengthText.style.color = "#2d5a27";
    }
  });

  // Submission handler
  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    
    emailError.textContent = "";
    passwordError.textContent = "";
    if (confirmPasswordError) confirmPasswordError.textContent = "";
    formSuccessMessage.textContent = "";
    
    const email = inputEmail.value.trim();
    const password = inputPassword.value;
    
    let isValid = true;
    
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      emailError.textContent = "Please enter a valid email address.";
      isValid = false;
    }
    
    if (!isLoginMode) {
      const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
      if (!passwordPattern.test(password)) {
        passwordError.textContent = "Password must be 8+ chars and include uppercase, lowercase, and a number.";
        isValid = false;
      }
      
      const confirmPassword = inputConfirmPassword.value;
      if (password !== confirmPassword) {
        confirmPasswordError.textContent = "Passwords do not match.";
        isValid = false;
      }
    }
    
    if (!isValid) return;
    
    submitBtn.disabled = true;
    submitBtn.textContent = isLoginMode ? "Logging in..." : "Signing up...";
    
    try {
      const endpoint = isLoginMode ? "/auth/login" : "/auth/signup";
      const body = isLoginMode 
        ? { email, password } 
        : { name: inputName.value.trim(), email, password };
        
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      
      const data = await res.json();
      
      if (res.ok) {
        formSuccessMessage.textContent = isLoginMode ? "Logged in successfully!" : "Account created successfully!";
        formSuccessMessage.style.color = "#2d5a27";
        
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        
        authForm.reset();
        if (strengthBar) strengthBar.style.width = "0%";
        if (strengthText) strengthText.textContent = "Password strength";
        
        // Sync guest cart to user cart
        const guestCart = localStorage.getItem("guest_cart");
        if (guestCart) {
          const items = JSON.parse(guestCart);
          for (const item of items) {
            if (item.product) {
              await fetch(`${API_URL}/cart`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "Authorization": `Bearer ${data.token}`
                },
                body: JSON.stringify({ productId: item.product._id || item.product.id, quantity: item.quantity })
              });
            }
          }
          localStorage.removeItem("guest_cart");
        }
        
        updateNavbarAuth();
        
        // Render view updates
        if (window.location.pathname.includes("contact.html")) {
          loadProfileAndOrders();
        } else {
          setTimeout(() => {
            window.location.href = "products.html";
          }, 1000);
        }
      } else {
        formSuccessMessage.textContent = data.message || "Authentication failed. Try again.";
        formSuccessMessage.style.color = "red";
      }
    } catch (err) {
      console.error("Auth error", err);
      formSuccessMessage.textContent = "Connection failed. Make sure the backend server is running.";
      formSuccessMessage.style.color = "red";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = isLoginMode ? "Log In" : "Create Account";
    }
  });
}

// =========================================================
// Profile Dashboard & Placed Orders (contact.html)
// =========================================================
async function loadProfileAndOrders() {
  const profileContainer = document.getElementById("profile-container");
  const authFormsWrapper = document.getElementById("auth-forms-wrapper");
  
  if (!profileContainer) return; // not on contact.html
  
  const user = getCurrentUser();
  const token = getAuthToken();
  
  if (!user || !token) {
    profileContainer.style.display = "none";
    authFormsWrapper.style.display = "block";
    return;
  }
  
  authFormsWrapper.style.display = "none";
  profileContainer.style.display = "block";
  
  document.getElementById("profile-name").textContent = user.name;
  document.getElementById("profile-email").textContent = user.email;
  
  // Logout handling
  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    const newLogoutBtn = logoutBtn.cloneNode(true);
    logoutBtn.parentNode.replaceChild(newLogoutBtn, logoutBtn);
    
    newLogoutBtn.addEventListener("click", () => {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      updateNavbarAuth();
      loadProfileAndOrders();
      alert("Logged out successfully!");
    });
  }
  
  // Fetch order history
  const ordersLoading = document.getElementById("orders-loading");
  const ordersEmpty = document.getElementById("orders-empty");
  const ordersList = document.getElementById("orders-list");
  
  ordersLoading.style.display = "block";
  ordersEmpty.style.display = "none";
  ordersList.style.display = "none";
  ordersList.innerHTML = "";
  
  try {
    const res = await fetch(`${API_URL}/orders`, {
      headers: { "Authorization": `Bearer ${token}` }
    });
    
    if (res.ok) {
      const orders = await res.json();
      ordersLoading.style.display = "none";
      
      if (!orders || orders.length === 0) {
        ordersEmpty.style.display = "block";
      } else {
        ordersList.style.display = "flex";
        orders.forEach(order => {
          const card = document.createElement("div");
          card.className = "order-card";
          
          const orderDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
            year: "numeric", month: "short", day: "numeric"
          });
          
          let itemsHtml = "";
          order.items.forEach(item => {
            itemsHtml += `
              <div class="order-item-row">
                <span>${item.name} (x${item.quantity})</span>
                <span>₹${(item.price * item.quantity).toFixed(2)}</span>
              </div>
            `;
          });
          
          card.innerHTML = `
            <div class="order-header">
              <p><strong>Order ID:</strong> #${order._id.substring(order._id.length - 8).toUpperCase()}</p>
              <p><strong>Date:</strong> ${orderDate}</p>
              <p><span class="order-status ${order.status}">${order.status}</span></p>
            </div>
            <div class="order-body">
              <div class="order-items-summary">
                ${itemsHtml}
                <div class="order-total-row">
                  <span>Total Paid:</span>
                  <span>₹${order.totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          `;
          ordersList.appendChild(card);
        });
      }
    } else {
      ordersLoading.textContent = "Failed to fetch orders from server.";
    }
  } catch (err) {
    console.error("Order loading error", err);
    ordersLoading.textContent = "Failed to load order history (server connection failed).";
  }
}

// ----- Newsletter Subscription (index.html) -----
const newsletterForm = document.getElementById("newsletter-form");
if (newsletterForm) {
  newsletterForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const email = document.getElementById("newsletter-email").value.trim();
    const message = document.getElementById("newsletter-message");

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      message.textContent = "Please enter a valid email address.";
      message.style.color = "red";
      return;
    }

    message.textContent = "Thanks for subscribing!";
    message.style.color = "green";
    newsletterForm.reset();
  });
}

// =========================================================
// Startup Page Initialization
// =========================================================
window.addEventListener("DOMContentLoaded", async () => {
  // 1. Initial auth UI check
  updateNavbarAuth();
  
  // 2. Fetch cart contents
  await fetchCart();
  
  // 3. Load dynamic catalog if on products page
  await loadProductsFromApi();
  
  // 4. Load account page dashboard if on contact/profile page
  await loadProfileAndOrders();
  
  // 5. Initialize scroll animation reveals
  initScrollReveal();
});

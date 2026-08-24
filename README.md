# Hivaali Organics — Backend

A complete backend: signup/login/logout, products, cart, and orders
(checkout + order confirmation + order history).

## Tech used
- Node.js + Express (server)
- MongoDB + Mongoose (database)
- JWT (login sessions)
- bcryptjs (password hashing)

## 1. Install

```
cd hivaali-backend
npm install
```

## 2. Set up your database

1. Go to https://www.mongodb.com/cloud/atlas and create a free account
2. Create a free cluster, then click "Connect" → "Drivers" to get your connection string
3. Copy `.env.example` to a new file named `.env`
4. Paste your connection string into `MONGO_URI`, and put any long random text into `JWT_SECRET`

## 3. Run the server

```
npm run dev
```

You should see:
```
✅ MongoDB connected
🌿 Server running on http://localhost:5000
```

## Folder structure

```
hivaali-backend/
├── server.js           <- app entry point, wires everything together
├── config/db.js        <- connects to MongoDB
├── models/              <- what data looks like (User, Product, Order)
├── controllers/          <- the actual logic for each action
├── routes/                <- which URL triggers which controller function
└── middleware/auth.js    <- checks if someone is logged in / is an admin
```

## API reference

### Auth
| Method | Endpoint | Body | Notes |
|---|---|---|---|
| POST | `/api/auth/signup` | `{ name, email, password }` | Password needs 8+ chars, one uppercase, one lowercase, one number |
| POST | `/api/auth/login` | `{ email, password }` | Returns a `token` — save this on the frontend |
| POST | `/api/auth/logout` | — | Frontend just deletes the saved token |
| GET | `/api/auth/me` | — | Requires login, returns current user |

### Products
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/api/products` | Public | Supports `?category=achaar` |
| GET | `/api/products/:id` | Public | One product |
| POST | `/api/products` | Admin | Add a product |
| PUT | `/api/products/:id` | Admin | Edit a product |
| DELETE | `/api/products/:id` | Admin | Remove a product |

### Cart (all require login)
| Method | Endpoint | Body |
|---|---|---|
| GET | `/api/cart` | — |
| POST | `/api/cart` | `{ productId, quantity }` |
| PUT | `/api/cart/:productId` | `{ quantity }` |
| DELETE | `/api/cart/:productId` | — |

### Orders (all require login)
| Method | Endpoint | Notes |
|---|---|---|
| POST | `/api/orders` | Checkout — body: `{ shippingAddress: {...} }`. Turns your cart into an order (this is your order confirmation step). |
| GET | `/api/orders` | Your order history |
| GET | `/api/orders/:id` | One order — use this for an "order confirmation" page |
| GET | `/api/orders/admin/all` | Admin: every order |
| PUT | `/api/orders/:id/status` | Admin: update status (pending/confirmed/shipped/delivered/cancelled) |

## How a logged-in request works

After login, you get back a `token`. Save it (e.g. in `localStorage`), then
send it on every request that needs login, like this:

```js
fetch("http://localhost:5000/api/cart", {
  headers: {
    Authorization: "Bearer " + savedToken
  }
});
```

## Making your first admin user

New signups are always `role: "customer"` by default (this is intentional —
you don't want random visitors becoming admins from the signup form). To make
yourself an admin, sign up normally, then open MongoDB Atlas → your
collection → find your user document → manually change `"role": "customer"`
to `"role": "admin"`.

## Next step: connecting your frontend

Right now your `index.html` renders products from a hardcoded `PRODUCTS`
array in `script.js`. To use this backend instead, that array gets replaced
with a `fetch("http://localhost:5000/api/products")` call. Ask me when you're
ready and I'll wire that up.

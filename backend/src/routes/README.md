# API route map

Public: /api/health, /api/auth/login, /api/auth/register, /api/products, /api/products/:id, /api/settings.
Authenticated: /api/account/me, /api/account/cart, /api/account/wishlist, /api/account/orders and order payment outcomes.
Admin only: /api/admin/dashboard, products, orders, customers and settings.
Handlers are registered in src/app.js so Supertest runs the identical application without binding a port.

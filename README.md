# Medusa Store

Headless e-commerce store built with Medusa-style architecture and Express.

## Usage

1. Install dependencies (if not done):
   ```bash
   npm install
   ```

2. Run server:
   ```bash
   npm start
   ```

## API Endpoints

### Health Check
- `GET /health` - Server status

### Storefront
- `GET /api/products` - List products
- `GET /api/products/:id` - Get product details
- `POST /api/cart` - Create/add to cart
- `GET /api/cart/:id` - Get cart
- `POST /api/checkout` - Checkout

### Admin
- `POST /api/admin/products` - Create product (protected)
- `GET /api/admin/orders` - List orders (protected)

## Setup

See `.env.example` for required environment variables.

# Medusa Store

## Setup & Run

```bash
cd /home/node/clawd/medusa-store
npm start
```

Then open: http://localhost:9000

## Features

- Product listing
- Shopping cart
- Checkout
- SQLite-backed persistence

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /health | Health check |
| GET | /api/products | List products |
| GET | /api/products/:id | Get product |
| POST | /api/cart | Add to cart |
| GET | /api/cart/:id | Get cart |
| PUT | /api/cart/:id | Update quantity |
| DELETE | /api/cart/:id | Remove item |
| POST | /api/checkout | Place order |

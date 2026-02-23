const express = require('express');
const db = require('../../database');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// GET /api/products - List all products
router.get('/', (req, res) => {
  db.all('SELECT * FROM products ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      console.error('Error fetching products', err);
      return res.status(500).json({ error: 'Failed to fetch products' });
    }
    res.json({ products: rows });
  });
});

// GET /api/products/:id - Get product by ID
router.get('/:id', (req, res) => {
  const { id } = req.params;
  db.get('SELECT * FROM products WHERE id = ?', [id], (err, row) => {
    if (err) {
      console.error('Error fetching product', err);
      return res.status(500).json({ error: 'Failed to fetch product' });
    }
    if (!row) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ product: row });
  });
});

module.exports = router;

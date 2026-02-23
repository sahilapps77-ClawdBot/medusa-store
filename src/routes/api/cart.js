const express = require('express');
const db = require('../../database');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// GET /api/cart/:id - Get cart by ID
router.get('/:id', (req, res) => {
  const { id } = req.params;
  
  // Check if cart exists, create if not
  db.get('SELECT * FROM carts WHERE id = ?', [id], (err, cart) => {
    if (err) {
      console.error('Error fetching cart', err);
      return res.status(500).json({ error: 'Failed to fetch cart' });
    }
    
    if (!cart) {
      const newCartId = uuidv4();
      db.run('INSERT INTO carts (id) VALUES (?)', [newCartId], (err) => {
        if (err) {
          console.error('Error creating cart', err);
          return res.status(500).json({ error: 'Failed to create cart' });
        }
        res.json({ cart: { id: newCartId, items: [] } });
      });
      return;
    }
    
    // Get cart items with product details
    db.all(
      `SELECT ci.id as cart_item_id, ci.product_id, ci.quantity, p.title, p.price, p.inventory
       FROM cart_items ci
       JOIN products p ON ci.product_id = p.id
       WHERE ci.cart_id = ?`,
      [id],
      (err, rows) => {
        if (err) {
          console.error('Error fetching cart items', err);
          return res.status(500).json({ error: 'Failed to fetch cart items' });
        }
        
        const items = rows.map(item => ({
          cartItemId: item.cart_item_id,
          productId: item.product_id,
          title: item.title,
          price: item.price,
          quantity: item.quantity,
          inventory: item.inventory
        }));
        
        const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        
        res.json({ cart: { id, items, total } });
      }
    );
  });
});

// POST /api/cart - Create or add to cart
router.post('/', (req, res) => {
  const { productId, quantity = 1 } = req.body;
  
  if (!productId) {
    return res.status(400).json({ error: 'productId is required' });
  }
  
  // Get or create cart
  db.get('SELECT * FROM carts LIMIT 1', [], (err, cart) => {
    if (err) {
      console.error('Error fetching cart', err);
      return res.status(500).json({ error: 'Failed to fetch cart' });
    }
    
    const cartId = cart ? cart.id : uuidv4();
    
    // Verify product exists and check inventory
    db.get('SELECT price, inventory FROM products WHERE id = ?', [productId], (err, product) => {
      if (err) {
        console.error('Error checking product', err);
        return res.status(500).json({ error: 'Failed to check product' });
      }
      
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
      
      if (product.inventory < quantity) {
        return res.status(400).json({ error: 'Insufficient inventory' });
      }
      
      // Insert or update cart item
      db.get('SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ?', 
        [cartId, productId], (err, existingItem) => {
          if (err) {
            console.error('Error checking cart item', err);
            return res.status(500).json({ error: 'Failed to check cart item' });
          }
          
          const newQuantity = existingItem 
            ? existingItem.quantity + quantity 
            : quantity;
          
          if (product.inventory < newQuantity) {
            return res.status(400).json({ error: 'Insufficient inventory' });
          }
          
          if (existingItem) {
            db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', 
              [newQuantity, existingItem.id], (err) => {
                if (err) {
                  console.error('Error updating cart item', err);
                  return res.status(500).json({ error: 'Failed to update cart item' });
                }
                // Refresh cart with new quantity
                db.get(
                  'SELECT * FROM cart_items WHERE id = ?',
                  [existingItem.id],
                  (err, updatedItem) => {
                    res.json({ cartId, success: true, message: 'Item quantity updated' });
                  }
                );
              });
          } else {
            const itemId = uuidv4();
            db.run('INSERT INTO cart_items (id, cart_id, product_id, quantity) VALUES (?, ?, ?, ?)',
              [itemId, cartId, productId, quantity], (err) => {
                if (err) {
                  console.error('Error inserting cart item', err);
                  return res.status(500).json({ error: 'Failed to add item to cart' });
                }
                res.json({ cartId, cartItemId: itemId, success: true, message: 'Item added to cart' });
              });
          }
        });
    });
  });
});

// PUT /api/cart/:id - Update cart item quantity
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { quantity } = req.body;
  
  if (!quantity || quantity < 0) {
    return res.status(400).json({ error: 'Valid quantity is required' });
  }
  
  db.get('SELECT * FROM cart_items WHERE id = ?', [id], (err, item) => {
    if (err) {
      console.error('Error fetching cart item', err);
      return res.status(500).json({ error: 'Failed to fetch cart item' });
    }
    
    if (!item) {
      return res.status(404).json({ error: 'Cart item not found' });
    }
    
    db.get('SELECT inventory FROM products WHERE id = ?', [item.product_id], (err, product) => {
      if (err || !product) {
        return res.status(400).json({ error: 'Invalid product' });
      }
      
      if (product.inventory < quantity) {
        return res.status(400).json({ error: 'Insufficient inventory' });
      }
      
      db.run('UPDATE cart_items SET quantity = ? WHERE id = ?', 
        [quantity, id], (err) => {
          if (err) {
            console.error('Error updating cart item', err);
            return res.status(500).json({ error: 'Failed to update cart item' });
          }
          
          db.get(
            'SELECT * FROM cart_items WHERE id = ?',
            [id],
            (err, updatedItem) => {
              res.json({ success: true, cartItemId: id, quantity });
            }
          );
        });
    });
  });
});

// DELETE /api/cart/:id - Remove cart item
router.delete('/:id', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT * FROM cart_items WHERE id = ?', [id], (err, item) => {
    if (err) {
      console.error('Error fetching cart item', err);
      return res.status(500).json({ error: 'Failed to fetch cart item' });
    }
    
    if (!item) {
      return res.status(404).json({ error: 'Cart item not found' });
    }
    
    db.run('DELETE FROM cart_items WHERE id = ?', [id], (err) => {
      if (err) {
        console.error('Error deleting cart item', err);
        return res.status(500).json({ error: 'Failed to delete cart item' });
      }
      res.json({ success: true, message: 'Item removed from cart' });
    });
  });
});

module.exports = router;

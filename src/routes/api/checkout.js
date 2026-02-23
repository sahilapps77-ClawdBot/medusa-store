const express = require('express');
const db = require('../../database');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// POST /api/checkout - Process order
router.post('/', (req, res) => {
  const { cartId, customerEmail, customerName } = req.body;
  
  if (!cartId) {
    return res.status(400).json({ error: 'cartId is required' });
  }
  
  if (!customerEmail || !customerName) {
    return res.status(400).json({ error: 'Customer email and name are required' });
  }
  
  // Get cart with items
  db.get('SELECT * FROM carts WHERE id = ?', [cartId], (err, cart) => {
    if (err || !cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }
    
    db.all(
      `SELECT ci.product_id, ci.quantity, p.price, p.title, p.inventory
       FROM cart_items ci
       JOIN products p ON ci.product_id = p.id
       WHERE ci.cart_id = ?`,
      [cartId],
      (err, items) => {
        if (err) {
          console.error('Error fetching cart items', err);
          return res.status(500).json({ error: 'Failed to fetch cart items' });
        }
        
        if (items.length === 0) {
          return res.status(400).json({ error: 'Cart is empty' });
        }
        
        // Calculate total and check inventory
        let total = 0;
        for (const item of items) {
          if (item.inventory < item.quantity) {
            return res.status(400).json({ 
              error: `Insufficient inventory for ${item.title}`, 
              productTitle: item.title 
            });
          }
          total += item.price * item.quantity;
        }
        
        // Insert order
        const orderId = uuidv4();
        db.run(
          'INSERT INTO orders (id, cart_id, customer_email, customer_name, total) VALUES (?, ?, ?, ?, ?)',
          [orderId, cartId, customerEmail, customerName, total],
          (err) => {
            if (err) {
              console.error('Error creating order', err);
              return res.status(500).json({ error: 'Failed to create order' });
            }
            
            // Reduce inventory
            const stmts = items.map(item => 
              `UPDATE products SET inventory = inventory - ${item.quantity} WHERE id = '${item.product_id}' AND inventory >= ${item.quantity}`
            );
            
            // Clear cart
            db.run('DELETE FROM cart_items WHERE cart_id = ?', [cartId], (err) => {
              if (err) {
                console.error('Error clearing cart', err);
                return res.status(500).json({ error: 'Failed to clear cart' });
              }
              
              res.json({ 
                success: true, 
                orderId, 
                total,
                customerEmail,
                customerName
              });
            });
          }
        );
      }
    );
  });
});

module.exports = router;

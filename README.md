# WAR KISS - Fashion Shop
A prototype online shop for bags, glasses and clothes.
Built with Node, Express, Handlebars and Bootstrap 5.

## How to run
1. Install Node.js (version 22 or higher).
2. In the project folder run: npm install
3. Start the server: node app.js
4. Open http://localhost:3000


- Login, Register, Checkout and the newsletter form are prototypes: nothing is saved and no payment card details are asked for.

- Products are in `data/products.json`. 
- The cart is saved in the browser's localStorage by `public/js/cart.js`. Any button with `data-add-to-cart="ID"` adds that product.


import "./config/env.js";
import app from './app.js';
import "./config/db.js";

import connectDB from "./config/db.js";
import productApi from "./modules/product/product.routes.js";
import signupRoutes from "./modules/signup/signup.routes.js";
import cartRoutes from "./modules/cart/cart.routes.js";
import orderRoutes from "./modules/order/order.routes.js";


let PORT = process.env.PORT;
connectDB();


app.use("/api/products", productApi);
app.use("/api/auth", signupRoutes);
app.use("/api", productApi);
app.use("/api", cartRoutes);
app.use("/api", orderRoutes);
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
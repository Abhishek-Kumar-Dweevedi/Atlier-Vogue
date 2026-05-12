import express from "express";
import {addToCart, getcart, removeCart} from "./cart.controller.js";

const routes = express.Router();

routes.post("/addToCart", addToCart);
routes.post("/getcart", getcart);
routes.post("/removeCart", removeCart);


export default routes;
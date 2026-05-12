import express from "express";
import { createProduct, getProducts, deleteProduct, quntityUpdate } from "./product.controller.js";
import  upload from "../../middelware/upload.js";
const routes = express.Router();

routes.post("/createProduct", upload.single("image"), createProduct);
routes.get("/", getProducts);
routes.delete("/:id", deleteProduct);
routes.put("/quntityUpdate", quntityUpdate);

export default routes;
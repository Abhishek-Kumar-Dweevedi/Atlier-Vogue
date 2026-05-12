import express from "express";
import { createSignup, getSignup, loginsignup } from "./signup.controller.js";

const routes = express.Router();

routes.post("/signup", createSignup);
routes.get("/signup", getSignup);
routes.post("/login", loginsignup);

export default routes;
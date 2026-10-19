import express from "express";
import { registerBootstrap } from "./bootstrap/index.js";

export function createApp() {
  const app = express();
  registerBootstrap(app);
  return app;
}

export default createApp;

import express from "express";
import cookieParser from "cookie-parser";
import compression from "compression";

export function registerParsers(app) {
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(compression());
}

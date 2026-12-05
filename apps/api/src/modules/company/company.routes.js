import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.middleware.js";
import { requirePermission } from "../../middleware/requirePermission.middleware.js";
import * as CompanyService from "./company.service.js";

const companyRouter = Router();

// Public company browsing

companyRouter.get(
  "/",
  authenticate,
  requirePermission("contests:read"),
  async (req, res, next) => {
    try {
      const companies = await CompanyService.getCompanies();
      return res.status(200).json({
        success: true,
        message: "Companies fetched successfully",
        data: { companies },
      });
    } catch (error) {
      next(error);
    }
  },
);

companyRouter.get(
  "/:companyId",
  authenticate,
  requirePermission("contests:read"),
  async (req, res, next) => {
    try {
      const company = await CompanyService.getCompanyById(req.params.companyId);
      return res.status(200).json({
        success: true,
        message: "Company fetched successfully",
        data: { company },
      });
    } catch (error) {
      next(error);
    }
  },
);

companyRouter.get(
  "/:companyId/collections",
  authenticate,
  requirePermission("contests:read"),
  async (req, res, next) => {
    try {
      const collections = await CompanyService.getCollectionsByCompany(req.params.companyId);
      return res.status(200).json({
        success: true,
        message: "Company question collections fetched successfully",
        data: { collections },
      });
    } catch (error) {
      next(error);
    }
  },
);

companyRouter.get(
  "/:companyId/collections/:collectionId",
  authenticate,
  requirePermission("contests:read"),
  async (req, res, next) => {
    try {
      const collection = await CompanyService.getCollectionById(req.params.collectionId);
      if (!collection) {
        return res.status(404).json({
          success: false,
          message: "Company question collection not found",
        });
      }
      return res.status(200).json({
        success: true,
        message: "Company question collection fetched successfully",
        data: { collection },
      });
    } catch (error) {
      next(error);
    }
  },
);

// Admin endpoints for company management

companyRouter.post(
  "/admin/collections",
  authenticate,
  requirePermission("contests:admin"),
  async (req, res, next) => {
    try {
      const collection = await CompanyService.createCollection(req.body);
      return res.status(201).json({
        success: true,
        message: "Company question collection created successfully",
        data: { collection },
      });
    } catch (error) {
      next(error);
    }
  },
);

companyRouter.post(
  "/admin/collections/:collectionId",
  authenticate,
  requirePermission("contests:admin"),
  async (req, res, next) => {
    try {
      const collection = await CompanyService.updateCollection(
        req.params.collectionId,
        req.body
      );
      return res.status(200).json({
        success: true,
        message: "Company question collection updated successfully",
        data: { collection },
      });
    } catch (error) {
      next(error);
    }
  },
);

companyRouter.delete(
  "/admin/collections/:collectionId",
  authenticate,
  requirePermission("contests:admin"),
  async (req, res, next) => {
    try {
      await CompanyService.deleteCollection(req.params.collectionId);
      return res.status(200).json({
        success: true,
        message: "Company question collection deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  },
);

// User attempt endpoints

companyRouter.post(
  "/:companyId/collections/:collectionId/attempts",
  authenticate,
  requirePermission("contests:register"),
  async (req, res, next) => {
    try {
      const { questionId, selectedOptionId, isCorrect, timeTaken } = req.body;
      const result = await CompanyService.submitAttempt({
        userId: req.user.id,
        collectionId: req.params.collectionId,
        questionId,
        selectedOptionId,
        isCorrect,
        timeTaken,
      });
      return res.status(201).json({
        success: true,
        message: "Company attempt submitted successfully",
        data: { attemptId: result.attemptId, isCorrect: result.isCorrect, progress: result.progress },
      });
    } catch (error) {
      next(error);
    }
  },
);

companyRouter.get(
  "/:companyId/collections/:collectionId/attempts/user",
  authenticate,
  requirePermission("contests:read"),
  async (req, res, next) => {
    try {
      const attempts = await CompanyService.getAttemptsByCollection(
        req.params.collectionId,
        req.user.id
      );
      return res.status(200).json({
        success: true,
        message: "User's company attempts fetched successfully",
        data: { attempts },
      });
    } catch (error) {
      next(error);
    }
  },
);

companyRouter.get(
  "/:companyId/collections/:collectionId/progress",
  authenticate,
  requirePermission("contests:read"),
  async (req, res, next) => {
    try {
      const progress = await CompanyService.getUserProgress(
        req.user.id,
        req.params.collectionId
      );
      return res.status(200).json({
        success: true,
        message: "User's company progress fetched successfully",
        data: { progress },
      });
    } catch (error) {
      next(error);
    }
  },

companyRouter.get(
  "/users/:userId/strong-weak-topics",
  authenticate,
  requirePermission("contests:read"),
  async (req, res, next) => {
    try {
      const strongWeak = await CompanyService.getStrongWeakTopics(req.params.userId);
      return res.status(200).json({
        success: true,
        message: "Strong and weak topics identified successfully",
        data: { strongWeak },
      });
    } catch (error) {
      next(error);
    }
  },
);

// Background aggregation

companyRouter.post(
  "/admin/refresh-analytics",
  authenticate,
  requirePermission("contests:admin"),
  async (req, res, next) => {
    try {
      await CompanyService.refreshAllCompanies();
      return res.status(200).json({
        success: true,
        message: "Company analytics refreshed successfully",
      });
    } catch (error) {
      next(error);
    }
  },
);

export default companyRouter;
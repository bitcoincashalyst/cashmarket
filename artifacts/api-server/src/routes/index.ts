import { Router } from "express";
import healthRouter from "./health.js";
import marketsRouter from "./markets.js";
import positionsRouter from "./positions.js";
import statsRouter from "./stats.js";
import notificationsRouter from "./notifications.js";
import uploadsRouter from "./uploads.js";

const router = Router();

router.use(healthRouter);
router.use(marketsRouter);
router.use(positionsRouter);
router.use(statsRouter);
router.use(notificationsRouter);
router.use(uploadsRouter);

export default router;

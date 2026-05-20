import { Router, type IRouter } from "express";
import healthRouter from "./health";
import dashboardRouter from "./dashboard";
import regulationsRouter from "./regulations";
import tasksRouter from "./tasks";
import branchesRouter from "./branches";
import proofsRouter from "./proofs";
import reportsRouter from "./reports";
import aiRouter from "./ai";
import geminiRouter from "./gemini";
import storageRouter from "./storage";
import notificationsRouter from "./notifications";

const router: IRouter = Router();

router.use(healthRouter);
router.use(storageRouter);
router.use(notificationsRouter);
router.use(dashboardRouter);
router.use(regulationsRouter);
router.use(tasksRouter);
router.use(branchesRouter);
router.use(proofsRouter);
router.use(reportsRouter);
router.use(aiRouter);
router.use(geminiRouter);

export default router;

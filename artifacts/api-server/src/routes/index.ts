import { Router, type IRouter } from "express";
import healthRouter from "./health";
import storesRouter from "./stores";
import membersRouter from "./members";
import productsRouter from "./products";
import customersRouter from "./customers";
import suppliersRouter from "./suppliers";
import salesRouter from "./sales";
import expensesRouter from "./expenses";
import dashboardRouter from "./dashboard";
import logsRouter from "./logs";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(storesRouter);
router.use(membersRouter);
router.use(productsRouter);
router.use(customersRouter);
router.use(suppliersRouter);
router.use(salesRouter);
router.use(expensesRouter);
router.use(dashboardRouter);
router.use(logsRouter);
router.use(storageRouter);

export default router;

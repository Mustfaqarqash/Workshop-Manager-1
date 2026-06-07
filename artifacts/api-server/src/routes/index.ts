import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import customersRouter from "./customers";
import vehiclesRouter from "./vehicles";
import workOrdersRouter from "./work-orders";
import staffRouter from "./staff";
import inventoryRouter from "./inventory";
import inspectionsRouter from "./inspections";
import oilChangesRouter from "./oil-changes";
import paymentsRouter from "./payments";
import notificationsRouter from "./notifications";
import salariesRouter from "./salaries";
import dashboardRouter from "./dashboard";
import customerPortalRouter from "./customer";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(customerPortalRouter);
router.use(customersRouter);
router.use(vehiclesRouter);
router.use(workOrdersRouter);
router.use(staffRouter);
router.use(inventoryRouter);
router.use(inspectionsRouter);
router.use(oilChangesRouter);
router.use(paymentsRouter);
router.use(notificationsRouter);
router.use(salariesRouter);
router.use(dashboardRouter);

export default router;

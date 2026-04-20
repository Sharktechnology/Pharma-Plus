import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import branchesRouter from "./branches";
import suppliersRouter from "./suppliers";
import productsRouter from "./products";
import inventoryRouter from "./inventory";
import salesRouter from "./sales";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(branchesRouter);
router.use(suppliersRouter);
router.use(productsRouter);
router.use(inventoryRouter);
router.use(salesRouter);
router.use(dashboardRouter);

export default router;

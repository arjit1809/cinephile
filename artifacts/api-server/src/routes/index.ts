import { Router, type IRouter } from "express";
import healthRouter from "./health";
import moviesRouter from "./movies";
import watchlistRouter from "./watchlist";
import authRouter from "./auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use(moviesRouter);
router.use(watchlistRouter);
router.use(authRouter);

export default router;

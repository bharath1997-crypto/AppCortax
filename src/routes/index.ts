import { Router } from 'express';
import healthRoutes from './health.routes';
import appsRoutes from './apps.routes';
import marketRoutes from './market.routes';
import scraperRoutes from './scraper.routes';
import { config } from '../config';

const router = Router();
const apiVersion = config.apiVersion;

// Health check routes
router.use('/health', healthRoutes);

// API routes
router.use(`/${apiVersion}/apps`, appsRoutes);
router.use(`/${apiVersion}/market`, marketRoutes);
router.use(`/${apiVersion}/scraper`, scraperRoutes);

export default router;



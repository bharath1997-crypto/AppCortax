/**
 * Plugins API Routes
 * 
 * Endpoints for managing cyberplugins
 */

import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware';
import { pluginManager } from '../plugins';
import { z } from 'zod';

const router = Router();

// Get all plugins
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const plugins = pluginManager.getPlugins();
    const stats = pluginManager.getStats();

    res.json({
      success: true,
      data: {
        plugins: plugins.map((plugin) => ({
          ...plugin.getMetadata(),
          status: plugin.getStatus(),
        })),
        stats,
      },
    });
  })
);

// Get plugin by name
router.get(
  '/:name',
  asyncHandler(async (req: Request, res: Response) => {
    const { name } = req.params;
    const plugin = pluginManager.getPlugin(name);

    if (!plugin) {
      return res.status(404).json({
        success: false,
        error: {
          message: `Plugin ${name} not found`,
          code: 'PLUGIN_NOT_FOUND',
        },
      });
    }

    const health = await plugin.healthCheck();

    res.json({
      success: true,
      data: {
        ...plugin.getMetadata(),
        status: plugin.getStatus(),
        health,
        config: plugin.getConfig(),
      },
    });
  })
);

// Initialize plugin
router.post(
  '/:name/initialize',
  asyncHandler(async (req: Request, res: Response) => {
    const { name } = req.params;

    try {
      await pluginManager.initializePlugin(name);
      res.json({
        success: true,
        message: `Plugin ${name} initialized successfully`,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: {
          message: error instanceof Error ? error.message : String(error),
          code: 'PLUGIN_INIT_ERROR',
        },
      });
    }
  })
);

// Unload plugin
router.post(
  '/:name/unload',
  asyncHandler(async (req: Request, res: Response) => {
    const { name } = req.params;

    try {
      await pluginManager.unloadPlugin(name);
      res.json({
        success: true,
        message: `Plugin ${name} unloaded successfully`,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: {
          message: error instanceof Error ? error.message : String(error),
          code: 'PLUGIN_UNLOAD_ERROR',
        },
      });
    }
  })
);

// Get plugins health
router.get(
  '/health/all',
  asyncHandler(async (req: Request, res: Response) => {
    const health = await pluginManager.checkAllPluginsHealth();
    const stats = pluginManager.getStats();

    const allHealthy = Object.values(health).every((h) => h.healthy);

    res.status(allHealthy ? 200 : 503).json({
      success: allHealthy,
      data: {
        health,
        stats,
      },
    });
  })
);

export default router;


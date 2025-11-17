/**
 * Plugin Loader
 * 
 * Automatically loads and registers plugins from the plugins directory
 */

import { pluginManager } from './plugin.manager';
import { BasePlugin } from './base.plugin';
import { logger } from '../utils/logger';
import { config } from '../config';

/**
 * Load all plugins
 * 
 * This function can be extended to:
 * - Load plugins from a directory
 * - Load plugins from configuration
 * - Load plugins dynamically
 */
export async function loadPlugins(): Promise<void> {
  logger.info('Loading plugins...');

  // Example: Load plugins from configuration or directory
  // For now, we'll load example plugins if enabled
  
  const pluginsToLoad: BasePlugin[] = [];

  // Load example plugins (can be replaced with dynamic loading)
  if (config.nodeEnv !== 'production' || process.env.ENABLE_EXAMPLE_PLUGINS === 'true') {
    try {
      const { AnalyticsPlugin } = await import('./examples/analytics.plugin');
      const { SecurityPlugin } = await import('./examples/security.plugin');

      pluginsToLoad.push(
        new AnalyticsPlugin({ enabled: true }),
        new SecurityPlugin({ enabled: true })
      );
    } catch (error) {
      logger.warn('Failed to load example plugins', {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // Register all plugins
  for (const plugin of pluginsToLoad) {
    try {
      await pluginManager.registerPlugin(plugin);
    } catch (error) {
      logger.error(`Failed to register plugin ${plugin.getMetadata().name}`, {
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  logger.info(`Loaded ${pluginsToLoad.length} plugins`);
}

/**
 * Initialize all plugins
 */
export async function initializePlugins(): Promise<void> {
  logger.info('Initializing plugins...');
  
  const plugins = pluginManager.getPlugins();
  
  for (const plugin of plugins) {
    if (plugin.getMetadata().enabled) {
      try {
        await pluginManager.initializePlugin(plugin.getMetadata().name);
      } catch (error) {
        logger.error(`Failed to initialize plugin ${plugin.getMetadata().name}`, {
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }
}

/**
 * Cleanup all plugins
 */
export async function cleanupPlugins(): Promise<void> {
  logger.info('Cleaning up plugins...');
  await pluginManager.cleanupAll();
}


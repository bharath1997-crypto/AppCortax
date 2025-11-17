/**
 * Plugin Manager
 * 
 * Manages loading, initialization, and lifecycle of all cyberplugins
 */

import { BasePlugin, PluginMetadata, PluginConfig } from './base.plugin';
import { logger } from '../utils/logger';

export class PluginManager {
  private plugins: Map<string, BasePlugin> = new Map();
  private initialized: Set<string> = new Set();

  /**
   * Register a plugin
   */
  async registerPlugin(plugin: BasePlugin): Promise<void> {
    const metadata = plugin.getMetadata();
    
    if (this.plugins.has(metadata.name)) {
      logger.warn(`Plugin ${metadata.name} is already registered`);
      return;
    }

    this.plugins.set(metadata.name, plugin);
    logger.info(`Plugin registered: ${metadata.name} v${metadata.version}`);

    // Auto-initialize if enabled
    if (metadata.enabled) {
      await this.initializePlugin(metadata.name);
    }
  }

  /**
   * Initialize a plugin
   */
  async initializePlugin(pluginName: string): Promise<void> {
    const plugin = this.plugins.get(pluginName);
    
    if (!plugin) {
      throw new Error(`Plugin ${pluginName} not found`);
    }

    if (this.initialized.has(pluginName)) {
      logger.warn(`Plugin ${pluginName} is already initialized`);
      return;
    }

    try {
      await plugin.initialize();
      this.initialized.add(pluginName);
      logger.info(`Plugin initialized: ${pluginName}`);
    } catch (error) {
      logger.error(`Failed to initialize plugin ${pluginName}`, {
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Unload a plugin
   */
  async unloadPlugin(pluginName: string): Promise<void> {
    const plugin = this.plugins.get(pluginName);
    
    if (!plugin) {
      throw new Error(`Plugin ${pluginName} not found`);
    }

    if (!this.initialized.has(pluginName)) {
      logger.warn(`Plugin ${pluginName} is not initialized`);
      return;
    }

    try {
      await plugin.cleanup();
      this.initialized.delete(pluginName);
      logger.info(`Plugin unloaded: ${pluginName}`);
    } catch (error) {
      logger.error(`Failed to unload plugin ${pluginName}`, {
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Get all registered plugins
   */
  getPlugins(): BasePlugin[] {
    return Array.from(this.plugins.values());
  }

  /**
   * Get plugin by name
   */
  getPlugin(name: string): BasePlugin | undefined {
    return this.plugins.get(name);
  }

  /**
   * Check health of all plugins
   */
  async checkAllPluginsHealth(): Promise<Record<string, { healthy: boolean; message?: string }>> {
    const health: Record<string, { healthy: boolean; message?: string }> = {};

    for (const [name, plugin] of this.plugins.entries()) {
      if (!plugin.getMetadata().enabled) {
        health[name] = { healthy: true, message: 'Plugin disabled' };
        continue;
      }

      try {
        health[name] = await plugin.healthCheck();
      } catch (error) {
        health[name] = {
          healthy: false,
          message: error instanceof Error ? error.message : String(error),
        };
      }
    }

    return health;
  }

  /**
   * Get plugin statistics
   */
  getStats(): {
    total: number;
    initialized: number;
    enabled: number;
    disabled: number;
  } {
    const total = this.plugins.size;
    const initialized = this.initialized.size;
    const enabled = Array.from(this.plugins.values()).filter(
      (p) => p.getMetadata().enabled
    ).length;
    const disabled = total - enabled;

    return {
      total,
      initialized,
      enabled,
      disabled,
    };
  }

  /**
   * Cleanup all plugins (called on shutdown)
   */
  async cleanupAll(): Promise<void> {
    const pluginNames = Array.from(this.initialized);
    
    for (const name of pluginNames) {
      try {
        await this.unloadPlugin(name);
      } catch (error) {
        logger.error(`Error cleaning up plugin ${name}`, {
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }
}

// Singleton instance
export const pluginManager = new PluginManager();


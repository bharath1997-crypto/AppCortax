/**
 * Base Plugin Interface
 * 
 * All cyberplugins must extend this base class to integrate with AppCortex
 */

export interface PluginMetadata {
  name: string;
  version: string;
  description: string;
  author: string;
  enabled: boolean;
}

export interface PluginConfig {
  [key: string]: unknown;
}

export abstract class BasePlugin {
  protected metadata: PluginMetadata;
  protected config: PluginConfig;

  constructor(metadata: PluginMetadata, config: PluginConfig = {}) {
    this.metadata = metadata;
    this.config = config;
  }

  /**
   * Get plugin metadata
   */
  getMetadata(): PluginMetadata {
    return this.metadata;
  }

  /**
   * Get plugin configuration
   */
  getConfig(): PluginConfig {
    return this.config;
  }

  /**
   * Initialize plugin (called when plugin is loaded)
   */
  abstract initialize(): Promise<void>;

  /**
   * Cleanup plugin (called when plugin is unloaded)
   */
  abstract cleanup(): Promise<void>;

  /**
   * Check if plugin is healthy
   */
  abstract healthCheck(): Promise<{ healthy: boolean; message?: string }>;

  /**
   * Get plugin status
   */
  getStatus(): 'initialized' | 'error' | 'disabled' {
    if (!this.metadata.enabled) return 'disabled';
    // This would be set by the plugin manager
    return 'initialized';
  }
}


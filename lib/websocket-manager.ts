// lib/websocket-manager.ts


export interface WebSocketEvent {
  type: string;
  data: any;
  timestamp: string;
}

export interface Subscription {
  unsubscribe: () => void;
}

export interface Channel {
  on(event: string, callback: Function): this;
  subscribe(): Subscription;
}

class WebSocketChannel implements Channel {
  private eventCallbacks = new Map<string, Function[]>();
  private subscribed = false;

  constructor(
    private channelName: string,
    private manager: WebSocketManager
  ) { }

  on(event: string, callback: Function): this {
    if (!this.eventCallbacks.has(event)) {
      this.eventCallbacks.set(event, []);
    }
    this.eventCallbacks.get(event)!.push(callback);
    return this;
  }

  subscribe(): Subscription {
    this.subscribed = true;
    this.manager.subscribeChannel(this.channelName, this.eventCallbacks);

    return {
      unsubscribe: () => {
        this.manager.unsubscribeChannel(this.channelName, this.eventCallbacks);
        this.subscribed = false;
      }
    };
  }
}

export class WebSocketManager {
  private static instance: WebSocketManager;
  private ws: WebSocket | null = null;
  private channelSubscriptions = new Map<string, Map<string, Function[]>>();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private connectionPromise: Promise<void> | null = null;

  private constructor() { }

  static getInstance(): WebSocketManager {
    if (!WebSocketManager.instance) {
      WebSocketManager.instance = new WebSocketManager();
    }
    return WebSocketManager.instance;
  }

  channel(channelName: string): Channel {
    return new WebSocketChannel(channelName, this);
  }

  private async ensureConnection(): Promise<void> {
    if (this.ws?.readyState === WebSocket.OPEN) {
      return;
    }

    if (this.connectionPromise) {
      return this.connectionPromise;
    }

    this.connectionPromise = new Promise((resolve, reject) => {
      try {
        const token = this.getToken();
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws/`;

        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
          console.log('WebSocket connected');
          this.reconnectAttempts = 0;
          this.connectionPromise = null;
          resolve();
        };

        this.ws.onmessage = (event) => {
          this.handleMessage(JSON.parse(event.data));
        };

        this.ws.onclose = (event) => {
          console.log('WebSocket disconnected');
          this.connectionPromise = null;
          this.handleReconnection();
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          this.connectionPromise = null;
          reject(error);
        };

      } catch (error) {
        this.connectionPromise = null;
        reject(error);
      }
    });

    return this.connectionPromise;
  }

  //private async subscribeChannel(channelName: string, eventCallbacks: Map<string, Function[]>): Promise<void> {
  async subscribeChannel(channelName: string, eventCallbacks: Map<string, Function[]>): Promise<void> {
    await this.ensureConnection();

    this.channelSubscriptions.set(channelName, eventCallbacks);

    // Send subscription message to server
    this.send({
      type: 'subscribe',
      channel: channelName
    });
  }

  //private unsubscribeChannel(channelName: string, eventCallbacks: Map<string, Function[]>): void {
  unsubscribeChannel(channelName: string, eventCallbacks: Map<string, Function[]>): void {
    this.channelSubscriptions.delete(channelName);

    // Send unsubscribe message to server
    this.send({
      type: 'unsubscribe',
      channel: channelName
    });

    // Close connection if no more subscriptions
    if (this.channelSubscriptions.size === 0 && this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  private handleMessage(message: WebSocketEvent): void {
    const { type, data } = message;

    // Find all channels that should receive this message
    this.channelSubscriptions.forEach((callbacks, channelName) => {
      // Check if this message is for this channel
      if (this.shouldDeliverToChannel(channelName, type, data)) {
        const eventCallbacks = callbacks.get(type);
        if (eventCallbacks) {
          eventCallbacks.forEach(callback => {
            try {
              callback(data);
            } catch (error) {
              console.error('Error in WebSocket callback:', error);
            }
          });
        }
      }
    });
  }

  private shouldDeliverToChannel(channelName: string, eventType: string, data: any): boolean {
    // Handle different channel patterns
    if (channelName.startsWith('poll:')) {
      const pollId = channelName.split(':')[1];
      return data.poll_id === pollId || data.id === pollId;
    }

    if (channelName === 'polls_list') {
      return ['poll_created', 'poll_updated', 'poll_deleted'].includes(eventType);
    }

    if (channelName === 'analytics') {
      return eventType.startsWith('analytics_');
    }

    return eventType === channelName;
  }

  private send(message: any): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  private handleReconnection(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts && this.channelSubscriptions.size > 0) {
      this.reconnectAttempts++;
      const delay = Math.min(1000 * this.reconnectAttempts, 10000); // Max 10 seconds

      this.reconnectTimeout = setTimeout(() => {
        this.reconnectSubscriptions();
      }, delay);
    }
  }

  private async reconnectSubscriptions(): Promise<void> {
    const subscriptions = new Map(this.channelSubscriptions);
    this.channelSubscriptions.clear();

    try {
      await this.ensureConnection();

      // Resubscribe to all channels
      for (const [channelName, callbacks] of subscriptions) {
        await this.subscribeChannel(channelName, callbacks);
      }
    } catch (error) {
      console.error('Failed to reconnect WebSocket:', error);
    }
  }

  private getToken(): string {
    // Retrieve JWT token from storage (same as your auth setup)
    return localStorage.getItem('access_token') || '';
  }

  disconnect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this.channelSubscriptions.clear();
  }
}

// Singleton instance
export const websocketManager = WebSocketManager.getInstance();

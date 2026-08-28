import { HubConnectionBuilder, HubConnection, HubConnectionState } from '@microsoft/signalr';
import { environment } from '../config/environment';

const baseHubUrl = environment.baseUrl.replace(/\/api\/?$/, '');

class SignalRManager {
  private connections: Map<string, HubConnection> = new Map();

  getConnection(hubPath: string): HubConnection {
    const fullUrl = `${baseHubUrl}${hubPath.startsWith('/') ? hubPath : `/${hubPath}`}`;

    if (this.connections.has(hubPath)) {
      return this.connections.get(hubPath)!;
    }

    const connection = new HubConnectionBuilder()
      .withUrl(fullUrl)
      .withAutomaticReconnect()
      .build();

    this.connections.set(hubPath, connection);
    return connection;
  }

  async start(hubPath: string): Promise<HubConnection> {
    const conn = this.getConnection(hubPath);

    if (conn.state === HubConnectionState.Disconnected) {
      try {
        await conn.start();
        console.log(`[SignalR] Connected to ${hubPath}`);
      } catch (err) {
        console.warn(`[SignalR] Connection error on ${hubPath}:`, err);
        setTimeout(() => this.start(hubPath), 5000);
      }
    }

    return conn;
  }

  on(hubPath: string, methodName: string, callback: (...args: any[]) => void) {
    const conn = this.getConnection(hubPath);
    conn.off(methodName);
    conn.on(methodName, callback);
    this.start(hubPath);
  }

  off(hubPath: string, methodName: string) {
    const conn = this.connections.get(hubPath);
    if (conn) {
      conn.off(methodName);
    }
  }
}

export const signalRService = new SignalRManager();

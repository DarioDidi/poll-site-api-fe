class PollWebSocket {
  constructor() {
    this.socket = null;
    this.subscriptions = new Map();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  connect(token) {
    if (this.socket) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/polls/`;

    this.socket = new WebSocket(`${wsUrl}?token=${token}`);

    this.socket.onopen = () => {
      console.log("WebSocket connected");
      this.reconnectAttempts = 0;
    };

    this.socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      this.handleMessage(data);
    };

    this.socket.onclose = (event) => {
      console.log("WebSocket disconnected");
      this.handleReconnect(token);
    };

    this.socket.onerror = (error) => {
      console.error("WebSocket error:", error);
    };
  }

  subscribeToPoll(pollId, callback) {
    if (!this.socket) return;

    // Subscribe to specific poll
    const pollWsUrl = `ws://${window.location.host}/ws/polls/${pollId}/?token=${this.getToken()}`;
    const pollSocket = new WebSocket(pollWsUrl);

    pollSocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      callback(data);
    };

    this.subscriptions.set(pollId, pollSocket);
    return () => this.unsubscribeFromPoll(pollId);
  }

  unsubscribeFromPoll(pollId) {
    const socket = this.subscriptions.get(pollId);
    if (socket) {
      socket.close();
      this.subscriptions.delete(pollId);
    }
  }

  handleMessage(data) {
    switch (data.type) {
      case "poll_created":
        this.emit("pollCreated", data.data);
        break;
      case "poll_updated":
        this.emit("pollUpdated", data.data);
        break;
      case "poll_deleted":
        this.emit("pollDeleted", data.data);
        break;
      case "vote_cast":
        this.emit("voteCast", data.data);
        break;
      default:
        console.log("Unknown message type:", data.type);
    }
  }

  emit(event, data) {
    // Implement event emitter pattern or use callbacks
    const callbacks = this.subscriptions.get(event) || [];
    callbacks.forEach((callback) => callback(data));
  }

  on(event, callback) {
    if (!this.subscriptions.has(event)) {
      this.subscriptions.set(event, []);
    }
    this.subscriptions.get(event).push(callback);
  }

  handleReconnect(token) {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      setTimeout(() => this.connect(token), 1000 * this.reconnectAttempts);
    }
  }

  getToken() {
    // Retrieve JWT token from storage
    return localStorage.getItem("access_token");
  }

  disconnect() {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.subscriptions.forEach((socket) => socket.close());
    this.subscriptions.clear();
  }
}

export const pollWebSocket = new PollWebSocket();

import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';
const WS_BASE_URL = 'ws://localhost:8000';

export const api = {
  getExercises: async () => {
    const response = await axios.get(`${API_BASE_URL}/exercises`);
    return response.data.exercises;
  },

  getSessions: async () => {
    const response = await axios.get(`${API_BASE_URL}/sessions`);
    return response.data;
  },

  saveSession: async (sessionData) => {
    const response = await axios.post(`${API_BASE_URL}/sessions`, sessionData);
    return response.data;
  },

  connectPoseWebSocket: (onMessage, onError) => {
    const ws = new WebSocket(`${WS_BASE_URL}/ws/pose`);

    ws.onopen = () => {
      console.log('WebSocket connected');
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      onMessage(data);
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      if (onError) onError(error);
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected');
    };

    return ws;
  }
};

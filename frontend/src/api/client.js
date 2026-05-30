import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:3000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

export const uploadDocuments = async (files) => {
  const formData = new FormData();
  for (let i = 0; i < files.length; i++) {
    formData.append('documents', files[i]);
  }
  const response = await apiClient.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const getDocuments = async () => {
  const response = await apiClient.get('/upload');
  return response.data;
};

export const deleteDocument = async (id) => {
  const response = await apiClient.delete(`/upload/${id}`);
  return response.data;
};

export const getChatSessions = async () => {
  const response = await apiClient.get('/chat/sessions');
  return response.data;
};

export const getChatHistory = async (id) => {
  const response = await apiClient.get(`/chat/sessions/${id}`);
  return response.data;
};

export const sendMessage = async (message, sessionId, modelOption) => {
  const response = await apiClient.post('/chat', {
    message,
    sessionId,
    modelOption
  });
  return response.data;
};

export const clearChatSession = async (id) => {
  const response = await apiClient.delete(`/chat/sessions/${id}`);
  return response.data;
};

export default apiClient;

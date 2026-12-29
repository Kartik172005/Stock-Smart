import { http } from './api';

/** Thin domain layer so pages never build URLs by hand. */

export const authApi = {
  register: (payload) => http.post('/auth/register', payload),
  login: (payload) => http.post('/auth/login', payload),
  google: (idToken) => http.post('/auth/google', { idToken }),
  profile: () => http.get('/auth/profile'),
  updateProfile: (payload) => http.patch('/auth/profile', payload),
};

export const stockApi = {
  list: (params) => http.get('/stocks', params),
  overview: () => http.get('/stocks/overview'),
  detail: (symbol) => http.get(`/stocks/${encodeURIComponent(symbol)}`),
  history: (symbol, range) =>
    http.get(`/stocks/${encodeURIComponent(symbol)}/history`, { range }),
};

export const tradingApi = {
  buy: (payload) => http.post('/trading/buy', payload),
  sell: (payload) => http.post('/trading/sell', payload),
  history: (params) => http.get('/trading/history', params),
  positions: () => http.get('/trading/positions'),
};

export const portfolioApi = {
  summary: () => http.get('/portfolio/summary'),
  allocation: () => http.get('/portfolio/allocation'),
  history: () => http.get('/portfolio/history'),
};

export const watchlistApi = {
  list: () => http.get('/watchlist'),
  add: (symbol) => http.post('/watchlist', { symbol }),
  remove: (symbol) => http.delete(`/watchlist/${encodeURIComponent(symbol)}`),
};

export const learningApi = {
  lessons: () => http.get('/learning/lessons'),
  lesson: (slug) => http.get(`/learning/lessons/${encodeURIComponent(slug)}`),
  completeLesson: (slug) => http.post(`/learning/lessons/${encodeURIComponent(slug)}/complete`),
  quizzes: () => http.get('/learning/quizzes'),
  quiz: (slug) => http.get(`/learning/quizzes/${encodeURIComponent(slug)}`),
  submit: (quizSlug, answers) => http.post('/learning/submit', { quizSlug, answers }),
  progress: () => http.get('/learning/progress'),
};

export const leaderboardApi = {
  list: (params) => http.get('/leaderboard', params),
  weekly: (params) => http.get('/leaderboard/weekly', params),
  monthly: (params) => http.get('/leaderboard/monthly', params),
};

export const riskApi = {
  analysis: () => http.get('/risk/analysis'),
};

import { create } from 'zustand';
import { api } from '../api/client';

export interface User {
  id: number;
  username: string;
  nickname: string;
  avatar: string;
  bio?: string;
  coins?: number;
  level?: number;
}

interface UserState {
  user: User | null;
  token: string | null;
  loading: boolean;
  init: () => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, nickname?: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
  updateUser: (u: Partial<User>) => void;
}

export const useUserStore = create<UserState>((set, get) => ({
  user: null,
  token: localStorage.getItem('token'),
  loading: false,

  async init() {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const { data } = await api.get('/users/me');
      set({ user: data.user, token });
    } catch (e) {
      localStorage.removeItem('token');
      set({ user: null, token: null });
    }
  },

  async login(username, password) {
    set({ loading: true });
    try {
      const { data } = await api.post('/users/login', { username, password });
      localStorage.setItem('token', data.token);
      set({ user: data.user, token: data.token });
    } finally {
      set({ loading: false });
    }
  },

  async register(username, password, nickname) {
    set({ loading: true });
    try {
      const { data } = await api.post('/users/register', { username, password, nickname });
      localStorage.setItem('token', data.token);
      set({ user: data.user, token: data.token });
    } finally {
      set({ loading: false });
    }
  },

  logout() {
    localStorage.removeItem('token');
    set({ user: null, token: null });
  },

  async refresh() {
    if (!get().token) return;
    try {
      const { data } = await api.get('/users/me');
      set({ user: data.user });
    } catch {}
  },

  updateUser(u) {
    set({ user: get().user ? { ...get().user!, ...u } : get().user });
  },
}));

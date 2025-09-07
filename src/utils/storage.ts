import { SessionData, User } from '../types';

export const saveSession = (session: SessionData) => {
  localStorage.setItem('photoVoteSession', JSON.stringify(session));
};

export const loadSession = (): SessionData | null => {
  const saved = localStorage.getItem('photoVoteSession');
  return saved ? JSON.parse(saved) : null;
};

export const saveUser = (user: User) => {
  localStorage.setItem('photoVoteUser', JSON.stringify(user));
};

export const loadUser = (): User | null => {
  const saved = localStorage.getItem('photoVoteUser');
  return saved ? JSON.parse(saved) : null;
};

export const clearStorage = () => {
  localStorage.removeItem('photoVoteSession');
  localStorage.removeItem('photoVoteUser');
};
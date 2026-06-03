const USER_KEY = 'announcement_user';

export const setAuth = (user) => {
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearAuth = () => {
  window.localStorage.removeItem(USER_KEY);
};

export const getUser = () => {
  const raw = window.localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
};

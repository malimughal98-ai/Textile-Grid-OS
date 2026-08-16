import { useState, useCallback } from 'react';
import type { User, UserRole } from '../types';
import { mockUsers } from '../data/mockData';

export function useAuth() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showLogin, setShowLogin] = useState(false);

  const login = useCallback((user: User) => {
    setCurrentUser(user);
    setShowLogin(false);
  }, []);

  const logout = useCallback(() => {
    setCurrentUser(null);
  }, []);

  const getRole = useCallback((): UserRole => {
    return currentUser?.role ?? 'buyer';
  }, [currentUser]);

  const getUserFactories = useCallback(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'factory') {
      return [currentUser.company];
    }
    return [];
  }, [currentUser]);

  const canView = useCallback((resourceOwner: string) => {
    if (!currentUser) return true; // demo mode
    if (currentUser.role === 'investor') return true;
    if (currentUser.role === 'factory') return resourceOwner === currentUser.company;
    return true; // buyers can view their own
  }, [currentUser]);

  return {
    currentUser,
    showLogin,
    setShowLogin,
    login,
    logout,
    getRole,
    getUserFactories,
    canView,
    mockUsers,
  };
}

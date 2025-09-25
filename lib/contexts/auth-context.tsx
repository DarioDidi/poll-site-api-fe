'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { User } from '../auth-config';

interface AuthContextType {
	user: User | null;
	isLoading: boolean;
	login: (credentials: any) => Promise<void>;
	logout: () => Promise<void>;
	register: (credentials: any) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const [user, setUser] = useState<User | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		checkAuth();
	}, []);

	const checkAuth = async () => {
		try {
			if (authClient.isAuthenticated()) {
				const userData = await authClient.getCurrentUser();
				setUser(userData);
			}
		} catch (error) {
			console.error('Auth check failed:', error);
			await authClient.logout();
		} finally {
			setIsLoading(false);
		}
	};

	const login = async (credentials: any) => {
		setIsLoading(true);
		try {
			await authClient.login(credentials);
			const userData = await authClient.getCurrentUser();
			setUser(userData);
		} finally {
			setIsLoading(false);
		}
	};

	const logout = async () => {
		setIsLoading(true);
		try {
			await authClient.logout();
			setUser(null);
		} finally {
			setIsLoading(false);
		}
	};

	const register = async (credentials: any) => {
		setIsLoading(true);
		try {
			await authClient.register(credentials);
			// Auto-login after registration
			await login({ email: credentials.email, password: credentials.password1 });
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<AuthContext.Provider value={{ user, isLoading, login, logout, register }}>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth() {
	const context = useContext(AuthContext);
	if (context === undefined) {
		throw new Error('useAuth must be used within an AuthProvider');
	}
	return context;
}

import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Restore user from localStorage (no JWT — just stored user object)
        try {
            const stored = localStorage.getItem('x_user');
            if (stored) {
                const parsed = JSON.parse(stored);
                // Verify user still exists by fetching profile
                api.getUser(parsed.username)
                    .then(u => setUser({ ...parsed, ...u }))
                    .catch(() => localStorage.removeItem('x_user'))
                    .finally(() => setLoading(false));
            } else {
                setLoading(false);
            }
        } catch {
            setLoading(false);
        }
    }, []);

    const login = (userData) => {
        localStorage.setItem('x_user', JSON.stringify(userData));
        setUser(userData);
    };

    const logout = () => {
        localStorage.removeItem('x_user');
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, logout, setUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);

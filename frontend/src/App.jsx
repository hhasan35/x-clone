import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import HomePage from './pages/HomePage';
import ProfilePage from './pages/ProfilePage';
import ExplorePage from './pages/ExplorePage';
import NotificationsPage from './pages/NotificationsPage';
import Layout from './components/Layout';

function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();
    if (loading) return <div className="loading-center"><div className="spinner" /></div>;
    if (!user) return <Navigate to="/login" replace />;
    return children;
}

export default function App() {
    const { user, loading } = useAuth();
    if (loading) return <div className="loading-center"><div className="spinner" /></div>;

    return (
        <Routes>
            <Route path="/login" element={user ? <Navigate to="/home" /> : <AuthPage />} />
            <Route path="/register" element={user ? <Navigate to="/home" /> : <AuthPage mode="register" />} />
            <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                <Route index element={<Navigate to="/home" />} />
                <Route path="home" element={<HomePage />} />
                <Route path="explore" element={<ExplorePage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="profile/:username" element={<ProfilePage />} />
            </Route>
            <Route path="*" element={<Navigate to="/home" />} />
        </Routes>
    );
}

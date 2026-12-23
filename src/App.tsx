import { useEffect, useState } from 'react';
import { Header } from '@/components/Header';
import { Ticker } from '@/components/Brand';
import { Footer } from '@/components/Footer';
import { HomePage } from '@/pages/HomePage';
import { TipsPage } from '@/pages/TipsPage';
import { RatesPage } from '@/pages/RatesPage';
import { AuthPage } from '@/pages/AuthPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { AdminPage } from '@/pages/AdminPage';
import { AuthProvider, useAuth } from '@/lib/auth';

function useHashRoute() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return hash;
}

function Routes() {
  const hash = useHashRoute();
  const path = hash.replace('#', '') || '/';
  const { user, loading } = useAuth();

  if (loading) {
    return <p className="text-center py-20 text-slate-500">Loading...</p>;
  }

  const authed = !!user;

  if (path.startsWith('/login')) return <AuthPage mode="login" />;
  if (path.startsWith('/register')) return <AuthPage mode="register" />;
  if (path.startsWith('/dashboard')) return authed ? <DashboardPage /> : <AuthPage mode="login" />;
  if (path.startsWith('/admin')) return <AdminPage />;

  switch (path) {
    case '/tips':
      return <TipsPage />;
    case '/rates':
      return <RatesPage />;
    default:
      return <HomePage />;
  }
}

function App() {
  const hash = useHashRoute();
  const route = hash.replace('#', '') || '/';

  return (
    <AuthProvider>
      <div className="min-h-screen app-bg flex flex-col">
        <Header />
        <Ticker />
        <main className="flex-1" key={route}>
          <Routes />
        </main>
        <Footer />
      </div>
    </AuthProvider>
  );
}

export default App;

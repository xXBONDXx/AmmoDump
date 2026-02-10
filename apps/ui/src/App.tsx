import { NavLink, Route, Routes } from 'react-router-dom';
import { DashboardPage } from './pages/DashboardPage';
import { AmmunitionPage } from './pages/AmmunitionPage';
import { ContainersPage } from './pages/ContainersPage';
import { MagazinesPage } from './pages/MagazinesPage';
import { FirearmsPage } from './pages/FirearmsPage';
import { GearPage } from './pages/GearPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';

const links = ['dashboard', 'ammunition', 'containers', 'magazines', 'firearms', 'gear', 'history', 'settings'];

export function App() {
  return (
    <div className="min-h-screen p-4">
      <h1 className="text-2xl font-bold mb-4">AmmoDump</h1>
      <nav className="flex flex-wrap gap-2 mb-4">
        {links.map((link) => (
          <NavLink key={link} to={link === 'dashboard' ? '/' : `/${link}`} className="btn capitalize">
            {link}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/ammunition" element={<AmmunitionPage />} />
        <Route path="/containers" element={<ContainersPage />} />
        <Route path="/magazines" element={<MagazinesPage />} />
        <Route path="/firearms" element={<FirearmsPage />} />
        <Route path="/gear" element={<GearPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </div>
  );
}

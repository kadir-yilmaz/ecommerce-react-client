import React from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { CategoryNav } from './CategoryNav';
import { Footer } from './Footer';

export const MainLayout: React.FC = () => {
  return (
    <div className="store-shell">
      <Header />
      <CategoryNav />
      <main className="store-content container-xl">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

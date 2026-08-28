import React from 'react';
import { Outlet } from 'react-router-dom';
import { AdminSidebar } from './AdminSidebar';

export const AdminLayout: React.FC = () => {
  return (
    <div className="admin-layout-container">
      <AdminSidebar />
      <main className="admin-main-viewport">
        <div className="admin-content-area">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

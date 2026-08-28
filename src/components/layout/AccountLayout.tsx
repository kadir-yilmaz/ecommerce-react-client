import React from 'react';
import { Outlet } from 'react-router-dom';
import { AccountSidebar } from './AccountSidebar';

export const AccountLayout: React.FC = () => {
  return (
    <div className="account-layout-container">
      <AccountSidebar />
      <div className="account-main-content">
        <Outlet />
      </div>
    </div>
  );
};

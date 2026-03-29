import { createBrowserRouter } from 'react-router-dom'
import { AuthGuard, RoleGuard, GuestGuard, RoleRedirect } from './guards'

import { LoginPage } from '@/pages/auth/LoginPage'
import { ClientLayout } from '@/pages/client/ClientLayout'
import { HomePage } from '@/pages/client/HomePage'
import { ProductPage } from '@/pages/client/ProductPage'
import { ClientOrdersPage } from '@/pages/client/OrdersPage'
import { ProfilePage } from '@/pages/client/ProfilePage'
import { FranchiseeLayout } from '@/pages/franchisee/FranchiseeLayout'
import { DashboardPage } from '@/pages/franchisee/DashboardPage'
import { FranchiseeOrdersPage } from '@/pages/franchisee/OrdersPage'
import { ProductionLayout } from '@/pages/production/ProductionLayout'
import { QueuePage } from '@/pages/production/QueuePage'
import { OwnerLayout } from '@/pages/owner/OwnerLayout'
import { OwnerDashboardPage } from '@/pages/owner/OwnerDashboardPage'
import { OwnerOrdersPage } from '@/pages/owner/OwnerOrdersPage'
import { OwnerCatalogPage } from '@/pages/owner/OwnerCatalogPage'
import { OwnerStockAlertsPage } from '@/pages/owner/OwnerStockAlertsPage'
import { OwnerStaffPage } from '@/pages/owner/OwnerStaffPage'
import { OwnerStaffInvitePage } from '@/pages/owner/OwnerStaffInvitePage'
import { ManagerLayout } from '@/pages/manager/ManagerLayout'
import { ManagerDashboardPage } from '@/pages/manager/ManagerDashboardPage'
import { ManagerOrdersPage } from '@/pages/manager/ManagerOrdersPage'
import { ManagerStaffPage } from '@/pages/manager/ManagerStaffPage'
import { ManagerAssortmentPage } from '@/pages/manager/ManagerAssortmentPage'
import { ManagerNormsPage } from '@/pages/manager/ManagerNormsPage'
import { WarehouseLayout } from '@/pages/warehouse/WarehouseLayout'
import { WarehousePage } from '@/pages/warehouse/WarehousePage'
import { WarehouseOrdersPage } from '@/pages/warehouse/WarehouseOrdersPage'
import { StockAlertsPage } from '@/pages/operations/StockAlertsPage'
import { CheckoutRoutingSettingsPage } from '@/pages/operations/CheckoutRoutingSettingsPage'
import { StaffActivityLogPage } from '@/pages/operations/StaffActivityLogPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RoleRedirect />,
  },
  {
    path: '/auth',
    element: <GuestGuard />,
    children: [{ path: 'login', element: <LoginPage /> }],
  },
  {
    element: <AuthGuard />,
    children: [
      {
        element: <RoleGuard allowedRoles={['client']} />,
        children: [
          {
            path: '/client',
            element: <ClientLayout />,
            children: [
              { index: true, element: <HomePage /> },
              { path: 'product/:id', element: <ProductPage /> },
              { path: 'orders', element: <ClientOrdersPage /> },
              { path: 'profile', element: <ProfilePage /> },
            ],
          },
        ],
      },
      {
        element: <RoleGuard allowedRoles={['franchisee']} />,
        children: [
          {
            path: '/franchisee',
            element: <FranchiseeLayout />,
            children: [
              { index: true, element: <DashboardPage /> },
              { path: 'orders', element: <FranchiseeOrdersPage /> },
            ],
          },
        ],
      },
      {
        element: <RoleGuard allowedRoles={['production']} />,
        children: [
          {
            path: '/production',
            element: <ProductionLayout />,
            children: [{ index: true, element: <QueuePage /> }],
          },
        ],
      },
      {
        element: <RoleGuard allowedRoles={['owner']} />,
        children: [
          {
            path: '/owner',
            element: <OwnerLayout />,
            children: [
              { index: true, element: <OwnerDashboardPage /> },
              { path: 'orders', element: <OwnerOrdersPage /> },
              { path: 'catalog', element: <OwnerCatalogPage /> },
              { path: 'alerts', element: <OwnerStockAlertsPage /> },
              { path: 'staff', element: <OwnerStaffPage /> },
              { path: 'staff/invite', element: <OwnerStaffInvitePage /> },
              { path: 'activity', element: <StaffActivityLogPage /> },
            ],
          },
        ],
      },
      {
        element: <RoleGuard allowedRoles={['manager']} />,
        children: [
          {
            path: '/manager',
            element: <ManagerLayout />,
            children: [
              { index: true, element: <ManagerDashboardPage /> },
              { path: 'orders', element: <ManagerOrdersPage /> },
              { path: 'assortment', element: <ManagerAssortmentPage /> },
              { path: 'materials', element: <ManagerNormsPage /> },
              { path: 'staff', element: <ManagerStaffPage /> },
              { path: 'alerts', element: <StockAlertsPage /> },
              { path: 'checkout', element: <CheckoutRoutingSettingsPage /> },
              { path: 'activity', element: <StaffActivityLogPage /> },
            ],
          },
        ],
      },
      {
        element: <RoleGuard allowedRoles={['warehouse']} />,
        children: [
          {
            path: '/warehouse',
            element: <WarehouseLayout />,
            children: [
              { index: true, element: <WarehousePage /> },
              { path: 'orders', element: <WarehouseOrdersPage /> },
              { path: 'alerts', element: <StockAlertsPage /> },
            ],
          },
        ],
      },
    ],
  },
])

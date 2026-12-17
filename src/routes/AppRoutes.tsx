import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout';
import { CustomerLayout } from '../layouts/CustomerLayout';
import { VendorLayout } from '../layouts/VendorLayout';
import AdminHomePage from '../pages/admin/AdminHomePage';
import AdminShopPage from '../pages/admin/AdminShopPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import CartPage from '../pages/customer/CartPage';
import CategoriesPageCustomer from '../pages/customer/CategoriesPage';
import CheckoutPage from '../pages/customer/CheckoutPage';
import CustomerHomePage from '../pages/customer/CustomerHomePage';
import InvoicePage from '../pages/customer/InvoicePage';
import NotificationsPage from '../pages/customer/NotificationsPage';
import CustomerOrderDetailPage from '../pages/customer/OrderDetailPage';
import CustomerOrdersPage from '../pages/customer/OrdersPage';
import CustomerProductsPage from '../pages/customer/ProductsPage';
import ProfilePage from '../pages/customer/ProfilePage';
import NotFoundPage from '../pages/NotFoundPage';
import CategoriesPage from '../pages/vendor/CategoriesPage';
import CustomersPage from '../pages/vendor/CustomersPage';
import VendorNotificationsPage from '../pages/vendor/NotificationsPage';
import VendorInvoicePage from '../pages/vendor/InvoicePage';
import ReportsPage from '../pages/vendor/ReportsPage';
import SalePage from '../pages/vendor/SalePage';
import ShopSettingsPage from '../pages/vendor/ShopSettingsPage';
import TeamPage from '../pages/vendor/TeamPage';
import VoicePage from '../pages/vendor/VoicePage';
import InventoryPage from '../pages/vendor/InventoryPage';
import StockAdjustmentPage from '../pages/vendor/StockAdjustmentPage';
import CostsToFillPage from '../pages/vendor/CostsToFillPage';
import NamesToFillPage from '../pages/vendor/NamesToFillPage';
import ReceiptPage from '../pages/vendor/ReceiptPage';
import MasterListPage from '../pages/vendor/MasterListPage';
import AdminMasterPage from '../pages/admin/AdminMasterPage';
import StaffDetailPage from '../pages/vendor/StaffDetailPage';
import SalariesPage from '../pages/vendor/SalariesPage';
import ExpensesPage from '../pages/vendor/ExpensesPage';
import OrderDetailPage from '../pages/vendor/OrderDetailPage';
import OrdersPage from '../pages/vendor/OrdersPage';
import ProductsPage from '../pages/vendor/ProductsPage';
import VendorHomePage from '../pages/vendor/VendorHomePage';
import type { UserRole } from '../types/auth';
import { ProtectedRoute } from './ProtectedRoute';

const MANAGE_ROLES: UserRole[] = ['SHOP_OWNER', 'SHOP_MANAGER'];

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      {/* A shop's own registration link / QR code. */}
      <Route path="/shop/:shopCode/register" element={<RegisterPage />} />
      <Route path="/shop/:shopCode" element={<RegisterPage />} />

      {/* The thermal bill prints from a page with no menu around it. */}
      <Route
        path="/vendor/orders/:id/receipt"
        element={
          <ProtectedRoute allowedRoles={['SHOP_OWNER', 'SHOP_MANAGER', 'SHOP_STAFF']}>
            <ReceiptPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/vendor"
        element={
          <ProtectedRoute allowedRoles={['SHOP_OWNER', 'SHOP_MANAGER', 'SHOP_STAFF']}>
            <VendorLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<VendorHomePage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/master" element={<MasterListPage />} />
        <Route path="inventory" element={<InventoryPage />} />
        <Route path="stock-adjustment" element={<StockAdjustmentPage />} />
        {/* Staff reach it only if the owner lets staff see costs; the server checks that. */}
        <Route path="costs" element={<CostsToFillPage />} />
        <Route path="names" element={<ProtectedRoute allowedRoles={MANAGE_ROLES}><NamesToFillPage /></ProtectedRoute>} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:id" element={<OrderDetailPage />} />
        <Route path="orders/:id/invoice" element={<VendorInvoicePage />} />
        <Route path="sale" element={<SalePage />} />
        {/* Owner/manager only (the server enforces it too; this just stops staff landing on a page that can only say "forbidden"). */}
        <Route path="customers" element={<ProtectedRoute allowedRoles={MANAGE_ROLES}><CustomersPage /></ProtectedRoute>} />
        <Route path="reports" element={<ProtectedRoute allowedRoles={MANAGE_ROLES}><ReportsPage /></ProtectedRoute>} />
        <Route path="voice" element={<ProtectedRoute allowedRoles={MANAGE_ROLES}><VoicePage /></ProtectedRoute>} />
        <Route path="team" element={<ProtectedRoute allowedRoles={['SHOP_OWNER']}><TeamPage /></ProtectedRoute>} />
        <Route path="team/:userId" element={<ProtectedRoute allowedRoles={['SHOP_OWNER']}><StaffDetailPage /></ProtectedRoute>} />
        <Route path="salaries" element={<ProtectedRoute allowedRoles={['SHOP_OWNER']}><SalariesPage /></ProtectedRoute>} />
        <Route path="expenses" element={<ProtectedRoute allowedRoles={['SHOP_OWNER', 'SHOP_MANAGER']}><ExpensesPage /></ProtectedRoute>} />
        <Route path="shop" element={<ProtectedRoute allowedRoles={MANAGE_ROLES}><ShopSettingsPage /></ProtectedRoute>} />
        <Route path="notifications" element={<VendorNotificationsPage />} />
      </Route>

      <Route
        path="/app"
        element={
          <ProtectedRoute allowedRoles={['CUSTOMER']}>
            <CustomerLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<CustomerHomePage />} />
        <Route path="categories" element={<CategoriesPageCustomer />} />
        <Route path="products" element={<CustomerProductsPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="orders" element={<CustomerOrdersPage />} />
        <Route path="orders/:id" element={<CustomerOrderDetailPage />} />
        <Route path="orders/:id/invoice" element={<InvoicePage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['PLATFORM_ADMIN']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminHomePage />} />
        <Route path="shops/:id" element={<AdminShopPage />} />
        <Route path="master" element={<AdminMasterPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

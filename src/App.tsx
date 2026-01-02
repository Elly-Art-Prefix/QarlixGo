import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import { AuthProvider } from "@/lib/auth/AuthContext";
import { CartProvider } from "@/lib/cart/CartContext";
import { ThemeProvider } from "next-themes";
import Index from "./pages/Index";
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import Categories from "./pages/Categories";
import CategoryPage from "./pages/CategoryPage";
import Sellers from "./pages/Sellers";
import BuyerDashboard from "./pages/BuyerDashboard";
import OrderTracking from "./pages/OrderTracking";
import SellerDashboard from "./pages/seller/SellerDashboard";
import SellerSetup from "./pages/seller/SellerSetup";
import SellerProducts from "./pages/seller/SellerProducts";
import AddProduct from "./pages/seller/AddProduct";
import SellerOrders from "./pages/seller/SellerOrders";
import SellerPaymentProofs from "./pages/seller/SellerPaymentProofs";
import SellerSettings from "./pages/seller/SellerSettings";
import SellerAnalyticsPage from "./pages/seller/SellerAnalyticsPage";
import SellerFeaturedListings from "./pages/seller/SellerFeaturedListings";
import SellerStore from "./pages/SellerStore";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Messages from "./pages/Messages";
import NotFound from "./pages/NotFound";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminOverview from "./pages/admin/AdminOverview";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminSellers from "./pages/admin/AdminSellers";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminReports from "./pages/admin/AdminReports";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminEmails from "./pages/admin/AdminEmails";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminEarnings from "./pages/admin/AdminEarnings";
import AdminSubscriptions from "./pages/admin/AdminSubscriptions";
import AdminFeaturedListings from "./pages/admin/AdminFeaturedListings";
import AdminCommissions from "./pages/admin/AdminCommissions";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <LanguageProvider>
        <AuthProvider>
          <CartProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/auth/login" element={<Login />} />
                  <Route path="/auth/signup" element={<Signup />} />
                  <Route path="/products" element={<Products />} />
                  <Route path="/products/:id" element={<ProductDetail />} />
                  <Route path="/product/:id" element={<ProductDetail />} />
                  <Route path="/categories" element={<Categories />} />
                  <Route path="/category/:slug" element={<CategoryPage />} />
                  <Route path="/sellers" element={<Sellers />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/messages" element={<Messages />} />
                  <Route path="/dashboard" element={<BuyerDashboard />} />
                  <Route path="/order/:orderId" element={<OrderTracking />} />
                  <Route path="/track-order" element={<OrderTracking />} />
                  <Route path="/seller/setup" element={<SellerSetup />} />
                  <Route path="/seller" element={<SellerDashboard />}>
                    <Route path="products" element={<SellerProducts />} />
                    <Route path="products/new" element={<AddProduct />} />
                    <Route path="orders" element={<SellerOrders />} />
                    <Route path="featured" element={<SellerFeaturedListings />} />
                    <Route path="analytics" element={<SellerAnalyticsPage />} />
                    <Route path="payments" element={<SellerPaymentProofs />} />
                    <Route path="settings" element={<SellerSettings />} />
                  </Route>
                  <Route path="/store/:slug" element={<SellerStore />} />
                  <Route path="/admin" element={<AdminDashboard />}>
                    <Route index element={<AdminOverview />} />
                    <Route path="users" element={<AdminUsers />} />
                    <Route path="sellers" element={<AdminSellers />} />
                    <Route path="products" element={<AdminProducts />} />
                    <Route path="orders" element={<AdminOrders />} />
                    <Route path="reports" element={<AdminReports />} />
                    <Route path="earnings" element={<AdminEarnings />} />
                    <Route path="commissions" element={<AdminCommissions />} />
                    <Route path="subscriptions" element={<AdminSubscriptions />} />
                    <Route path="featured" element={<AdminFeaturedListings />} />
                    <Route path="analytics" element={<AdminAnalytics />} />
                    <Route path="emails" element={<AdminEmails />} />
                    <Route path="settings" element={<AdminSettings />} />
                  </Route>
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </BrowserRouter>
            </TooltipProvider>
          </CartProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
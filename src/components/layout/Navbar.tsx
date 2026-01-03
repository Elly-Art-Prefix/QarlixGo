import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, ShoppingCart, User, Menu, X, Store, Heart, LogOut, Sun, Moon, Briefcase, Shield, MessageCircle } from "lucide-react";
import { MpalataSpider } from "@/components/icons/MpalataSpider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { useAuth } from "@/lib/auth/AuthContext";
import { useCart } from "@/lib/cart/CartContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useTheme } from "next-themes";

export const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [accountType, setAccountType] = useState<'buyer' | 'seller' | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const { t, language } = useLanguage();
  const { user, signOut, loading } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  useEffect(() => {
    if (user) {
      fetchAccountType();
      checkAdminRole();
    } else {
      setAccountType(null);
      setIsAdmin(false);
    }
  }, [user]);

  const fetchAccountType = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('profiles')
      .select('account_type')
      .eq('id', user.id)
      .single();
    if (data) {
      setAccountType(data.account_type);
    }
  };

  const checkAdminRole = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();
    setIsAdmin(!!data);
  };

  const handleSignOut = async () => {
    await signOut();
    toast.success(language === 'sw' ? 'Umetoka!' : 'Signed out!');
    navigate('/');
  };

  const getInitials = (email: string | undefined) => {
    if (!email) return 'U';
    return email.charAt(0).toUpperCase();
  };

  const getDashboardLink = () => {
    if (accountType === 'seller') return '/seller';
    return '/dashboard';
  };

  const getDashboardLabel = () => {
    if (accountType === 'seller') {
      return language === 'sw' ? 'Dashibodi ya Muuzaji' : 'Seller Dashboard';
    }
    return language === 'sw' ? 'Dashibodi Yangu' : 'My Dashboard';
  };

  const getDashboardIcon = () => {
    return accountType === 'seller' ? Store : User;
  };

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/95 backdrop-blur-lg supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[hsl(250,70%,55%)] via-[hsl(175,80%,45%)] to-[hsl(250,70%,55%)] flex items-center justify-center shadow-lg shadow-[hsl(175,80%,45%)]/20">
              <MpalataSpider size={22} className="text-white" />
            </div>
            <span className="font-display text-xl font-semibold text-foreground hidden sm:block tracking-tight">
              <span className="bg-gradient-to-r from-[hsl(250,70%,65%)] to-[hsl(175,80%,50%)] bg-clip-text text-transparent font-bold">MPALATA</span><span className="text-[hsl(35,95%,55%)] font-bold">Go</span>
            </span>
          </Link>

          {/* Search Bar - Desktop */}
          <div className="hidden md:flex flex-1 max-w-xl mx-8">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder={t.nav.search}
                className="w-full pl-10 pr-4 h-10 bg-secondary/50 border-0 focus-visible:ring-1 focus-visible:ring-primary"
              />
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/categories">{t.nav.categories}</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/sellers">{t.nav.sellers}</Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/products">{t.nav.deals}</Link>
            </Button>
            <Button variant="default" size="sm" className="ml-2" asChild>
              <Link to="/seller/setup">
                <Briefcase className="h-4 w-4 mr-1" />
                {language === 'sw' ? 'Kuwa Muuzaji' : 'Become Seller'}
              </Link>
            </Button>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={toggleTheme} title={theme === 'dark' ? 'Light mode' : 'Dark mode'}>
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            <LanguageSwitcher />
            
            <Button variant="ghost" size="icon" className="hidden sm:flex">
              <Heart className="h-5 w-5" />
            </Button>
            
            <Button variant="ghost" size="icon" className="relative" asChild>
              <Link to="/cart">
                <ShoppingCart className="h-5 w-5" />
                {totalItems > 0 && (
                  <Badge 
                    variant="coral" 
                    className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-[10px]"
                  >
                    {totalItems}
                  </Badge>
                )}
              </Link>
            </Button>

            {/* Auth Section */}
            {!loading && (
              user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="relative">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src="" />
                        <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                          {getInitials(user.email)}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem className="text-sm text-muted-foreground">
                      {user.email}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {isAdmin && (
                      <>
                        <DropdownMenuItem asChild>
                          <Link to="/admin" className="cursor-pointer text-primary font-medium">
                            <Shield className="h-4 w-4 mr-2" />
                            {language === 'sw' ? 'Paneli ya Admin' : 'Admin Panel'}
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </>
                    )}
                    <DropdownMenuItem asChild>
                      <Link to={getDashboardLink()} className="cursor-pointer">
                        {(() => { const Icon = getDashboardIcon(); return <Icon className="h-4 w-4 mr-2" />; })()}
                        {getDashboardLabel()}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/messages" className="cursor-pointer">
                        <MessageCircle className="h-4 w-4 mr-2" />
                        {language === 'sw' ? 'Ujumbe' : 'Messages'}
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer text-destructive">
                      <LogOut className="h-4 w-4 mr-2" />
                      {language === 'sw' ? 'Ondoka' : 'Sign Out'}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <div className="hidden sm:flex items-center gap-2">
                  <Button variant="ghost" size="sm" asChild>
                    <Link to="/auth/login">{t.nav.login}</Link>
                  </Button>
                  <Button variant="default" size="sm" asChild>
                    <Link to="/auth/signup">{t.nav.signup}</Link>
                  </Button>
                </div>
              )
            )}

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Search */}
        <div className="md:hidden pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder={t.nav.search}
              className="w-full pl-10 pr-4 h-10 bg-secondary/50 border-0"
            />
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden border-t border-border py-4 animate-fade-in">
            <div className="flex flex-col gap-2">
              <Button variant="ghost" className="justify-start" asChild>
                <Link to="/categories">{t.nav.categories}</Link>
              </Button>
              <Button variant="ghost" className="justify-start" asChild>
                <Link to="/sellers">{t.nav.sellers}</Link>
              </Button>
              <Button variant="ghost" className="justify-start" asChild>
                <Link to="/products">{t.nav.deals}</Link>
              </Button>
              <Button variant="default" className="justify-start" asChild>
                <Link to="/seller/setup">
                  <Briefcase className="h-4 w-4 mr-2" />
                  {language === 'sw' ? 'Kuwa Muuzaji' : 'Become Seller'}</Link>
              </Button>
              {user ? (
                <>
                  <Button variant="ghost" className="justify-start" asChild>
                    <Link to={getDashboardLink()}>
                      {(() => { const Icon = getDashboardIcon(); return <Icon className="h-4 w-4 mr-2" />; })()}
                      {getDashboardLabel()}
                    </Link>
                  </Button>
                  <Button variant="ghost" className="justify-start" asChild>
                    <Link to="/messages">
                      <MessageCircle className="h-4 w-4 mr-2" />
                      {language === 'sw' ? 'Ujumbe' : 'Messages'}
                    </Link>
                  </Button>
                  <Button variant="ghost" className="justify-start text-destructive" onClick={handleSignOut}>
                    <LogOut className="h-4 w-4 mr-2" />
                    {language === 'sw' ? 'Ondoka' : 'Sign Out'}
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="ghost" className="justify-start" asChild>
                    <Link to="/auth/login">{t.nav.login}</Link>
                  </Button>
                  <Button variant="default" className="mt-2" asChild>
                    <Link to="/auth/signup">{t.nav.signup}</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};
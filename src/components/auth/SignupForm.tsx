import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ShoppingCart, Mail, Lock, ArrowRight, Eye, EyeOff, User, ShoppingBag, Store as StoreIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/lib/auth/AuthContext';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { authTranslations } from '@/lib/i18n/authTranslations';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const signupSchema = z.object({
  fullName: z.string().min(1).max(100),
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const SignupForm: React.FC = () => {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const { language } = useLanguage();
  const t = authTranslations[language].signup;
  const errors = authTranslations[language].errors;
  const success = authTranslations[language].success;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [accountType, setAccountType] = useState<'buyer' | 'seller'>('buyer');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const result = signupSchema.safeParse({ fullName, email, password, confirmPassword });
    if (!result.success) {
      const error = result.error.errors[0];
      if (error.path[0] === 'confirmPassword') {
        toast.error(t.passwordMismatch);
      } else if (error.path[0] === 'password') {
        toast.error(t.passwordTooShort);
      } else if (error.path[0] === 'email') {
        toast.error(errors.invalidEmail);
      }
      return;
    }

    setLoading(true);
    const { error } = await signUp(email, password, fullName, accountType, language);
    setLoading(false);

    if (error) {
      if (error.message.includes('already registered')) {
        toast.error(errors.userExists);
      } else {
        toast.error(errors.genericError);
      }
      return;
    }

    toast.success(success.accountCreated);
    navigate('/');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-marketplace-navy via-marketplace-slate to-marketplace-navy p-4">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>
      
      <div className="w-full max-w-md">
        <div className="bg-card rounded-2xl shadow-2xl border border-border p-8">
          {/* Logo */}
          <div className="flex justify-center mb-8">
            <Link to="/" className="flex items-center gap-2">
              <div className="h-12 w-12 rounded-xl coral-gradient flex items-center justify-center">
                <ShoppingCart className="h-7 w-7 text-primary-foreground" />
              </div>
              <span className="font-display text-2xl font-bold text-foreground">Cart4Univ</span>
            </Link>
          </div>

          {/* Header */}
          <div className="text-center mb-6">
            <h1 className="font-display text-2xl font-bold text-foreground mb-2">{t.title}</h1>
            <p className="text-muted-foreground">{t.subtitle}</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Account Type Selection */}
            <div className="space-y-2">
              <Label>{t.accountType}</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setAccountType('buyer')}
                  className={cn(
                    "flex flex-col items-center p-4 rounded-xl border-2 transition-all",
                    accountType === 'buyer' 
                      ? "border-primary bg-primary/5" 
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <ShoppingBag className={cn("h-6 w-6 mb-2", accountType === 'buyer' ? "text-primary" : "text-muted-foreground")} />
                  <span className={cn("font-medium text-sm", accountType === 'buyer' ? "text-primary" : "text-foreground")}>{t.buyer}</span>
                  <span className="text-xs text-muted-foreground mt-1">{t.buyerDesc}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAccountType('seller')}
                  className={cn(
                    "flex flex-col items-center p-4 rounded-xl border-2 transition-all",
                    accountType === 'seller' 
                      ? "border-primary bg-primary/5" 
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <StoreIcon className={cn("h-6 w-6 mb-2", accountType === 'seller' ? "text-primary" : "text-muted-foreground")} />
                  <span className={cn("font-medium text-sm", accountType === 'seller' ? "text-primary" : "text-foreground")}>{t.seller}</span>
                  <span className="text-xs text-muted-foreground mt-1">{t.sellerDesc}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fullName">{t.fullName}</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="fullName"
                  type="text"
                  placeholder={t.fullNamePlaceholder}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="pl-10"
                  required
                  maxLength={100}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">{t.email}</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder={t.emailPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  required
                  maxLength={255}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t.password}</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t.passwordPlaceholder}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10"
                  required
                  minLength={8}
                  maxLength={128}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">{t.confirmPassword}</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t.confirmPasswordPlaceholder}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-10"
                  required
                  minLength={8}
                  maxLength={128}
                />
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? t.signingUp : t.signUp}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </form>

          {/* Footer */}
          <div className="mt-6 text-center">
            <p className="text-muted-foreground">
              {t.hasAccount}{' '}
              <Link to="/auth/login" className="text-primary font-medium hover:underline">
                {t.signIn}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

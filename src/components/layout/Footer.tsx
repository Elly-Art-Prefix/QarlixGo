import { Link } from "react-router-dom";
import { Facebook, Twitter, Instagram, Linkedin } from "lucide-react";
import { MpalataSpider } from "@/components/icons/MpalataSpider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export const Footer = () => {
  const { t } = useLanguage();

  return (
    <footer className="bg-marketplace-navy text-primary-foreground/90">
      {/* Newsletter Section */}
      <div className="border-b border-primary-foreground/10">
        <div className="container mx-auto px-4 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <h3 className="font-display text-2xl font-semibold text-primary-foreground mb-2">
                {t.footer.newsletter}
              </h3>
              <p className="text-primary-foreground/70">
                {t.footer.newsletterDesc}
              </p>
            </div>
            <div className="flex w-full md:w-auto gap-2">
              <Input
                type="email"
                placeholder={t.footer.emailPlaceholder}
                className="bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground placeholder:text-primary-foreground/50 w-full md:w-72"
              />
              <Button variant="hero" className="shrink-0">
                {t.footer.subscribe}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-4 lg:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[hsl(250,70%,55%)] via-[hsl(175,80%,45%)] to-[hsl(250,70%,55%)] flex items-center justify-center shadow-lg shadow-[hsl(175,80%,45%)]/20">
                <MpalataSpider size={26} className="text-white" />
              </div>
              <span className="font-display text-xl font-semibold tracking-tight">
                <span className="bg-gradient-to-r from-[hsl(250,70%,65%)] to-[hsl(175,80%,50%)] bg-clip-text text-transparent font-bold">MPALATA</span><span className="text-[hsl(35,95%,55%)] font-bold">Go</span>
              </span>
            </Link>
            <p className="text-primary-foreground/60 text-sm mb-4">
              {t.footer.description}
            </p>
            <div className="flex gap-3">
              <Button variant="ghost" size="icon" className="h-9 w-9 hover:bg-primary-foreground/10">
                <Facebook className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-9 w-9 hover:bg-primary-foreground/10">
                <Twitter className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-9 w-9 hover:bg-primary-foreground/10">
                <Instagram className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-9 w-9 hover:bg-primary-foreground/10">
                <Linkedin className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Marketplace */}
          <div>
            <h4 className="font-semibold text-primary-foreground mb-4">{t.footer.marketplace}</h4>
            <ul className="space-y-3 text-sm">
              <li><Link to="/products" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">{t.footer.browseProducts}</Link></li>
              <li><Link to="/categories" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">{t.footer.categories}</Link></li>
              <li><Link to="/sellers" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">{t.footer.topSellers}</Link></li>
              <li><Link to="/deals" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">{t.footer.deals}</Link></li>
            </ul>
          </div>

          {/* For Sellers */}
          <div>
            <h4 className="font-semibold text-primary-foreground mb-4">{t.footer.forSellers}</h4>
            <ul className="space-y-3 text-sm">
              <li><Link to="/sell" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">{t.footer.startSelling}</Link></li>
              <li><Link to="/seller-dashboard" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">{t.footer.sellerDashboard}</Link></li>
              <li><Link to="/pricing" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">{t.footer.pricing}</Link></li>
              <li><Link to="/seller-guide" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">{t.footer.sellerGuide}</Link></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="font-semibold text-primary-foreground mb-4">{t.footer.support}</h4>
            <ul className="space-y-3 text-sm">
              <li><Link to="/help" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">{t.footer.helpCenter}</Link></li>
              <li><Link to="/contact" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">{t.footer.contactUs}</Link></li>
              <li><Link to="/shipping" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">{t.footer.shipping}</Link></li>
              <li><Link to="/returns" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">{t.footer.returns}</Link></li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-primary-foreground/10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-primary-foreground/50">
            <p>© 2025 MpalataGo. All Rights Reserved | <a href="https://apx-tech.com" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">APX-Tech Links</a></p>
            <div className="flex gap-6">
              <Link to="/privacy" className="hover:text-primary-foreground transition-colors">{t.footer.privacy}</Link>
              <Link to="/terms" className="hover:text-primary-foreground transition-colors">{t.footer.terms}</Link>
              <Link to="/cookies" className="hover:text-primary-foreground transition-colors">{t.footer.cookies}</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
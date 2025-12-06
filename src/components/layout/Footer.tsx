import { Link } from "react-router-dom";
import { Store, Facebook, Twitter, Instagram, Linkedin, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Footer = () => {
  return (
    <footer className="bg-marketplace-navy text-primary-foreground/90">
      {/* Newsletter Section */}
      <div className="border-b border-primary-foreground/10">
        <div className="container mx-auto px-4 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <h3 className="font-display text-2xl font-semibold text-primary-foreground mb-2">
                Stay in the loop
              </h3>
              <p className="text-primary-foreground/70">
                Get the latest deals, new sellers, and marketplace updates.
              </p>
            </div>
            <div className="flex w-full md:w-auto gap-2">
              <Input
                type="email"
                placeholder="Enter your email"
                className="bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground placeholder:text-primary-foreground/50 w-full md:w-72"
              />
              <Button variant="hero" className="shrink-0">
                Subscribe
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
              <div className="h-10 w-10 rounded-xl coral-gradient flex items-center justify-center">
                <Store className="h-6 w-6 text-primary-foreground" />
              </div>
              <span className="font-display text-xl font-semibold text-primary-foreground">
                MarketHub
              </span>
            </Link>
            <p className="text-primary-foreground/60 text-sm mb-4">
              The trusted marketplace connecting buyers with quality sellers worldwide.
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

          {/* Shop */}
          <div>
            <h4 className="font-semibold text-primary-foreground mb-4">Shop</h4>
            <ul className="space-y-3 text-sm">
              <li><Link to="/categories" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">Categories</Link></li>
              <li><Link to="/deals" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">Deals</Link></li>
              <li><Link to="/new" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">New Arrivals</Link></li>
              <li><Link to="/bestsellers" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">Best Sellers</Link></li>
            </ul>
          </div>

          {/* Sell */}
          <div>
            <h4 className="font-semibold text-primary-foreground mb-4">Sell</h4>
            <ul className="space-y-3 text-sm">
              <li><Link to="/sell" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">Start Selling</Link></li>
              <li><Link to="/seller-guide" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">Seller Guide</Link></li>
              <li><Link to="/pricing" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">Pricing</Link></li>
              <li><Link to="/seller-tools" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">Seller Tools</Link></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="font-semibold text-primary-foreground mb-4">Support</h4>
            <ul className="space-y-3 text-sm">
              <li><Link to="/help" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">Help Center</Link></li>
              <li><Link to="/contact" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">Contact Us</Link></li>
              <li><Link to="/returns" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">Returns</Link></li>
              <li><Link to="/shipping" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">Shipping Info</Link></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-semibold text-primary-foreground mb-4">Company</h4>
            <ul className="space-y-3 text-sm">
              <li><Link to="/about" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">About Us</Link></li>
              <li><Link to="/careers" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">Careers</Link></li>
              <li><Link to="/press" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">Press</Link></li>
              <li><Link to="/blog" className="text-primary-foreground/60 hover:text-primary-foreground transition-colors">Blog</Link></li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-primary-foreground/10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-primary-foreground/50">
            <p>© 2024 MarketHub. All rights reserved.</p>
            <div className="flex gap-6">
              <Link to="/privacy" className="hover:text-primary-foreground transition-colors">Privacy Policy</Link>
              <Link to="/terms" className="hover:text-primary-foreground transition-colors">Terms of Service</Link>
              <Link to="/cookies" className="hover:text-primary-foreground transition-colors">Cookie Policy</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

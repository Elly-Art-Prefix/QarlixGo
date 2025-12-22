import { ArrowRight, ShieldCheck, Truck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export const HeroSection = () => {
  const { t } = useLanguage();

  return (
    <section className="relative hero-gradient overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 25px 25px, white 2px, transparent 0)`,
          backgroundSize: '50px 50px'
        }} />
      </div>
      
      {/* Floating Elements */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-marketplace-coral/10 rounded-full blur-3xl animate-float" />
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-marketplace-teal/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />

      <div className="container mx-auto px-4 py-20 lg:py-32 relative">
        <div className="max-w-4xl mx-auto text-center">
          <Badge variant="outline" className="mb-6 border-primary-foreground/20 text-primary-foreground/80 bg-primary-foreground/5 backdrop-blur-sm animate-fade-up">
            🇹🇿 {t.hero.badge}
          </Badge>
          
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold text-primary-foreground mb-6 leading-tight animate-fade-up stagger-1">
            {t.hero.title}{" "}
            <span className="text-gradient">{t.hero.titleHighlight}</span>
          </h1>
          
          <p className="text-lg sm:text-xl text-primary-foreground/70 mb-8 max-w-2xl mx-auto animate-fade-up stagger-2">
            {t.hero.subtitle}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12 animate-fade-up stagger-3">
            <Button variant="hero" size="xl" className="group" asChild>
              <Link to="/products">
                {t.hero.shopNow}
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
          </div>

          {/* Trust Badges */}
          <div className="flex flex-wrap justify-center gap-6 lg:gap-10 animate-fade-up stagger-4">
            <div className="flex items-center gap-2 text-primary-foreground/60">
              <ShieldCheck className="h-5 w-5 text-marketplace-teal" />
              <span className="text-sm">Ulinzi wa Mnunuzi</span>
            </div>
            <div className="flex items-center gap-2 text-primary-foreground/60">
              <Truck className="h-5 w-5 text-marketplace-teal" />
              <span className="text-sm">Usafirishaji wa Haraka</span>
            </div>
            <div className="flex items-center gap-2 text-primary-foreground/60">
              <RefreshCw className="h-5 w-5 text-marketplace-teal" />
              <span className="text-sm">Urudishaji Rahisi</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Gradient Fade */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
};
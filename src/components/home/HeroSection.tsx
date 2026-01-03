import { ArrowRight, ShieldCheck, Truck, RefreshCw, Sparkles, Bot, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import heroBackground from "@/assets/hero-background.jpg";

export const HeroSection = () => {
  const { t, language } = useLanguage();

  return (
    <section className="relative min-h-[90vh] lg:min-h-screen overflow-hidden flex items-center">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${heroBackground})` }}
      />
      
      {/* Reduced opacity overlay for better background visibility */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/30 to-black/50" />
      
      {/* Glassmorphic floating elements */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-primary/30 rounded-full blur-3xl animate-float" />
      <div className="absolute bottom-32 right-10 w-96 h-96 bg-marketplace-teal/25 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
      <div className="absolute top-1/3 right-1/4 w-48 h-48 bg-marketplace-warning/20 rounded-full blur-2xl animate-float" style={{ animationDelay: '4s' }} />

      <div className="container mx-auto px-4 py-24 lg:py-32 relative z-10">
        <div className="max-w-5xl mx-auto text-center">
          {/* Alph4 AI Branding Badge */}
          <Badge 
            variant="outline" 
            className="mb-4 px-4 py-1.5 text-sm border-primary/40 text-primary bg-primary/10 backdrop-blur-md shadow-lg animate-fade-up font-mono"
          >
            <Bot className="h-3.5 w-3.5 mr-2" />
            Powered by Alph4 AI
          </Badge>

          {/* Main Badge */}
          <Badge 
            variant="outline" 
            className="mb-8 px-6 py-2 text-base border-white/20 text-white bg-white/5 backdrop-blur-md shadow-lg animate-fade-up stagger-1"
          >
            <Sparkles className="h-4 w-4 mr-2 text-marketplace-warning" />
            🇹🇿 {language === 'sw' ? 'Soko la Mtaa na Chuo' : 'Street & Campus Marketplace'}
          </Badge>
          
          {/* Main Heading with Tech Feel */}
          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl xl:text-8xl font-bold text-white mb-8 leading-tight animate-fade-up stagger-2 drop-shadow-2xl tracking-tight">
            {language === 'sw' ? 'Nunua na Uza' : 'Buy & Sell'}{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-marketplace-teal to-primary">
              {language === 'sw' ? 'Kila Mahali' : 'Everywhere'}
            </span>
          </h1>
          
          {/* Glassmorphic Description Card - Reduced opacity */}
          <div className="backdrop-blur-lg bg-white/5 border border-white/10 rounded-3xl p-6 lg:p-8 mb-10 max-w-3xl mx-auto shadow-2xl animate-fade-up stagger-3">
            <p className="text-lg sm:text-xl lg:text-2xl text-white/80 leading-relaxed">
              {language === 'sw' 
                ? 'Ungana na wanunuzi na wauzaji kutoka mtaani hadi chuoni. Kutoka vitabu hadi vifaa vya kielektroniki, mitindo hadi chakula - pata kila unachohitaji mahali pamoja.' 
                : 'Connect with buyers and sellers from streets to campuses. From books to electronics, fashion to food - find everything you need in one place.'}
            </p>
          </div>

          {/* AI Smart Feature Highlight */}
          <div className="flex justify-center mb-8 animate-fade-up stagger-3">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/20 backdrop-blur-md border border-primary/30">
              <Zap className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-white font-mono">
                {language === 'sw' ? 'Alph4 anakusaidia kupata bidhaa bora' : 'Alph4 helps you find the best deals'}
              </span>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-14 animate-fade-up stagger-4">
            <Button 
              size="lg" 
              className="group text-lg px-8 py-6 bg-primary hover:bg-primary/90 text-white shadow-xl shadow-primary/30 backdrop-blur-sm font-semibold" 
              asChild
            >
              <Link to="/products">
                {t.hero.shopNow}
                <ArrowRight className="h-5 w-5 ml-2 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              className="text-lg px-8 py-6 bg-white/5 border-white/20 text-white hover:bg-white/10 backdrop-blur-md shadow-xl font-semibold" 
              asChild
            >
              <Link to="/sellers">
                {language === 'sw' ? 'Kuwa Muuzaji' : 'Become a Seller'}
              </Link>
            </Button>
          </div>

          {/* Glassmorphic Trust Badges */}
          <div className="flex flex-wrap justify-center gap-4 lg:gap-6 animate-fade-up stagger-5">
            <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 shadow-lg">
              <div className="p-2 rounded-xl bg-primary/20">
                <ShieldCheck className="h-5 w-5 text-primary" />
              </div>
              <span className="text-sm font-medium text-white">
                {language === 'sw' ? 'Ulinzi wa Mnunuzi' : 'Buyer Protection'}
              </span>
            </div>
            <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 shadow-lg">
              <div className="p-2 rounded-xl bg-marketplace-teal/20">
                <Truck className="h-5 w-5 text-marketplace-teal" />
              </div>
              <span className="text-sm font-medium text-white">
                {language === 'sw' ? 'Usafirishaji wa Haraka' : 'Fast Delivery'}
              </span>
            </div>
            <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 shadow-lg">
              <div className="p-2 rounded-xl bg-marketplace-warning/20">
                <RefreshCw className="h-5 w-5 text-marketplace-warning" />
              </div>
              <span className="text-sm font-medium text-white">
                {language === 'sw' ? 'Urudishaji Rahisi' : 'Easy Returns'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Gradient Fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background via-background/50 to-transparent" />
    </section>
  );
};

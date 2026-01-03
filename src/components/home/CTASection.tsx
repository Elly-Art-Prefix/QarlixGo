import { ArrowRight, Rocket, TrendingUp, Shield, Bot, Mic, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useLanguage } from "@/lib/i18n/LanguageContext";

export const CTASection = () => {
  const { t, language } = useLanguage();

  const benefits = [
    { icon: Rocket, text: t.cta.features.setup },
    { icon: TrendingUp, text: t.cta.features.noFees },
    { icon: Shield, text: t.cta.features.support },
  ];

  return (
    <section className="py-16 lg:py-24 bg-secondary/20 relative overflow-hidden">
      {/* Glassmorphic background elements */}
      <div className="absolute top-20 left-10 w-64 h-64 bg-primary/10 rounded-full blur-3xl" />
      <div className="absolute bottom-20 right-10 w-72 h-72 bg-marketplace-teal/10 rounded-full blur-3xl" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="relative overflow-hidden rounded-3xl hero-gradient p-8 lg:p-16 backdrop-blur-xl border border-white/10">
          {/* Background Pattern */}
          <div className="absolute inset-0 opacity-5">
            <div className="absolute inset-0" style={{
              backgroundImage: `radial-gradient(circle at 25px 25px, white 2px, transparent 0)`,
              backgroundSize: '50px 50px'
            }} />
          </div>

          {/* Floating Elements */}
          <div className="absolute top-10 right-10 w-64 h-64 bg-marketplace-coral/20 rounded-full blur-3xl" />
          <div className="absolute bottom-10 left-10 w-48 h-48 bg-marketplace-teal/20 rounded-full blur-3xl" />

          <div className="relative max-w-3xl mx-auto text-center">
            {/* MpalataGo Brand Badge */}
            <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 mb-4">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-primary to-marketplace-teal flex items-center justify-center">
                <span className="font-mono font-bold text-xs text-white">M</span>
              </div>
              <span className="text-sm font-semibold text-white">
                <span className="text-primary">Mpalata</span><span className="text-marketplace-teal">Go</span>
              </span>
            </div>

            {/* Alph4 AI Feature */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 mb-6 ml-2">
              <Bot className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-white font-mono">
                {language === 'sw' ? 'Alph4 AI inakusaidia kuuza' : 'Alph4 AI helps you sell'}
              </span>
            </div>

            <h2 className="font-display text-3xl lg:text-5xl font-bold text-primary-foreground mb-6 tracking-tight">
              {t.cta.title}
            </h2>
            <p className="text-lg text-primary-foreground/70 mb-8 max-w-2xl mx-auto">
              {t.cta.subtitle}
            </p>

            <div className="flex flex-wrap justify-center gap-4 lg:gap-8 mb-10">
              {benefits.map((benefit) => {
                const Icon = benefit.icon;
                return (
                  <div key={benefit.text} className="flex items-center gap-2 text-primary-foreground/80 backdrop-blur-sm bg-white/5 px-4 py-2 rounded-full border border-white/10">
                    <Icon className="h-5 w-5 text-marketplace-coral" />
                    <span className="text-sm lg:text-base">{benefit.text}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button variant="hero" size="xl" className="group backdrop-blur-sm" asChild>
                <Link to="/seller/setup">
                  {t.cta.startSelling}
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button variant="hero-outline" size="xl" className="backdrop-blur-sm" asChild>
                <Link to="/sellers">
                  {t.cta.learnMore}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
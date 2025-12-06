import { ArrowRight, Rocket, TrendingUp, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const benefits = [
  { icon: Rocket, text: "Launch your store in minutes" },
  { icon: TrendingUp, text: "Reach millions of buyers" },
  { icon: Shield, text: "Secure payments & payouts" },
];

export const CTASection = () => {
  return (
    <section className="py-16 lg:py-24 bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="relative overflow-hidden rounded-3xl hero-gradient p-8 lg:p-16">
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
            <h2 className="font-display text-3xl lg:text-5xl font-bold text-primary-foreground mb-6">
              Ready to Start Selling?
            </h2>
            <p className="text-lg text-primary-foreground/70 mb-8 max-w-2xl mx-auto">
              Join thousands of successful sellers on MarketHub. 
              Set up your store, list your products, and start earning today.
            </p>

            <div className="flex flex-wrap justify-center gap-4 lg:gap-8 mb-10">
              {benefits.map((benefit) => {
                const Icon = benefit.icon;
                return (
                  <div key={benefit.text} className="flex items-center gap-2 text-primary-foreground/80">
                    <Icon className="h-5 w-5 text-marketplace-coral" />
                    <span className="text-sm lg:text-base">{benefit.text}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button variant="hero" size="xl" className="group" asChild>
                <Link to="/sell">
                  Create Your Store
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button variant="hero-outline" size="xl" asChild>
                <Link to="/seller-guide">
                  Learn More
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

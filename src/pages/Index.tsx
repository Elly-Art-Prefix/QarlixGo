import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { CategoriesSection } from "@/components/home/CategoriesSection";
import { PromotedListingsCarousel } from "@/components/home/PromotedListingsCarousel";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { SellerSpotlight } from "@/components/home/SellerSpotlight";
import { StatsSection } from "@/components/home/StatsSection";
import { CTASection } from "@/components/home/CTASection";
import BuyerChatbot from "@/components/chat/BuyerChatbot";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <HeroSection />
        <CategoriesSection />
        <PromotedListingsCarousel />
        <FeaturedProducts />
        <SellerSpotlight />
        <StatsSection />
        <CTASection />
      </main>
      <Footer />
      <BuyerChatbot />
    </div>
  );
};

export default Index;

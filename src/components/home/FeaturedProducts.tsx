import { Link } from "react-router-dom";
import { Heart, Star, ShoppingCart, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const products = [
  {
    id: 1,
    name: "Handcrafted Leather Messenger Bag",
    seller: "Artisan Goods Co.",
    price: 129.99,
    originalPrice: 169.99,
    rating: 4.8,
    reviews: 234,
    image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400&h=400&fit=crop",
    badge: "Best Seller",
  },
  {
    id: 2,
    name: "Organic Bamboo Sheet Set - Queen",
    seller: "EcoHome Living",
    price: 89.00,
    rating: 4.9,
    reviews: 567,
    image: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=400&h=400&fit=crop",
    badge: "Eco-Friendly",
  },
  {
    id: 3,
    name: "Wireless Noise-Cancelling Headphones",
    seller: "TechVault Pro",
    price: 199.99,
    originalPrice: 249.99,
    rating: 4.7,
    reviews: 891,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop",
    badge: "20% Off",
  },
  {
    id: 4,
    name: "Ceramic Pour-Over Coffee Set",
    seller: "Morning Brew Studios",
    price: 54.99,
    rating: 4.9,
    reviews: 123,
    image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=400&fit=crop",
  },
  {
    id: 5,
    name: "Vintage Botanical Print Collection",
    seller: "Art & Soul Gallery",
    price: 78.00,
    rating: 4.6,
    reviews: 89,
    image: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=400&h=400&fit=crop",
    badge: "New",
  },
  {
    id: 6,
    name: "Smart Fitness Tracker Watch",
    seller: "FitLife Tech",
    price: 149.99,
    originalPrice: 179.99,
    rating: 4.5,
    reviews: 445,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop",
  },
  {
    id: 7,
    name: "Handwoven Macramé Wall Hanging",
    seller: "Boho Crafts Studio",
    price: 65.00,
    rating: 4.8,
    reviews: 167,
    image: "https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=400&h=400&fit=crop",
  },
  {
    id: 8,
    name: "Premium Japanese Kitchen Knife",
    seller: "Chef's Arsenal",
    price: 189.00,
    rating: 4.9,
    reviews: 312,
    image: "https://images.unsplash.com/photo-1593618998160-e34014e67546?w=400&h=400&fit=crop",
    badge: "Top Rated",
  },
];

export const FeaturedProducts = () => {
  return (
    <section className="py-16 lg:py-24 bg-secondary/30">
      <div className="container mx-auto px-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-12">
          <div>
            <h2 className="font-display text-3xl lg:text-4xl font-bold text-foreground mb-2">
              Featured Products
            </h2>
            <p className="text-muted-foreground">
              Handpicked selections from our top-rated sellers
            </p>
          </div>
          <Button variant="outline" className="group" asChild>
            <Link to="/products">
              View All Products
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          {products.map((product, index) => (
            <Link
              key={product.id}
              to={`/product/${product.id}`}
              className="group bg-card rounded-2xl border border-border overflow-hidden hover-lift animate-fade-up"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              {/* Image Container */}
              <div className="relative aspect-square overflow-hidden bg-secondary/50">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                {product.badge && (
                  <Badge 
                    variant={product.badge.includes("Off") ? "coral" : product.badge === "New" ? "teal" : "secondary"}
                    className="absolute top-3 left-3"
                  >
                    {product.badge}
                  </Badge>
                )}
                <button className="absolute top-3 right-3 p-2 rounded-full bg-background/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background">
                  <Heart className="h-4 w-4 text-foreground" />
                </button>
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button size="sm" variant="hero" className="w-full">
                    <ShoppingCart className="h-4 w-4 mr-1" />
                    Add to Cart
                  </Button>
                </div>
              </div>

              {/* Content */}
              <div className="p-4">
                <p className="text-xs text-muted-foreground mb-1">{product.seller}</p>
                <h3 className="font-medium text-foreground text-sm lg:text-base mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                  {product.name}
                </h3>
                <div className="flex items-center gap-1 mb-2">
                  <Star className="h-3.5 w-3.5 fill-marketplace-amber text-marketplace-amber" />
                  <span className="text-sm font-medium text-foreground">{product.rating}</span>
                  <span className="text-xs text-muted-foreground">({product.reviews})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-foreground">${product.price.toFixed(2)}</span>
                  {product.originalPrice && (
                    <span className="text-sm text-muted-foreground line-through">
                      ${product.originalPrice.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

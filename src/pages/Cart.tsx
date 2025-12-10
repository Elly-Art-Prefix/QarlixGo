import { Link } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useCart } from '@/lib/cart/CartContext';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import BuyerChatbot from '@/components/chat/BuyerChatbot';

const Cart = () => {
  const { items, removeItem, updateQuantity, totalItems, totalPrice, clearCart } = useCart();
  const { language } = useLanguage();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-TZ', {
      style: 'currency',
      currency: 'TZS',
      minimumFractionDigits: 0,
    }).format(price);
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto px-4 py-16">
          <div className="max-w-md mx-auto text-center">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-muted flex items-center justify-center">
              <ShoppingBag className="w-12 h-12 text-muted-foreground" />
            </div>
            <h1 className="text-2xl font-display font-bold mb-2">
              {language === 'sw' ? 'Kikapu Chako ni Tupu' : 'Your Cart is Empty'}
            </h1>
            <p className="text-muted-foreground mb-6">
              {language === 'sw'
                ? 'Ongeza bidhaa kwenye kikapu chako kuendelea kununua.'
                : 'Add products to your cart to continue shopping.'}
            </p>
            <Button asChild>
              <Link to="/products">
                {language === 'sw' ? 'Endelea Kununua' : 'Continue Shopping'}
              </Link>
            </Button>
          </div>
        </main>
        <Footer />
        <BuyerChatbot />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-display font-bold">
            {language === 'sw' ? 'Kikapu Chako' : 'Your Cart'}
            <span className="ml-2 text-lg font-normal text-muted-foreground">
              ({totalItems} {language === 'sw' ? 'bidhaa' : 'items'})
            </span>
          </h1>
          <Button variant="ghost" size="sm" onClick={clearCart} className="text-destructive hover:text-destructive">
            <Trash2 className="w-4 h-4 mr-2" />
            {language === 'sw' ? 'Futa Zote' : 'Clear All'}
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <Card key={item.productId} className="p-4">
                <div className="flex gap-4">
                  {/* Product Image */}
                  <div className="w-24 h-24 rounded-lg bg-muted flex-shrink-0 overflow-hidden">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.productName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ShoppingBag className="w-8 h-8 text-muted-foreground" />
                      </div>
                    )}
                  </div>

                  {/* Product Details */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground truncate">
                      {item.productName}
                    </h3>
                    {item.sellerName && (
                      <p className="text-sm text-muted-foreground">
                        {language === 'sw' ? 'Muuzaji:' : 'Seller:'} {item.sellerName}
                      </p>
                    )}
                    <p className="text-lg font-bold text-primary mt-1">
                      {formatPrice(item.price)}
                    </p>
                  </div>

                  {/* Quantity & Actions */}
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <span className="w-8 text-center font-medium">{item.quantity}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => removeItem(item.productId)}
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      {language === 'sw' ? 'Ondoa' : 'Remove'}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card className="p-6 sticky top-24">
              <h2 className="text-xl font-display font-bold mb-4">
                {language === 'sw' ? 'Muhtasari wa Agizo' : 'Order Summary'}
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {language === 'sw' ? 'Jumla Ndogo' : 'Subtotal'}
                  </span>
                  <span>{formatPrice(totalPrice)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {language === 'sw' ? 'Usafirishaji' : 'Shipping'}
                  </span>
                  <span className="text-primary">
                    {language === 'sw' ? 'Itahesabiwa' : 'Calculated at checkout'}
                  </span>
                </div>
              </div>

              <Separator className="my-4" />

              <div className="flex justify-between text-lg font-bold mb-6">
                <span>{language === 'sw' ? 'Jumla' : 'Total'}</span>
                <span className="text-primary">{formatPrice(totalPrice)}</span>
              </div>

              <Button className="w-full" size="lg" asChild>
                <Link to="/checkout">
                  {language === 'sw' ? 'Endelea na Malipo' : 'Proceed to Checkout'}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>

              <Button variant="outline" className="w-full mt-3" asChild>
                <Link to="/products">
                  {language === 'sw' ? 'Endelea Kununua' : 'Continue Shopping'}
                </Link>
              </Button>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
      <BuyerChatbot />
    </div>
  );
};

export default Cart;

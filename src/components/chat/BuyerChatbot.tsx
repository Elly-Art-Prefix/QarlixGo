import { useState, useRef, useEffect, useCallback } from 'react';
import { MessageCircle, X, Send, Loader2, ShoppingCart, Package, Search, Bot, Check, Image, Camera, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useAuth } from '@/lib/auth/AuthContext';
import { useCart } from '@/lib/cart/CartContext';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { Alph4VoiceCall } from './Alph4VoiceCall';

interface CartAction {
  action: 'add_to_cart';
  productId: string;
  sellerId: string;
  quantity: number;
  productName: string;
  price: number;
  image?: string;
  shopName?: string;
}

interface ProductCard {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  image?: string;
  shopName: string;
  shopSlug?: string;
  rating?: number;
  reviews?: number;
  sellerId: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  imageUrl?: string;
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/buyer-assistant`;

// Component to render a product card
const ChatProductCard = ({ product, onAddToCart }: { product: ProductCard; onAddToCart: (product: ProductCard) => void }) => {
  const { language, formatCurrency } = useLanguage();
  
  return (
    <div className="bg-background border border-border rounded-lg p-3 my-2 max-w-[260px]">
      {product.image && (
        <Link to={`/products/${product.id}`}>
          <img 
            src={product.image} 
            alt={product.name} 
            className="w-full h-32 object-cover rounded-md mb-2 hover:opacity-90 transition-opacity"
          />
        </Link>
      )}
      <Link to={`/products/${product.id}`} className="hover:text-primary transition-colors">
        <h4 className="font-medium text-sm line-clamp-2">{product.name}</h4>
      </Link>
      <Link to={`/store/${product.shopSlug}`} className="text-xs text-muted-foreground hover:text-primary transition-colors">
        {product.shopName}
      </Link>
      <div className="flex items-center gap-2 mt-1">
        <span className="font-bold text-primary text-sm">{formatCurrency(product.price)}</span>
        {product.originalPrice && product.originalPrice > product.price && (
          <span className="text-xs text-muted-foreground line-through">{formatCurrency(product.originalPrice)}</span>
        )}
      </div>
      {product.rating !== undefined && (
        <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
          <span className="text-marketplace-amber">★</span>
          <span>{product.rating.toFixed(1)}</span>
          {product.reviews !== undefined && <span>({product.reviews})</span>}
        </div>
      )}
      <Button 
        size="sm" 
        className="w-full mt-2"
        onClick={() => onAddToCart(product)}
      >
        <ShoppingCart className="w-3 h-3 mr-1" />
        {language === 'sw' ? 'Ongeza' : 'Add to Cart'}
      </Button>
    </div>
  );
};

// Parse message content to extract product cards and text
const parseMessageContent = (content: string): { text: string; products: ProductCard[] } => {
  const products: ProductCard[] = [];
  let text = content;
  
  // Extract product cards
  const cardRegex = /\[PRODUCT_CARD\]\s*([\s\S]*?)\s*\[\/PRODUCT_CARD\]/g;
  let match;
  
  while ((match = cardRegex.exec(content)) !== null) {
    try {
      const productData = JSON.parse(match[1].trim());
      products.push(productData);
      text = text.replace(match[0], '');
    } catch (e) {
      console.error('Failed to parse product card:', e);
    }
  }
  
  return { text: text.trim(), products };
};

const BuyerChatbot = () => {
  const { language, formatCurrency } = useLanguage();
  const { user } = useAuth();
  const { addItem } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [isVoiceCallOpen, setIsVoiceCallOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddToCartFromCard = useCallback((product: ProductCard) => {
    addItem({
      productId: product.id,
      productName: product.name,
      price: product.price,
      quantity: 1,
      image: product.image,
      sellerId: product.sellerId,
      sellerName: product.shopName,
    });
    
    toast.success(
      language === 'sw' 
        ? `${product.name} imeongezwa kwenye kikapu!`
        : `${product.name} added to cart!`,
      { icon: <Check className="w-4 h-4" />, duration: 3000 }
    );
  }, [language, addItem]);

  // Parse cart action from AI response and handle it
  const handleCartAction = useCallback((content: string): string => {
    // Look for JSON action block in the response
    const jsonMatch = content.match(/\{[\s\S]*?"action"\s*:\s*"add_to_cart"[\s\S]*?\}/);
    
    if (jsonMatch) {
      try {
        const action: CartAction = JSON.parse(jsonMatch[0]);
        
        if (action.action === 'add_to_cart' && action.productName) {
          // Actually add to cart using CartContext with full details
          addItem({
            productId: action.productId,
            productName: action.productName,
            price: action.price || 0,
            quantity: action.quantity || 1,
            image: action.image,
            sellerId: action.sellerId,
            sellerName: action.shopName,
          });
          
          // Show success toast for cart action
          toast.success(
            language === 'sw' 
              ? `${action.productName} (${action.quantity}) imeongezwa kwenye kikapu!`
              : `${action.productName} (${action.quantity}) added to cart!`,
            { icon: <Check className="w-4 h-4" />, duration: 3000 }
          );
          
          // Remove the JSON from the displayed message
          const cleanedContent = content
            .replace(jsonMatch[0], '')
            .trim();
          
          const confirmationMsg = language === 'sw'
            ? `✅ Nimeongeza ${action.productName} (${action.quantity}) kwenye kikapu chako!`
            : `✅ Added ${action.productName} (${action.quantity}) to your cart!`;
          
          return cleanedContent ? `${cleanedContent}\n\n${confirmationMsg}` : confirmationMsg;
        }
      } catch (e) {
        console.log('Failed to parse cart action:', e);
      }
    }
    
    return content;
  }, [language, addItem]);

  // Handle image upload for visual search
  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      toast.error(language === 'sw' ? 'Tafadhali pakia picha tu' : 'Please upload an image file');
      return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
      toast.error(language === 'sw' ? 'Picha ni kubwa sana (max 5MB)' : 'Image too large (max 5MB)');
      return;
    }
    
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImage(reader.result as string);
      setInput(language === 'sw' ? 'Tafuta bidhaa zinazofanana na picha hii' : 'Find products similar to this image');
    };
    reader.readAsDataURL(file);
  }, [language]);

  const clearSelectedImage = useCallback(() => {
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const welcomeMessage: Message = {
        id: 'welcome',
        role: 'assistant',
        content: language === 'sw' 
          ? 'Habari! 👋 Mimi ni Alpha, msaidizi wako wa AI kwenye MpalataGo. Ninaweza kukusaidia:\n\n🔍 Kutafuta bidhaa (mfano: "nipatie vitabu")\n📷 Tafuta kwa picha - pakia picha kupata bidhaa zinazofanana\n🛒 Kuongeza bidhaa kwenye kikapu\n📦 Kufuatilia maagizo yako\n📞 Pigia simu kwa mazungumzo ya sauti\n\nMpalataGo - Mtandao wenye akili unaokufika! Unahitaji msaada gani leo?'
          : "Hello! 👋 I'm Alpha, your AI assistant on MpalataGo. I can help you:\n\n🔍 Search products (e.g., \"looking for textbooks\")\n📷 Visual search - upload an image to find similar products\n🛒 Add items to your cart\n📦 Track your orders\n📞 Call for voice conversation\n\nMpalataGo - The intelligent network that delivers! What can I help you with today?",
        timestamp: new Date(),
      };
      setMessages([welcomeMessage]);
    }
  }, [isOpen, language]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const sendMessage = async () => {
    if ((!input.trim() && !selectedImage) || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim() || (language === 'sw' ? 'Tafuta bidhaa zinazofanana na picha hii' : 'Find products similar to this image'),
      timestamp: new Date(),
      imageUrl: selectedImage || undefined,
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    const currentImage = selectedImage;
    setInput('');
    clearSelectedImage();
    setIsLoading(true);

    let assistantContent = '';

    try {
      const response = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: messages.filter(m => m.id !== 'welcome').map(m => ({
            role: m.role,
            content: m.content,
          })).concat([{ role: 'user', content: currentInput.trim() || 'Find products similar to this image' }]),
          userId: user?.id,
          imageSearch: currentImage || undefined,
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          toast.error(language === 'sw' ? 'Subiri kidogo na jaribu tena' : 'Please wait a moment and try again');
          throw new Error('Rate limited');
        }
        throw new Error('Failed to get response');
      }

      if (!response.body) throw new Error('No response body');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const updateAssistant = (content: string) => {
        assistantContent = content;
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last?.role === 'assistant' && last.id !== 'welcome') {
            return prev.map((m, i) => 
              i === prev.length - 1 ? { ...m, content: assistantContent } : m
            );
          }
          return [...prev, {
            id: Date.now().toString(),
            role: 'assistant',
            content: assistantContent,
            timestamp: new Date(),
          }];
        });
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
          let line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);

          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              updateAssistant(assistantContent + content);
            }
          } catch {
            buffer = line + '\n' + buffer;
            break;
          }
        }
      }

      // Process any remaining buffer
      if (buffer.trim()) {
        for (let raw of buffer.split('\n')) {
          if (!raw || raw.startsWith(':') || !raw.startsWith('data: ')) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === '[DONE]') continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) updateAssistant(assistantContent + content);
          } catch { /* ignore */ }
        }
      }

      // After streaming is complete, process cart actions in the final message
      if (assistantContent) {
        const processedContent = handleCartAction(assistantContent);
        if (processedContent !== assistantContent) {
          updateAssistant(processedContent);
        }
      }

    } catch (error) {
      console.error('Chat error:', error);
      if (assistantContent === '') {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          role: 'assistant',
          content: language === 'sw' 
            ? 'Samahani, kuna tatizo. Tafadhali jaribu tena.'
            : 'Sorry, something went wrong. Please try again.',
          timestamp: new Date(),
        }]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const quickActions = [
    { icon: Search, label: language === 'sw' ? 'Tafuta bidhaa' : 'Search products', query: language === 'sw' ? 'Nataka kutafuta bidhaa' : 'I want to search for products' },
    { icon: Camera, label: language === 'sw' ? 'Tafuta kwa picha' : 'Visual search', action: () => fileInputRef.current?.click() },
    { icon: Package, label: language === 'sw' ? 'Fuatilia agizo' : 'Track order', query: language === 'sw' ? 'Agizo langu liko wapi?' : 'Where is my order?' },
  ];

  // Render message content with product cards
  const renderMessageContent = (content: string) => {
    const { text, products } = parseMessageContent(content);
    
    return (
      <>
        <p className="whitespace-pre-wrap">{text}</p>
        {products.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {products.map((product, idx) => (
              <ChatProductCard 
                key={`${product.id}-${idx}`} 
                product={product} 
                onAddToCart={handleAddToCartFromCard}
              />
            ))}
          </div>
        )}
      </>
    );
  };

  return (
    <>
      {/* Hidden file input for image upload */}
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/*"
        onChange={handleImageUpload}
      />

      {/* Voice Call Modal */}
      <Alph4VoiceCall 
        isOpen={isVoiceCallOpen} 
        onClose={() => setIsVoiceCallOpen(false)} 
      />

      {/* Floating Action Buttons */}
      <div className={cn(
        "fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3",
        (isOpen || isVoiceCallOpen) && "hidden"
      )}>
        {/* Menu bubbles */}
        {showMenu && (
          <>
            {/* Call button */}
            <button
              onClick={() => {
                setShowMenu(false);
                setIsVoiceCallOpen(true);
              }}
              className="w-12 h-12 rounded-full bg-green-500 text-white shadow-lg flex items-center justify-center transition-all hover:scale-110 hover:shadow-xl animate-in slide-in-from-bottom-3 duration-200"
              style={{ animationDelay: '0.1s' }}
              aria-label="Voice call"
            >
              <Phone className="w-5 h-5 animate-[shake_0.5s_ease-in-out_infinite]" />
            </button>

            {/* Chat button */}
            <button
              onClick={() => {
                setShowMenu(false);
                setIsOpen(true);
              }}
              className="w-12 h-12 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center transition-all hover:scale-110 hover:shadow-xl animate-in slide-in-from-bottom-3 duration-200"
              aria-label="Open chat"
            >
              <MessageCircle className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Main AI Button with Pulse Animation */}
        <button
          onClick={() => setShowMenu(!showMenu)}
          className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-marketplace-teal text-primary-foreground shadow-lg flex items-center justify-center transition-all hover:scale-105 hover:shadow-xl"
          aria-label="Alph4 AI"
        >
          <span className="absolute w-full h-full rounded-full bg-primary animate-ping opacity-30" />
          <span className="absolute w-full h-full rounded-full bg-primary animate-pulse opacity-20" style={{ animationDelay: '0.5s' }} />
          <span className="relative z-10 font-mono font-bold text-lg">α4</span>
        </button>
      </div>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[380px] h-[600px] max-h-[80vh] bg-card rounded-2xl shadow-2xl border border-border flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-300">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-primary to-marketplace-teal text-primary-foreground">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary-foreground/20 flex items-center justify-center backdrop-blur-sm">
                <span className="font-mono font-bold text-lg">α4</span>
              </div>
              <div>
                <h3 className="font-semibold">
                  <span className="font-mono">Alpha</span>
                  <span className="font-sans text-xs opacity-80 ml-2">• MpalataGo</span>
                </h3>
                <p className="text-xs opacity-80">
                  {language === 'sw' ? 'Mtandaoni sasa • ongea nami' : 'Online • chat with me'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* Voice call button in header */}
              <button
                onClick={() => {
                  setIsOpen(false);
                  setIsVoiceCallOpen(true);
                }}
                className="p-2 rounded-full hover:bg-primary-foreground/20 transition-colors"
                title={language === 'sw' ? 'Pigia simu' : 'Voice call'}
              >
                <Phone className="w-5 h-5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-full hover:bg-primary-foreground/20 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-4" ref={scrollRef}>
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex",
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] px-4 py-2.5 rounded-2xl text-sm",
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground rounded-br-md'
                        : 'bg-muted text-foreground rounded-bl-md'
                    )}
                  >
                    {/* Show uploaded image if present */}
                    {message.imageUrl && (
                      <img 
                        src={message.imageUrl} 
                        alt="Uploaded" 
                        className="w-full max-w-[200px] h-auto rounded-lg mb-2"
                      />
                    )}
                    {message.role === 'assistant' 
                      ? renderMessageContent(message.content)
                      : <p className="whitespace-pre-wrap">{message.content}</p>
                    }
                  </div>
                </div>
              ))}
              {isLoading && messages[messages.length - 1]?.role === 'user' && (
                <div className="flex justify-start">
                  <div className="bg-muted px-4 py-3 rounded-2xl rounded-bl-md">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      <span className="text-sm text-muted-foreground">
                        {language === 'sw' ? 'Inatafuta...' : 'Searching...'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Selected Image Preview */}
          {selectedImage && (
            <div className="px-4 py-2 border-t border-border">
              <div className="relative inline-block">
                <img 
                  src={selectedImage} 
                  alt="Selected" 
                  className="h-16 w-auto rounded-lg object-cover"
                />
                <button 
                  onClick={clearSelectedImage}
                  className="absolute -top-2 -right-2 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center text-xs"
                >
                  ×
                </button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {language === 'sw' ? 'Picha iliyochaguliwa kwa utafutaji' : 'Image selected for visual search'}
              </p>
            </div>
          )}

          {/* Quick Actions */}
          {messages.length <= 1 && (
            <div className="px-4 pb-2">
              <div className="flex flex-wrap gap-2">
                {quickActions.map((action, i) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={i}
                      onClick={() => {
                        if (action.action) {
                          action.action();
                        } else if (action.query) {
                          setInput(action.query);
                          setTimeout(() => sendMessage(), 100);
                        }
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-secondary hover:bg-secondary/80 text-secondary-foreground rounded-full text-xs transition-colors"
                    >
                      <Icon className="w-3 h-3" />
                      {action.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Input */}
          <div className="p-4 border-t border-border">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex gap-2"
            >
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                className="shrink-0"
                title={language === 'sw' ? 'Pakia picha' : 'Upload image'}
              >
                <Image className="w-4 h-4" />
              </Button>
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={language === 'sw' ? 'Andika au pakia picha...' : 'Type or upload image...'}
                className="flex-1"
                disabled={isLoading}
              />
              <Button type="submit" size="icon" disabled={(!input.trim() && !selectedImage) || isLoading}>
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default BuyerChatbot;
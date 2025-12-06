import { useState, useRef, useEffect, useCallback } from 'react';
import { MessageCircle, X, Send, Loader2, ShoppingCart, Package, Search, Bot, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useAuth } from '@/lib/auth/AuthContext';
import { useCart } from '@/lib/cart/CartContext';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface CartAction {
  action: 'add_to_cart';
  productId: string;
  quantity: number;
  productName: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/buyer-assistant`;

const BuyerChatbot = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const { addItem } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Parse cart action from AI response and handle it
  const handleCartAction = useCallback((content: string): string => {
    // Look for JSON action block in the response
    const jsonMatch = content.match(/\{[\s\S]*?"action"\s*:\s*"add_to_cart"[\s\S]*?\}/);
    
    if (jsonMatch) {
      try {
        const action: CartAction = JSON.parse(jsonMatch[0]);
        
        if (action.action === 'add_to_cart' && action.productName) {
          // Actually add to cart using CartContext
          addItem({
            productId: action.productId,
            productName: action.productName,
            price: 0, // Price will be fetched/updated when viewing cart
            quantity: action.quantity,
          });
          
          // Show success toast for cart action
          toast.success(
            language === 'sw' 
              ? `${action.productName} (${action.quantity}) imeongezwa kwenye kikapu!`
              : `${action.productName} (${action.quantity}) added to cart!`,
            {
              icon: <Check className="w-4 h-4" />,
              duration: 3000,
            }
          );
          
          // Remove the JSON from the displayed message and add a friendly confirmation
          const cleanedContent = content
            .replace(jsonMatch[0], '')
            .trim();
          
          const confirmationMsg = language === 'sw'
            ? `✅ Nimeongeza ${action.productName} (${action.quantity}) kwenye kikapu chako!`
            : `✅ Added ${action.productName} (${action.quantity}) to your cart!`;
          
          return cleanedContent ? `${cleanedContent}\n\n${confirmationMsg}` : confirmationMsg;
        }
      } catch (e) {
        // JSON parse failed, return original content
        console.log('Failed to parse cart action:', e);
      }
    }
    
    return content;
  }, [language, addItem]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      // Add welcome message
      const welcomeMessage: Message = {
        id: 'welcome',
        role: 'assistant',
        content: language === 'sw' 
          ? 'Habari! 👋 Mimi ni SokoTZ AI Assistant. Ninaweza kukusaidia kutafuta bidhaa, kuongeza kwenye kikapu, au kufuatilia maagizo yako. Unahitaji msaada gani leo?'
          : "Hello! 👋 I'm SokoTZ AI Assistant. I can help you find products, add items to your cart, or track your orders. What can I help you with today?",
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
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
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
          })).concat([{ role: 'user', content: input.trim() }]),
          userId: user?.id,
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
    { icon: Package, label: language === 'sw' ? 'Fuatilia agizo' : 'Track order', query: language === 'sw' ? 'Agizo langu liko wapi?' : 'Where is my order?' },
    { icon: ShoppingCart, label: language === 'sw' ? 'Msaada wa checkout' : 'Checkout help', query: language === 'sw' ? 'Nisaidie na checkout' : 'Help me with checkout' },
  ];

  return (
    <>
      {/* Chat Button with Pulse Animation */}
      <button
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center transition-all hover:scale-105 hover:shadow-xl",
          isOpen && "hidden"
        )}
        aria-label="Open chat"
      >
        {/* Pulse rings */}
        <span className="absolute w-full h-full rounded-full bg-primary animate-ping opacity-30" />
        <span className="absolute w-full h-full rounded-full bg-primary animate-pulse opacity-20" style={{ animationDelay: '0.5s' }} />
        <MessageCircle className="w-6 h-6 relative z-10" />
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[380px] h-[600px] max-h-[80vh] bg-card rounded-2xl shadow-2xl border border-border flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-300">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-primary text-primary-foreground">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary-foreground/20 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold">SokoTZ Assistant</h3>
                <p className="text-xs opacity-80">
                  {language === 'sw' ? 'Mtandaoni sasa' : 'Online now'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-2 rounded-full hover:bg-primary-foreground/20 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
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
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </div>
                </div>
              ))}
              {isLoading && messages[messages.length - 1]?.role === 'user' && (
                <div className="flex justify-start">
                  <div className="bg-muted px-4 py-3 rounded-2xl rounded-bl-md">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      <span className="text-sm text-muted-foreground">
                        {language === 'sw' ? 'Inafikiri...' : 'Thinking...'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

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
                        setInput(action.query);
                        setTimeout(() => sendMessage(), 100);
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
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={language === 'sw' ? 'Andika ujumbe...' : 'Type a message...'}
                className="flex-1"
                disabled={isLoading}
              />
              <Button type="submit" size="icon" disabled={!input.trim() || isLoading}>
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

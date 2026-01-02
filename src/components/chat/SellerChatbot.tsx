import { useState, useRef, useEffect } from 'react';
import { 
  Bot, X, Send, Loader2, Sparkles, TrendingUp, Package, 
  Tag, BarChart3, Megaphone, ChevronDown, Copy, Check 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface SellerChatbotProps {
  sellerId: string;
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/seller-assistant`;

const SellerChatbot = ({ sellerId }: SellerChatbotProps) => {
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const welcomeMessage: Message = {
        id: 'welcome',
        role: 'assistant',
        content: language === 'sw' 
          ? '👋 Habari! Mimi ni Cart4Univ Seller AI. Ninaweza kukusaidia:\n\n• 📝 Kutengeneza maelezo ya bidhaa\n• 💰 Kupendekeza bei bora\n• 📊 Kuchunguza mauzo yako\n• 📦 Kusimamia hifadhi\n• 🎯 Kupendekeza mbinu za masoko\n\nNiambie, unahitaji msaada gani?'
          : "👋 Hello! I'm Cart4Univ Seller AI. I can help you:\n\n• 📝 Generate product descriptions\n• 💰 Suggest optimal pricing\n• 📊 Analyze your sales data\n• 📦 Manage inventory alerts\n• 🎯 Marketing recommendations\n\nWhat can I help you with?",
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
    if (isOpen && !isMinimized && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen, isMinimized]);

  const copyToClipboard = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success(language === 'sw' ? 'Imenakiliwa!' : 'Copied!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const sendMessage = async (customInput?: string) => {
    const messageText = customInput || input.trim();
    if (!messageText || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText,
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
          })).concat([{ role: 'user', content: messageText }]),
          sellerId,
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          toast.error(language === 'sw' ? 'Subiri kidogo na jaribu tena' : 'Please wait and try again');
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
    { 
      icon: Sparkles, 
      label: language === 'sw' ? 'Tengeneza maelezo' : 'Generate description',
      query: language === 'sw' ? 'Nisaidie kutengeneza maelezo ya bidhaa yangu mpya' : 'Help me write a product description for my new product'
    },
    { 
      icon: TrendingUp, 
      label: language === 'sw' ? 'Pendekeza bei' : 'Pricing tips',
      query: language === 'sw' ? 'Nipendekeze bei bora kwa bidhaa zangu' : 'Suggest optimal pricing for my products'
    },
    { 
      icon: Package, 
      label: language === 'sw' ? 'Hifadhi yangu' : 'Inventory check',
      query: language === 'sw' ? 'Nichunguze hali ya hifadhi yangu' : 'Analyze my inventory status and alerts'
    },
    { 
      icon: BarChart3, 
      label: language === 'sw' ? 'Uchambuzi' : 'Sales analysis',
      query: language === 'sw' ? 'Nichambue mauzo yangu na nipendekeze jinsi ya kuboresha' : 'Analyze my sales performance and suggest improvements'
    },
    { 
      icon: Megaphone, 
      label: language === 'sw' ? 'Masoko' : 'Marketing',
      query: language === 'sw' ? 'Nipendekeze mbinu za masoko na promotions' : 'Suggest marketing strategies and promotions for my store'
    },
  ];

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-lg flex items-center justify-center transition-all hover:scale-105 hover:shadow-xl group"
        aria-label="Open AI Assistant"
      >
        <Bot className="w-6 h-6" />
        <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-background animate-pulse" />
      </button>
    );
  }

  return (
    <div className={cn(
      "fixed bottom-6 right-6 z-50 bg-card rounded-2xl shadow-2xl border border-border flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-300",
      isMinimized ? "w-72 h-14" : "w-[420px] h-[650px] max-h-[85vh]"
    )}>
      {/* Header */}
      <div 
        className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-primary to-primary/90 text-primary-foreground cursor-pointer"
        onClick={() => isMinimized && setIsMinimized(false)}
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary-foreground/20 flex items-center justify-center">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">Seller AI Assistant</h3>
            {!isMinimized && (
              <p className="text-xs opacity-80">
                {language === 'sw' ? 'Msaidizi wako wa biashara' : 'Your business helper'}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={(e) => { e.stopPropagation(); setIsMinimized(!isMinimized); }}
            className="p-1.5 rounded-full hover:bg-primary-foreground/20 transition-colors"
          >
            <ChevronDown className={cn("w-4 h-4 transition-transform", isMinimized && "rotate-180")} />
          </button>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1.5 rounded-full hover:bg-primary-foreground/20 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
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
                      "max-w-[90%] px-4 py-3 rounded-2xl text-sm relative group",
                      message.role === 'user'
                        ? 'bg-primary text-primary-foreground rounded-br-md'
                        : 'bg-muted text-foreground rounded-bl-md'
                    )}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                    {message.role === 'assistant' && message.id !== 'welcome' && (
                      <button
                        onClick={() => copyToClipboard(message.content, message.id)}
                        className="absolute -bottom-6 right-0 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded bg-secondary text-muted-foreground hover:text-foreground"
                        title={language === 'sw' ? 'Nakili' : 'Copy'}
                      >
                        {copiedId === message.id ? (
                          <Check className="w-3 h-3 text-green-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {isLoading && messages[messages.length - 1]?.role === 'user' && (
                <div className="flex justify-start">
                  <div className="bg-muted px-4 py-3 rounded-2xl rounded-bl-md">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      <span className="text-sm text-muted-foreground">
                        {language === 'sw' ? 'Inachambua...' : 'Analyzing...'}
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
              <p className="text-xs text-muted-foreground mb-2">
                {language === 'sw' ? 'Vitendo vya haraka:' : 'Quick actions:'}
              </p>
              <div className="flex flex-wrap gap-2">
                {quickActions.map((action, i) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={i}
                      onClick={() => sendMessage(action.query)}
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
                placeholder={language === 'sw' ? 'Uliza kuhusu biashara yako...' : 'Ask about your business...'}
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
        </>
      )}
    </div>
  );
};

export default SellerChatbot;

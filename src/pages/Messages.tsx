import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MessageCircle, ArrowLeft } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConversationList } from '@/components/messaging/ConversationList';
import { ChatWindow } from '@/components/messaging/ChatWindow';
import { useConversations, Conversation, getOrCreateConversation } from '@/hooks/useMessages';
import { useAuth } from '@/lib/auth/AuthContext';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useIsMobile } from '@/hooks/use-mobile';

const Messages = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { language } = useLanguage();
  const isMobile = useIsMobile();
  
  const { conversations, loading } = useConversations();
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [showChat, setShowChat] = useState(false);

  // Handle deep linking to specific seller
  useEffect(() => {
    const sellerId = searchParams.get('seller');
    const productId = searchParams.get('product');

    if (sellerId && user && !authLoading) {
      // Find existing or create new conversation
      const init = async () => {
        const convId = await getOrCreateConversation(user.id, sellerId, productId || undefined);
        if (convId) {
          const existingConv = conversations.find(c => c.id === convId);
          if (existingConv) {
            setSelectedConversation(existingConv);
            setShowChat(true);
          }
        }
      };
      init();
    }
  }, [searchParams, user, authLoading, conversations]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth/login');
    }
  }, [user, authLoading, navigate]);

  const handleSelectConversation = (conv: Conversation) => {
    setSelectedConversation(conv);
    setShowChat(true);
  };

  const handleBack = () => {
    setShowChat(false);
    setSelectedConversation(null);
  };

  if (authLoading) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      
      <main className="flex-1 container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <MessageCircle className="w-6 h-6" />
            {language === 'sw' ? 'Ujumbe' : 'Messages'}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {language === 'sw' ? 'Wasiliana na wauzaji na wanunuzi' : 'Chat with sellers and buyers'}
          </p>
        </div>

        <Card className="overflow-hidden h-[calc(100vh-16rem)]">
          <div className="flex h-full">
            {/* Conversation List - Hidden on mobile when chat is open */}
            <div
              className={`
                ${isMobile ? (showChat ? 'hidden' : 'w-full') : 'w-80 border-r'}
                flex flex-col
              `}
            >
              <div className="p-4 border-b bg-muted/30">
                <h2 className="font-semibold">
                  {language === 'sw' ? 'Mazungumzo' : 'Conversations'}
                </h2>
              </div>
              <ConversationList
                conversations={conversations}
                loading={loading}
                selectedId={selectedConversation?.id || null}
                onSelect={handleSelectConversation}
              />
            </div>

            {/* Chat Window */}
            <div
              className={`
                ${isMobile ? (showChat ? 'w-full' : 'hidden') : 'flex-1'}
                flex flex-col
              `}
            >
              {isMobile && showChat && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleBack}
                  className="m-2 self-start"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  {language === 'sw' ? 'Rudi' : 'Back'}
                </Button>
              )}
              <ChatWindow conversation={selectedConversation} />
            </div>
          </div>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default Messages;

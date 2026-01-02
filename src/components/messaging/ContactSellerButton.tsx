import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, Loader2 } from 'lucide-react';
import { Button, ButtonProps } from '@/components/ui/button';
import { useAuth } from '@/lib/auth/AuthContext';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { getOrCreateConversation } from '@/hooks/useMessages';
import { toast } from 'sonner';

interface ContactSellerButtonProps extends Omit<ButtonProps, 'onClick'> {
  sellerId: string;
  productId?: string;
  sellerName?: string;
}

export function ContactSellerButton({
  sellerId,
  productId,
  sellerName,
  children,
  ...props
}: ContactSellerButtonProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguage();
  const [loading, setLoading] = useState(false);

  const handleContact = async () => {
    if (!user) {
      toast.error(language === 'sw' ? 'Tafadhali ingia kwanza' : 'Please log in first');
      navigate('/auth/login');
      return;
    }

    setLoading(true);
    try {
      const conversationId = await getOrCreateConversation(user.id, sellerId, productId);
      
      if (conversationId) {
        navigate(`/messages?seller=${sellerId}${productId ? `&product=${productId}` : ''}`);
      } else {
        throw new Error('Failed to create conversation');
      }
    } catch (error) {
      console.error('Error starting conversation:', error);
      toast.error(language === 'sw' ? 'Imeshindwa kuanza mazungumzo' : 'Failed to start conversation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={handleContact} disabled={loading} {...props}>
      {loading ? (
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
      ) : (
        <MessageCircle className="w-4 h-4 mr-2" />
      )}
      {children || (language === 'sw' ? 'Wasiliana na Muuzaji' : 'Contact Seller')}
    </Button>
  );
}

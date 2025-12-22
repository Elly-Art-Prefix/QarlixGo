import React, { useState } from 'react';
import { Share2, Copy, Check, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface ShareButtonProps {
  url: string;
  title: string;
  text?: string;
  variant?: 'default' | 'outline' | 'ghost' | 'secondary';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  showLabel?: boolean;
}

export const ShareButton: React.FC<ShareButtonProps> = ({
  url,
  title,
  text,
  variant = 'outline',
  size = 'sm',
  showLabel = true,
}) => {
  const { language } = useLanguage();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const fullUrl = url.startsWith('http') ? url : `${window.location.origin}${url}`;
  const shareText = text || title;

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      toast({
        title: language === 'sw' ? 'Limenakiliwa!' : 'Copied!',
        description: language === 'sw' ? 'Kiungo kimenakiliwa kwenye clipboard' : 'Link copied to clipboard',
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast({
        title: language === 'sw' ? 'Imeshindwa kunakili' : 'Failed to copy',
        variant: 'destructive',
      });
    }
  };

  const shareViaWhatsApp = () => {
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${fullUrl}`)}`;
    window.open(whatsappUrl, '_blank');
  };

  const shareNative = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: shareText,
          url: fullUrl,
        });
      } catch (err) {
        // User cancelled or error
      }
    }
  };

  const canNativeShare = typeof navigator !== 'undefined' && navigator.share;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={variant} size={size} className="gap-2">
          <Share2 className="h-4 w-4" />
          {showLabel && (language === 'sw' ? 'Shiriki' : 'Share')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={copyToClipboard} className="gap-2 cursor-pointer">
          {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
          {language === 'sw' ? 'Nakili Kiungo' : 'Copy Link'}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={shareViaWhatsApp} className="gap-2 cursor-pointer">
          <MessageCircle className="h-4 w-4" />
          WhatsApp
        </DropdownMenuItem>
        {canNativeShare && (
          <DropdownMenuItem onClick={shareNative} className="gap-2 cursor-pointer">
            <Share2 className="h-4 w-4" />
            {language === 'sw' ? 'Shiriki Zaidi...' : 'More Options...'}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

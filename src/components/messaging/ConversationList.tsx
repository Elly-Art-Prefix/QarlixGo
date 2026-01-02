import { MessageCircle, Loader2 } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/lib/auth/AuthContext';
import { Conversation } from '@/hooks/useMessages';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

interface ConversationListProps {
  conversations: Conversation[];
  loading: boolean;
  selectedId: string | null;
  onSelect: (conversation: Conversation) => void;
}

export function ConversationList({
  conversations,
  loading,
  selectedId,
  onSelect
}: ConversationListProps) {
  const { user } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-32">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-32 text-muted-foreground p-4">
        <MessageCircle className="w-8 h-8 mb-2 opacity-50" />
        <p className="text-sm text-center">No conversations yet</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="divide-y">
        {conversations.map((conv) => {
          const isSeller = user?.id === conv.seller?.user_id;
          const otherParty = isSeller
            ? { name: conv.buyer?.full_name || 'Buyer', avatar: null }
            : { name: conv.seller?.store_name || 'Seller', avatar: conv.seller?.logo_url };

          const lastMessagePreview = conv.last_message?.content || 'No messages';
          const isSelected = conv.id === selectedId;

          return (
            <button
              key={conv.id}
              onClick={() => onSelect(conv)}
              className={cn(
                'w-full p-4 flex items-start gap-3 hover:bg-muted/50 transition-colors text-left',
                isSelected && 'bg-muted'
              )}
            >
              <Avatar className="h-12 w-12 flex-shrink-0">
                <AvatarImage src={otherParty.avatar || undefined} />
                <AvatarFallback>{otherParty.name.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium truncate">{otherParty.name}</span>
                  <span className="text-xs text-muted-foreground flex-shrink-0">
                    {formatDistanceToNow(new Date(conv.last_message_at), { addSuffix: true })}
                  </span>
                </div>

                {conv.product && (
                  <p className="text-xs text-muted-foreground truncate">
                    {conv.product.name}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 mt-1">
                  <p className="text-sm text-muted-foreground truncate">
                    {lastMessagePreview}
                  </p>
                  {conv.unread_count && conv.unread_count > 0 && (
                    <Badge variant="default" className="flex-shrink-0 h-5 min-w-5 flex items-center justify-center">
                      {conv.unread_count}
                    </Badge>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </ScrollArea>
  );
}

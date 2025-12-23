import { useState, useEffect } from 'react';
import { Star, User, ChevronDown, ChevronUp, ThumbsUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { useAuth } from '@/lib/auth/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ProductReviewForm } from './ProductReviewForm';
import { format } from 'date-fns';

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  images: string[] | null;
  created_at: string;
  user_id: string;
  profile?: {
    full_name: string | null;
    avatar_url: string | null;
  };
}

interface ProductReviewListProps {
  productId: string;
  sellerId: string;
}

export const ProductReviewList = ({ productId, sellerId }: ProductReviewListProps) => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [userHasReviewed, setUserHasReviewed] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    fetchReviews();
  }, [productId]);

  const fetchReviews = async () => {
    const { data, error } = await supabase
      .from('product_reviews')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: false });

    if (data) {
      // Fetch profiles separately
      const userIds = [...new Set(data.map(r => r.user_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .in('id', userIds);

      const reviewsWithProfiles = data.map(review => ({
        ...review,
        profile: profiles?.find(p => p.id === review.user_id)
      }));

      setReviews(reviewsWithProfiles);
      
      if (user) {
        setUserHasReviewed(data.some(r => r.user_id === user.id));
      }
    }
    setLoading(false);
  };

  const getRatingStats = () => {
    const total = reviews.length;
    if (total === 0) return { average: 0, distribution: [0, 0, 0, 0, 0] };
    
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    const distribution = [5, 4, 3, 2, 1].map(
      star => reviews.filter(r => r.rating === star).length
    );
    
    return { average: sum / total, distribution };
  };

  const stats = getRatingStats();
  const displayedReviews = showAll ? reviews : reviews.slice(0, 3);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="animate-pulse bg-muted rounded-lg h-24" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Rating Summary */}
      <div className="grid md:grid-cols-2 gap-6 p-6 bg-secondary/30 rounded-xl">
        <div className="text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
            <span className="text-5xl font-bold">{stats.average.toFixed(1)}</span>
            <div>
              <div className="flex">
                {[1, 2, 3, 4, 5].map(star => (
                  <Star 
                    key={star} 
                    className={`h-5 w-5 ${star <= Math.round(stats.average) ? 'fill-marketplace-amber text-marketplace-amber' : 'text-muted-foreground'}`} 
                  />
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                {reviews.length} {language === 'sw' ? 'maoni' : 'reviews'}
              </p>
            </div>
          </div>
        </div>
        
        <div className="space-y-2">
          {[5, 4, 3, 2, 1].map((star, index) => (
            <div key={star} className="flex items-center gap-2">
              <span className="text-sm w-3">{star}</span>
              <Star className="h-4 w-4 text-marketplace-amber" />
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-marketplace-amber" 
                  style={{ width: `${reviews.length ? (stats.distribution[index] / reviews.length) * 100 : 0}%` }}
                />
              </div>
              <span className="text-sm text-muted-foreground w-8">{stats.distribution[index]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Write Review Button */}
      {user && !userHasReviewed && !showForm && (
        <Button onClick={() => setShowForm(true)}>
          {language === 'sw' ? 'Andika Maoni' : 'Write a Review'}
        </Button>
      )}

      {/* Review Form */}
      {showForm && (
        <ProductReviewForm
          productId={productId}
          sellerId={sellerId}
          onReviewSubmitted={() => {
            setShowForm(false);
            fetchReviews();
          }}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <p className="text-center py-8 text-muted-foreground">
          {language === 'sw' ? 'Hakuna maoni bado. Kuwa wa kwanza!' : 'No reviews yet. Be the first!'}
        </p>
      ) : (
        <div className="space-y-4">
          {displayedReviews.map(review => (
            <div key={review.id} className="bg-card border border-border rounded-lg p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={review.profile?.avatar_url || ''} />
                    <AvatarFallback>
                      <User className="h-5 w-5" />
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{review.profile?.full_name || (language === 'sw' ? 'Mteja' : 'Customer')}</p>
                    <div className="flex items-center gap-2">
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map(star => (
                          <Star 
                            key={star} 
                            className={`h-4 w-4 ${star <= review.rating ? 'fill-marketplace-amber text-marketplace-amber' : 'text-muted-foreground'}`} 
                          />
                        ))}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(review.created_at), 'MMM d, yyyy')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              
              {review.comment && (
                <p className="text-muted-foreground">{review.comment}</p>
              )}
              
              {review.images && review.images.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {review.images.map((img, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImage(img)}
                      className="w-20 h-20 rounded-lg overflow-hidden border border-border hover:border-primary transition-colors"
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
          
          {reviews.length > 3 && (
            <Button 
              variant="outline" 
              className="w-full" 
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? (
                <>
                  <ChevronUp className="h-4 w-4 mr-2" />
                  {language === 'sw' ? 'Ficha' : 'Show Less'}
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4 mr-2" />
                  {language === 'sw' ? `Onyesha maoni yote ${reviews.length}` : `Show all ${reviews.length} reviews`}
                </>
              )}
            </Button>
          )}
        </div>
      )}

      {/* Image Modal */}
      {selectedImage && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <img 
            src={selectedImage} 
            alt="" 
            className="max-w-full max-h-[90vh] rounded-lg"
          />
        </div>
      )}
    </div>
  );
};

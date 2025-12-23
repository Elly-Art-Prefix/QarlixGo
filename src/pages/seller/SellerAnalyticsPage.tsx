import { useOutletContext } from 'react-router-dom';
import { SellerAnalytics } from '@/components/seller/SellerAnalytics';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface Seller {
  id: string;
  store_name: string;
}

const SellerAnalyticsPage = () => {
  const { language } = useLanguage();
  const { seller } = useOutletContext<{ seller: Seller }>();

  if (!seller) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">
          {language === 'sw' ? 'Uchambuzi' : 'Analytics'}
        </h1>
        <p className="text-muted-foreground">
          {language === 'sw' ? 'Fuatilia utendaji wa duka lako' : 'Track your store performance'}
        </p>
      </div>
      <SellerAnalytics sellerId={seller.id} />
    </div>
  );
};

export default SellerAnalyticsPage;

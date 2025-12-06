import { useState, useEffect } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { z } from 'zod';
import { ArrowLeft, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Category {
  id: string;
  name: string;
  name_sw: string;
}

const productSchema = z.object({
  name: z.string().min(3).max(200),
  name_sw: z.string().max(200).optional(),
  description: z.string().max(2000).optional(),
  description_sw: z.string().max(2000).optional(),
  price: z.number().min(100),
  original_price: z.number().optional(),
  stock_quantity: z.number().min(0),
  category_id: z.string().optional(),
});

const AddProduct = () => {
  const { language } = useLanguage();
  const navigate = useNavigate();
  const { seller } = useOutletContext<{ seller: { id: string } }>();
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  
  const [formData, setFormData] = useState({
    name: '',
    name_sw: '',
    description: '',
    description_sw: '',
    price: '',
    original_price: '',
    stock_quantity: '',
    category_id: '',
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    const { data } = await supabase.from('categories').select('*').order('name');
    if (data) setCategories(data);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !seller?.id) return;

    for (const file of Array.from(files)) {
      const fileExt = file.name.split('.').pop();
      const fileName = `${seller.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from('seller-assets')
        .upload(fileName, file);

      if (error) {
        toast.error(language === 'sw' ? 'Imeshindikana kupakia picha' : 'Failed to upload image');
        continue;
      }

      const { data: urlData } = supabase.storage
        .from('seller-assets')
        .getPublicUrl(fileName);

      setImages(prev => [...prev, urlData.publicUrl]);
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent, status: 'draft' | 'published') => {
    e.preventDefault();

    const data = {
      name: formData.name,
      name_sw: formData.name_sw || null,
      description: formData.description || null,
      description_sw: formData.description_sw || null,
      price: parseFloat(formData.price),
      original_price: formData.original_price ? parseFloat(formData.original_price) : null,
      stock_quantity: parseInt(formData.stock_quantity) || 0,
      category_id: formData.category_id || null,
    };

    const result = productSchema.safeParse(data);
    if (!result.success) {
      toast.error(language === 'sw' ? 'Tafadhali jaza taarifa zote kwa usahihi' : 'Please fill all required fields correctly');
      return;
    }

    setLoading(true);

    const { error } = await supabase.from('products').insert({
      ...data,
      seller_id: seller.id,
      status,
      images: images.length > 0 ? images : ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop'],
    });

    if (error) {
      toast.error(language === 'sw' ? 'Imeshindikana kuongeza bidhaa' : 'Failed to add product');
      setLoading(false);
      return;
    }

    toast.success(
      status === 'published' 
        ? (language === 'sw' ? 'Bidhaa imechapishwa!' : 'Product published!')
        : (language === 'sw' ? 'Rasimu imehifadhiwa' : 'Draft saved')
    );
    navigate('/seller/products');
  };

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            {language === 'sw' ? 'Ongeza Bidhaa Mpya' : 'Add New Product'}
          </h1>
          <p className="text-muted-foreground">
            {language === 'sw' ? 'Jaza taarifa za bidhaa yako' : 'Fill in your product details'}
          </p>
        </div>
      </div>

      <form className="max-w-2xl">
        <div className="bg-card rounded-xl border border-border p-6 space-y-6">
          {/* Basic Info */}
          <div className="space-y-4">
            <h2 className="font-semibold">{language === 'sw' ? 'Taarifa za Msingi' : 'Basic Information'}</h2>
            
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">{language === 'sw' ? 'Jina la Bidhaa (Kiingereza)' : 'Product Name (English)'} *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  required
                  maxLength={200}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="name_sw">{language === 'sw' ? 'Jina la Bidhaa (Kiswahili)' : 'Product Name (Swahili)'}</Label>
                <Input
                  id="name_sw"
                  value={formData.name_sw}
                  onChange={(e) => setFormData(prev => ({ ...prev, name_sw: e.target.value }))}
                  maxLength={200}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">{language === 'sw' ? 'Kundi' : 'Category'}</Label>
              <Select 
                value={formData.category_id} 
                onValueChange={(v) => setFormData(prev => ({ ...prev, category_id: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder={language === 'sw' ? 'Chagua kundi' : 'Select category'} />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {language === 'sw' ? cat.name_sw : cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">{language === 'sw' ? 'Maelezo (Kiingereza)' : 'Description (English)'}</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                rows={4}
                maxLength={2000}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description_sw">{language === 'sw' ? 'Maelezo (Kiswahili)' : 'Description (Swahili)'}</Label>
              <Textarea
                id="description_sw"
                value={formData.description_sw}
                onChange={(e) => setFormData(prev => ({ ...prev, description_sw: e.target.value }))}
                rows={4}
                maxLength={2000}
              />
            </div>
          </div>

          {/* Pricing */}
          <div className="space-y-4 pt-4 border-t border-border">
            <h2 className="font-semibold">{language === 'sw' ? 'Bei na Stoki' : 'Pricing & Stock'}</h2>
            
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="price">{language === 'sw' ? 'Bei (TSh)' : 'Price (TSh)'} *</Label>
                <Input
                  id="price"
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                  required
                  min={100}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="original_price">{language === 'sw' ? 'Bei ya Awali (Hiari)' : 'Original Price (Optional)'}</Label>
                <Input
                  id="original_price"
                  type="number"
                  value={formData.original_price}
                  onChange={(e) => setFormData(prev => ({ ...prev, original_price: e.target.value }))}
                  min={0}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="stock">{language === 'sw' ? 'Stoki' : 'Stock Quantity'} *</Label>
                <Input
                  id="stock"
                  type="number"
                  value={formData.stock_quantity}
                  onChange={(e) => setFormData(prev => ({ ...prev, stock_quantity: e.target.value }))}
                  required
                  min={0}
                />
              </div>
            </div>
          </div>

          {/* Images */}
          <div className="space-y-4 pt-4 border-t border-border">
            <h2 className="font-semibold">{language === 'sw' ? 'Picha' : 'Images'}</h2>
            
            <div className="flex flex-wrap gap-4">
              {images.map((img, i) => (
                <div key={i} className="relative w-24 h-24 rounded-lg overflow-hidden border border-border">
                  <img src={img} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute top-1 right-1 p-1 bg-destructive text-destructive-foreground rounded-full"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <label className="w-24 h-24 rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-primary transition-colors">
                <Upload className="h-6 w-6 text-muted-foreground" />
                <span className="text-xs text-muted-foreground mt-1">{language === 'sw' ? 'Ongeza' : 'Add'}</span>
                <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-border">
            <Button 
              type="button" 
              variant="outline" 
              onClick={(e) => handleSubmit(e, 'draft')}
              disabled={loading}
            >
              {language === 'sw' ? 'Hifadhi Rasimu' : 'Save as Draft'}
            </Button>
            <Button 
              type="button" 
              onClick={(e) => handleSubmit(e, 'published')}
              disabled={loading}
            >
              {loading 
                ? (language === 'sw' ? 'Inachapisha...' : 'Publishing...') 
                : (language === 'sw' ? 'Chapisha Bidhaa' : 'Publish Product')}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default AddProduct;
import { useState, useEffect } from 'react';
import { Palette } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';

type ColorTheme = 'gold' | 'silver';

export const ThemeColorSelector = () => {
  const [colorTheme, setColorTheme] = useState<ColorTheme>('gold');

  useEffect(() => {
    // Load saved theme from localStorage
    const savedTheme = localStorage.getItem('theme-color') as ColorTheme;
    if (savedTheme) {
      setColorTheme(savedTheme);
      applyTheme(savedTheme);
    }
  }, []);

  const applyTheme = (theme: ColorTheme) => {
    const root = document.documentElement;
    if (theme === 'silver') {
      root.classList.add('theme-silver');
    } else {
      root.classList.remove('theme-silver');
    }
  };

  const handleThemeChange = (theme: ColorTheme) => {
    setColorTheme(theme);
    localStorage.setItem('theme-color', theme);
    applyTheme(theme);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Palette className="h-5 w-5" />
          <span 
            className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background"
            style={{
              background: colorTheme === 'gold' 
                ? 'linear-gradient(135deg, #d4af37 0%, #f4d47c 100%)' 
                : 'linear-gradient(135deg, #808080 0%, #c0c0c0 100%)'
            }}
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40 bg-popover">
        <DropdownMenuItem 
          onClick={() => handleThemeChange('gold')}
          className="flex items-center gap-3 cursor-pointer"
        >
          <span 
            className="h-5 w-5 rounded-full border border-border"
            style={{ background: 'linear-gradient(135deg, #d4af37 0%, #f4d47c 100%)' }}
          />
          <span className="flex-1">Gold</span>
          {colorTheme === 'gold' && <span className="text-primary">✓</span>}
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={() => handleThemeChange('silver')}
          className="flex items-center gap-3 cursor-pointer"
        >
          <span 
            className="h-5 w-5 rounded-full border border-border"
            style={{ background: 'linear-gradient(135deg, #808080 0%, #c0c0c0 100%)' }}
          />
          <span className="flex-1">Silver</span>
          {colorTheme === 'silver' && <span className="text-primary">✓</span>}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
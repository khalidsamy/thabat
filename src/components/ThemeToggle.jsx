import { motion } from 'framer-motion';
import { Moon, SunMedium } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useTr } from '../i18n/tr';

const ThemeToggle = ({ className = '' }) => {
  const { isDark, toggleTheme } = useTheme();
  const tr = useTr();

  return (
    <motion.button
      type="button"
      whileHover={{ y: -1, scale: 1.02 }}
      whileTap={{ scale: 0.96 }}
      onClick={toggleTheme}
      aria-label={isDark ? tr('Switch to light mode', 'التبديل إلى الوضع الفاتح') : tr('Switch to dark mode', 'التبديل إلى الوضع الداكن')}
      className={`theme-toggle ${className}`.trim()}
    >
      <span className="theme-toggle__track">
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 450, damping: 34 }}
          className="theme-toggle__thumb"
        >
          {isDark ? <Moon className="h-4 w-4" /> : <SunMedium className="h-4 w-4" />}
        </motion.span>
      </span>
      <span className="hidden sm:inline">{isDark ? tr('Dark', 'داكن') : tr('Light', 'فاتح')}</span>
    </motion.button>
  );
};

export default ThemeToggle;

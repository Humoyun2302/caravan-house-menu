import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { cn } from '@/lib/utils'
import type { Language } from '@/types/database'

const STORAGE_KEY = 'caravan-lang'

export const LANGUAGES: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'uz', label: "O'zbek" },
  { code: 'ru', label: 'Русский' },
]

const translations = {
  en: {
    brand: 'Caravan House',
    tagline: 'Halal Food Restaurant',
    subtitle: 'Authentic Uzbek & Central Asian Cuisine',
    nav: {
      menu: 'Menu',
      categories: 'Categories',
      contact: 'Contact',
      about: 'About',
      reviews: 'Reviews',
    },
    search: {
      placeholder: 'Search dishes…',
      noResults: 'No dishes found',
      results: 'results',
    },
    dish: {
      soldOut: 'Sold Out',
      new: 'New',
      popular: 'Popular',
      seasonal: 'Seasonal',
      vegetarian: 'Vegetarian',
      spicy: 'Spicy',
      price: 'Price',
      portion: 'Portion',
    },
    contact: {
      title: 'Contact Us',
      phone: 'Phone',
      email: 'Email',
      address: 'Address',
      hours: 'Hours',
      callUs: 'Call Us',
      getDirections: 'Get Directions',
    },
    common: {
      loading: 'Loading…',
      error: 'Something went wrong',
      retry: 'Try again',
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      create: 'Create',
      back: 'Back',
      close: 'Close',
      confirm: 'Confirm',
      yes: 'Yes',
      no: 'No',
      all: 'All',
      none: 'None',
      language: 'Language',
    },
    admin: {
      login: 'Admin Login',
      logout: 'Log Out',
      dashboard: 'Dashboard',
      menu: 'Menu',
      categories: 'Categories',
      media: 'Media',
      reviews: 'Reviews',
      analytics: 'Analytics',
      settings: 'Settings',
      email: 'Email',
      password: 'Password',
      signIn: 'Sign In',
      forgotPassword: 'Forgot password?',
      resetPassword: 'Reset Password',
      welcome: 'Welcome back',
      panel: 'Admin Panel',
      published: 'Published',
      draft: 'Draft',
      available: 'Available',
      unavailable: 'Unavailable',
      soldOut: 'Sold Out',
      needsReview: 'Needs Review',
      archived: 'Archived',
      selectDishFirst: 'Select a dish first',
      unsupportedImageType: 'Unsupported file type. Please use JPG, PNG, or WebP.',
      imageUploaded: 'Image uploaded',
      imageReplaced: 'Dish image replaced',
      imageDeleted: 'Image deleted',
      uploading: 'Uploading…',
      chooseFile: 'Choose file',
    },
    footer: {
      halal: '100% Halal',
      rights: 'All rights reserved.',
    },
  },
  uz: {
    brand: 'Caravan House',
    tagline: 'Halol ovqat restorani',
    subtitle: 'Haqiqiy o\'zbek va Markaziy Osiyo taomlari',
    nav: {
      menu: 'Menyu',
      categories: 'Kategoriyalar',
      contact: 'Aloqa',
      about: 'Biz haqimizda',
      reviews: 'Sharhlar',
    },
    search: {
      placeholder: 'Taomlarni qidiring…',
      noResults: 'Taom topilmadi',
      results: 'natija',
    },
    dish: {
      soldOut: 'Tugagan',
      new: 'Yangi',
      popular: 'Mashhur',
      seasonal: 'Mavsumiy',
      vegetarian: 'Vegetarian',
      spicy: 'Achchiq',
      price: 'Narx',
      portion: 'Porsiya',
    },
    contact: {
      title: 'Biz bilan bog\'laning',
      phone: 'Telefon',
      email: 'Email',
      address: 'Manzil',
      hours: 'Ish vaqti',
      callUs: 'Qo\'ng\'iroq qiling',
      getDirections: 'Yo\'nalish olish',
    },
    common: {
      loading: 'Yuklanmoqda…',
      error: 'Xatolik yuz berdi',
      retry: 'Qayta urinish',
      save: 'Saqlash',
      cancel: 'Bekor qilish',
      delete: 'O\'chirish',
      edit: 'Tahrirlash',
      create: 'Yaratish',
      back: 'Orqaga',
      close: 'Yopish',
      confirm: 'Tasdiqlash',
      yes: 'Ha',
      no: 'Yo\'q',
      all: 'Hammasi',
      none: 'Hech biri',
      language: 'Til',
    },
    admin: {
      login: 'Admin kirish',
      logout: 'Chiqish',
      dashboard: 'Boshqaruv paneli',
      menu: 'Menyu',
      categories: 'Kategoriyalar',
      media: 'Media',
      reviews: 'Sharhlar',
      analytics: 'Analitika',
      settings: 'Sozlamalar',
      email: 'Email',
      password: 'Parol',
      signIn: 'Kirish',
      forgotPassword: 'Parolni unutdingizmi?',
      resetPassword: 'Parolni tiklash',
      welcome: 'Xush kelibsiz',
      panel: 'Admin panel',
      published: 'Nashr etilgan',
      draft: 'Qoralama',
      available: 'Mavjud',
      unavailable: 'Mavjud emas',
      soldOut: 'Tugagan',
      needsReview: 'Ko\'rib chiqish kerak',
      archived: 'Arxivlangan',
      selectDishFirst: 'Avval taomni tanlang',
      unsupportedImageType: 'Fayl turi qo\'llab-quvvatlanmaydi. JPG, PNG yoki WebP ishlating.',
      imageUploaded: 'Rasm yuklandi',
      imageReplaced: 'Taom rasmi almashtirildi',
      imageDeleted: 'Rasm o\'chirildi',
      uploading: 'Yuklanmoqda…',
      chooseFile: 'Fayl tanlash',
    },
    footer: {
      halal: '100% Halol',
      rights: 'Barcha huquqlar himoyalangan.',
    },
  },
  ru: {
    brand: 'Caravan House',
    tagline: 'Халяльный ресторан',
    subtitle: 'Аутентичная узбекская и центральноазиатская кухня',
    nav: {
      menu: 'Меню',
      categories: 'Категории',
      contact: 'Контакты',
      about: 'О нас',
      reviews: 'Отзывы',
    },
    search: {
      placeholder: 'Поиск блюд…',
      noResults: 'Блюда не найдены',
      results: 'результатов',
    },
    dish: {
      soldOut: 'Распродано',
      new: 'Новинка',
      popular: 'Популярное',
      seasonal: 'Сезонное',
      vegetarian: 'Вегетарианское',
      spicy: 'Острое',
      price: 'Цена',
      portion: 'Порция',
    },
    contact: {
      title: 'Связаться с нами',
      phone: 'Телефон',
      email: 'Email',
      address: 'Адрес',
      hours: 'Часы работы',
      callUs: 'Позвонить',
      getDirections: 'Маршрут',
    },
    common: {
      loading: 'Загрузка…',
      error: 'Что-то пошло не так',
      retry: 'Повторить',
      save: 'Сохранить',
      cancel: 'Отмена',
      delete: 'Удалить',
      edit: 'Редактировать',
      create: 'Создать',
      back: 'Назад',
      close: 'Закрыть',
      confirm: 'Подтвердить',
      yes: 'Да',
      no: 'Нет',
      all: 'Все',
      none: 'Нет',
      language: 'Язык',
    },
    admin: {
      login: 'Вход для админа',
      logout: 'Выйти',
      dashboard: 'Панель управления',
      menu: 'Меню',
      categories: 'Категории',
      media: 'Медиа',
      reviews: 'Отзывы',
      analytics: 'Аналитика',
      settings: 'Настройки',
      email: 'Email',
      password: 'Пароль',
      signIn: 'Войти',
      forgotPassword: 'Забыли пароль?',
      resetPassword: 'Сброс пароля',
      welcome: 'С возвращением',
      panel: 'Админ-панель',
      published: 'Опубликовано',
      draft: 'Черновик',
      available: 'Доступно',
      unavailable: 'Недоступно',
      soldOut: 'Распродано',
      needsReview: 'Требует проверки',
      archived: 'В архиве',
      selectDishFirst: 'Сначала выберите блюдо',
      unsupportedImageType: 'Неподдерживаемый тип файла. Используйте JPG, PNG или WebP.',
      imageUploaded: 'Изображение загружено',
      imageReplaced: 'Изображение блюда заменено',
      imageDeleted: 'Изображение удалено',
      uploading: 'Загрузка…',
      chooseFile: 'Выбрать файл',
    },
    footer: {
      halal: '100% Халяль',
      rights: 'Все права защищены.',
    },
  },
} as const

export type TranslationKey = keyof typeof translations.en
export type Translations = (typeof translations)[Language]

function isLanguage(value: string | null): value is Language {
  return value === 'en' || value === 'uz' || value === 'ru'
}

function readStoredLanguage(): Language {
  if (typeof window === 'undefined') {
    return 'en'
  }

  const stored = localStorage.getItem(STORAGE_KEY)
  return isLanguage(stored) ? stored : 'en'
}

interface LanguageContextValue {
  language: Language
  setLanguage: (language: Language) => void
  t: Translations
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readStoredLanguage)

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next)
    localStorage.setItem(STORAGE_KEY, next)
    document.documentElement.lang = next
  }, [])

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: translations[language],
    }),
    [language, setLanguage],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useTranslation() {
  const context = useContext(LanguageContext)

  if (!context) {
    throw new Error('useTranslation must be used within a LanguageProvider')
  }

  return context
}

interface LanguageSwitcherProps {
  className?: string
  variant?: 'select' | 'buttons'
  tone?: 'light' | 'dark'
}

export function LanguageSwitcher({ className, variant = 'select', tone = 'light' }: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useTranslation()

  if (variant === 'buttons') {
    return (
      <div className={cn('flex gap-1', className)} role="group" aria-label={t.common.language}>
        {LANGUAGES.map(({ code }) => (
          <button
            key={code}
            type="button"
            onClick={() => setLanguage(code)}
            className={cn(
              'min-h-9 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/50',
              language === code
                ? 'is-selected bg-green text-white shadow-xs hover:text-white'
                : tone === 'dark'
                  ? 'bg-white/10 text-ivory/90 hover:bg-white/15 hover:text-ivory'
                  : 'bg-cream text-brown hover:bg-gold/20 hover:text-brown',
            )}
            aria-pressed={language === code}
          >
            {code.toUpperCase()}
          </button>
        ))}
      </div>
    )
  }

  return (
    <select
      className={cn(
        'rounded border border-green/20 bg-ivory px-2 py-1 text-sm text-brown',
        className,
      )}
      value={language}
      onChange={(event) => setLanguage(event.target.value as Language)}
      aria-label={t.common.language}
    >
      {LANGUAGES.map(({ code, label }) => (
        <option key={code} value={code}>
          {label}
        </option>
      ))}
    </select>
  )
}

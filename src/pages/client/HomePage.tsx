import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { LayoutGrid, Rows3 } from 'lucide-react'
import { useProductsStore } from '@/app/store/products'
import { useAuthStore } from '@/app/store/auth'
import { DEFAULT_ORGANIZATION_ID } from '@/shared/constants'
import { ProductCardSkeleton } from '@/shared/ui'
import {
  formatPrice,
  type CatalogFilter,
  matchesCatalogFilter,
} from '@/shared/utils'

/** Served from /public — avoids hotlink/404 from removed Unsplash assets. */
const HERO_SRC = '/hero-collection.jpg'

const FILTER_LABEL_KEYS: Record<CatalogFilter, string> = {
  all: 'client.home.filterAll',
  new: 'client.home.filterNew',
  preorder: 'client.home.filterPreorder',
  in_stock: 'client.home.filterInStock',
  outerwear: 'client.home.filterOuterwear',
  accessories: 'client.home.filterAccessories',
}

const FILTER_IDS = Object.keys(FILTER_LABEL_KEYS) as CatalogFilter[]

type GridMode = 'spacious' | 'dense'

export function HomePage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const { products, isLoading, loadProducts } = useProductsStore()
  const navigate = useNavigate()
  const [heroImageFailed, setHeroImageFailed] = useState(false)
  const [filter, setFilter] = useState<CatalogFilter>('all')
  const [gridMode, setGridMode] = useState<GridMode>('spacious')

  useEffect(() => {
    void loadProducts(user?.organization_id ?? DEFAULT_ORGANIZATION_ID)
  }, [loadProducts, user?.organization_id])

  const filtered = useMemo(
    () => products.filter((p) => matchesCatalogFilter(p, filter)),
    [products, filter]
  )

  const gridClass =
    gridMode === 'dense'
      ? 'grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-px bg-brand-border'
      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8'

  return (
    <div>
      <div className="relative h-[60vh] min-h-[280px] overflow-hidden isolate">
        {heroImageFailed ? (
          <div
            className="absolute inset-0 bg-gradient-to-br from-brand-charcoal via-brand-black to-brand-surface"
            aria-hidden
          />
        ) : (
          <img
            src={HERO_SRC}
            alt={t('client.home.heroImageAlt')}
            width={1600}
            height={1067}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-[center_30%] motion-safe:animate-fade-in-slow"
            onError={() => setHeroImageFailed(true)}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-black via-brand-black/45 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-black/35 to-transparent h-2/5" />
        <div
          className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,_transparent_35%,_rgba(10,10,10,0.5)_100%)]"
          aria-hidden
        />
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage:
              'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")',
          }}
        />
        <div className="absolute bottom-0 left-0 right-0 p-8 motion-safe:animate-slide-up-sm motion-safe:[animation-delay:180ms] motion-safe:[animation-fill-mode:both]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-gold mb-3">
            {t('client.home.heroSeason')}
          </p>
          <h2 className="text-4xl md:text-5xl font-display font-light text-brand-white leading-tight">
            {t('client.home.heroTitle')}
          </h2>
          <p className="mt-3 text-sm text-brand-gray-light max-w-md leading-relaxed">
            {t('client.home.heroSubtitle')}
          </p>
        </div>
      </div>

      <div className="px-6 pt-8 pb-2 border-b border-brand-border/60 bg-brand-black/80 backdrop-blur-sm sticky top-0 z-10 supports-[backdrop-filter]:bg-brand-black/70">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-gray-light shrink-0">
            {t('client.home.shop')}
          </h3>
          <div className="flex items-center gap-1 p-0.5 border border-brand-border rounded-lg bg-brand-surface/50 shrink-0">
            <button
              type="button"
              onClick={() => setGridMode('spacious')}
              aria-pressed={gridMode === 'spacious'}
              aria-label={t('client.home.gridSpacious')}
              className={`p-2 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40 ${
                gridMode === 'spacious'
                  ? 'text-brand-gold bg-brand-black'
                  : 'text-brand-gray hover:text-brand-white'
              }`}
            >
              <Rows3 className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => setGridMode('dense')}
              aria-pressed={gridMode === 'dense'}
              aria-label={t('client.home.gridCompact')}
              className={`p-2 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40 ${
                gridMode === 'dense'
                  ? 'text-brand-gold bg-brand-black'
                  : 'text-brand-gray hover:text-brand-white'
              }`}
            >
              <LayoutGrid className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
        <div
          className="flex gap-2 overflow-x-auto pb-4 -mx-1 px-1 snap-x snap-mandatory [scrollbar-width:thin]"
          role="tablist"
          aria-label={t('client.home.filtersAria')}
        >
          {FILTER_IDS.map((id) => {
            const active = filter === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(id)}
                className={`snap-start shrink-0 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.15em] border transition-colors rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40 max-w-[200px] text-center leading-tight ${
                  active
                    ? 'border-brand-gold text-brand-gold bg-brand-gold/10'
                    : 'border-brand-border text-brand-gray-light hover:text-brand-white hover:border-brand-gray'
                }`}
              >
                {t(FILTER_LABEL_KEYS[id])}
              </button>
            )
          })}
        </div>
      </div>

      <div className="px-6 py-10 motion-safe:animate-fade-in">
        <div className="flex items-center justify-between mb-8 motion-safe:animate-slide-up-sm">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.3em] text-brand-gray-light">
            {t('client.home.catalog')}
            {filter !== 'all' && (
              <span className="ml-2 text-brand-gold normal-case tracking-normal font-medium">
                · {filtered.length}
              </span>
            )}
          </h3>
          <div className="h-px flex-1 bg-brand-border ml-6" />
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-px bg-brand-border">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 space-y-3">
            <p className="text-lg font-display text-brand-white">{t('client.home.emptyCategory')}</p>
            <p className="text-sm text-brand-gray">{t('client.home.emptyCategoryHint')}</p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="text-xs font-semibold uppercase tracking-widest text-brand-gold hover:underline mt-4"
            >
              {t('client.home.showAll')}
            </button>
          </div>
        ) : (
          <div className={`${gridClass} stagger-fade-in-up`}>
            {filtered.map((product) => (
              <div
                key={product.id}
                className={
                  gridMode === 'dense'
                    ? 'bg-brand-black cursor-pointer group'
                    : 'bg-brand-surface/40 border border-brand-border cursor-pointer group motion-safe:hover:border-brand-gold/35 motion-safe:transition-colors'
                }
                onClick={() =>
                  navigate(`/client/product/${product.id}`, { viewTransition: true })
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    navigate(`/client/product/${product.id}`, { viewTransition: true })
                  }
                }}
                role="button"
                tabIndex={0}
              >
                <div className="aspect-[3/4] overflow-hidden">
                  <img
                    src={product.image_url}
                    alt={product.title}
                    className="w-full h-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
                  />
                </div>
                <div className={gridMode === 'dense' ? 'p-4' : 'p-5'}>
                  <h4 className="text-xs font-semibold uppercase tracking-widest text-brand-white">
                    {product.title}
                  </h4>
                  <p className="mt-1 text-xs text-brand-gray">{formatPrice(product.price)}</p>
                  {product.availability_type === 'preorder' && (
                    <span className="inline-block mt-2 text-[11px] font-semibold uppercase tracking-widest text-brand-gold">
                      {t('client.home.preorderBadge')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

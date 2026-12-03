/**
 * Gallery Context - Era-Based Version
 *
 * Loads the static GALLERY_IMAGES dataset on mount, then merges in the
 * per-image metadata from /data/gallery-enrichments.json (eventName,
 * eventDate, caption, tweetUrl, hashtags, favoriteCount, and the promo
 * photos to leave out). The merge is keyed by mediaKey — extracted from
 * each image's URL stem (`/archive/x/x-{MEDIAKEY}.jpg`) — so the static
 * gallery file stays untouched and the enrichment can be regenerated
 * independently via `node scripts/build-gallery-enrichments.js`.
 *
 * The enrichments are fetched only once something asks for them. That
 * file is ~300 KB (~40 KB gzipped) and most pages show no photos, yet it
 * used to load on every page. useGallery() asks as its consumer mounts,
 * so pages that show photos get them exactly as before; the footer, which
 * is on every page, opts out and asks when it nears the viewport.
 */

import React, { createContext, useContext, useReducer, useCallback, useEffect, useMemo, useState } from 'react';
import { mergeEnrichments } from '../lib/galleryEnrichments';

const ActionTypes = {
  SET_ERA_FILTER: 'SET_ERA_FILTER',
  SET_EVENT_QUERY: 'SET_EVENT_QUERY',
  LOAD_IMAGES: 'LOAD_IMAGES',
  LOAD_GALLERY_DATA: 'LOAD_GALLERY_DATA',
  APPLY_ENRICHMENTS: 'APPLY_ENRICHMENTS',
  CLEAR_FILTERS: 'CLEAR_FILTERS',
  SET_SELECTED_IMAGE: 'SET_SELECTED_IMAGE',
  CLEAR_SELECTED_IMAGE: 'CLEAR_SELECTED_IMAGE',
};

const initialState = {
  images: [],
  filteredImages: [],
  categories: [{ id: 'all', label: 'All Memoria', icon: 'ri-gallery-line' }],
  eras: [],
  filters: {
    era: 'all',
    eventQuery: '',
  },
  isLoading: true,
  error: null,
  selectedImage: null,
  enrichmentsLoaded: false,
  featuredImages: [],
};

const galleryReducer = (state, action) => {
  switch (action.type) {
    case ActionTypes.SET_ERA_FILTER: {
      const newFilters = { ...state.filters, era: action.payload };
      const filtered = applyFilters(state.images, newFilters);
      return { ...state, filters: newFilters, filteredImages: filtered };
    }
    case ActionTypes.SET_EVENT_QUERY: {
      const newFilters = { ...state.filters, eventQuery: action.payload };
      const filtered = applyFilters(state.images, newFilters);
      return { ...state, filters: newFilters, filteredImages: filtered };
    }
    case ActionTypes.CLEAR_FILTERS: {
      const newFilters = { era: 'all', eventQuery: '' };
      return { ...state, filters: newFilters, filteredImages: applyFilters(state.images, newFilters) };
    }
    case ActionTypes.LOAD_IMAGES:
      return { ...state, images: action.payload, filteredImages: action.payload, isLoading: false };
    case ActionTypes.LOAD_GALLERY_DATA: {
      const { images, eras, categories, featuredImages } = action.payload;
      return {
        ...state,
        images,
        filteredImages: applyFilters(images, state.filters),
        eras,
        categories,
        featuredImages,
        isLoading: false,
      };
    }
    case ActionTypes.APPLY_ENRICHMENTS: {
      const enriched = mergeEnrichments(state.images, action.payload);
      return {
        ...state,
        images: enriched,
        filteredImages: applyFilters(enriched, state.filters),
        featuredImages: enriched.filter((img) => img.featured),
        enrichmentsLoaded: true,
      };
    }
    case ActionTypes.SET_SELECTED_IMAGE:
      return { ...state, selectedImage: action.payload };
    case ActionTypes.CLEAR_SELECTED_IMAGE:
      return { ...state, selectedImage: null };
    default:
      return state;
  }
};

const applyFilters = (images, filters) => {
  let result = [...images];
  if (filters.era !== 'all') {
    result = result.filter((img) => img.era === filters.era);
  }
  if (filters.eventQuery && filters.eventQuery.trim()) {
    const q = filters.eventQuery.trim().toLowerCase();
    result = result.filter((img) => {
      const hay = `${img.eventName || img.title || ''} ${img.caption || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }
  // Sort by event date (preferred when available) descending, falling
  // back to upload date so unmatched legacy frames still order sensibly.
  result.sort((a, b) => {
    const da = new Date(a.eventDate || a.date).getTime();
    const db = new Date(b.eventDate || b.date).getTime();
    return db - da;
  });
  return result;
};

const GalleryContext = createContext(null);

export const GalleryProvider = ({ children }) => {
  const [state, dispatch] = useReducer(galleryReducer, initialState);

  const setEraFilter = useCallback((era) => dispatch({ type: ActionTypes.SET_ERA_FILTER, payload: era }), []);
  const setEventQuery = useCallback((q) => dispatch({ type: ActionTypes.SET_EVENT_QUERY, payload: q }), []);
  const clearFilters = useCallback(() => dispatch({ type: ActionTypes.CLEAR_FILTERS }), []);
  const setSelectedImage = useCallback((image) => dispatch({ type: ActionTypes.SET_SELECTED_IMAGE, payload: image }), []);
  const clearSelectedImage = useCallback(() => dispatch({ type: ActionTypes.CLEAR_SELECTED_IMAGE }), []);
  const [enrichmentsWanted, setEnrichmentsWanted] = useState(false);
  const requestEnrichments = useCallback(() => setEnrichmentsWanted(true), []);

  // Lazy-load galleryData — the 168KB image array is dynamically imported
  // so it doesn't block first paint. Entry bundle stays lean; data loads
  // in parallel with React's initial render.
  useEffect(() => {
    let cancelled = false;
    import('../data/galleryData').then((mod) => {
      if (cancelled) return;
      dispatch({
        type: ActionTypes.LOAD_GALLERY_DATA,
        payload: {
          images: mod.GALLERY_IMAGES,
          eras: mod.getAvailableEras(),
          categories: mod.CATEGORIES,
          featuredImages: mod.getFeaturedImages(),
        },
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Enrichments, once asked for. They merge into the loaded images, so this
  // also waits for galleryData; both flags only ever turn true, so it runs
  // once.
  const galleryLoaded = !state.isLoading;
  useEffect(() => {
    if (!enrichmentsWanted || !galleryLoaded) return undefined;
    let cancelled = false;
    // 'no-cache' revalidates via ETag: 'force-cache' kept serving a stale copy,
    // so newly hidden promo photos still showed for returning visitors.
    fetch('/data/gallery-enrichments.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((doc) => {
        if (cancelled || !doc) return;
        dispatch({ type: ActionTypes.APPLY_ENRICHMENTS, payload: doc });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [enrichmentsWanted, galleryLoaded]);

  const contextValue = useMemo(() => ({
    ...state,
    setEraFilter,
    setEventQuery,
    clearFilters,
    setSelectedImage,
    clearSelectedImage,
    requestEnrichments,
    hasFilters: state.filters.era !== 'all' || !!state.filters.eventQuery,
    activeFilterCount:
      (state.filters.era !== 'all' ? 1 : 0) + (state.filters.eventQuery ? 1 : 0),
    totalImages: state.images.length,
    filteredCount: state.filteredImages.length,
  }), [state, setEraFilter, setEventQuery, clearFilters, setSelectedImage, clearSelectedImage, requestEnrichments]);

  return <GalleryContext.Provider value={contextValue}>{children}</GalleryContext.Provider>;
};

/**
 * The gallery state. Asks for the enrichments when the calling component
 * mounts, since captions, event names and the frame counts (which leave out
 * excluded photos) all depend on them. Pass { enrichments: false } to skip
 * that and call requestEnrichments() when they are actually needed.
 */
export const useGallery = ({ enrichments = true } = {}) => {
  const context = useContext(GalleryContext);
  const requestEnrichments = context?.requestEnrichments;
  useEffect(() => {
    if (enrichments && requestEnrichments) requestEnrichments();
  }, [enrichments, requestEnrichments]);
  if (!context) throw new Error('useGallery must be used within a GalleryProvider');
  return context;
};

export default GalleryContext;

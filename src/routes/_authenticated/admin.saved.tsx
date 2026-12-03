import { createFileRoute } from '@tanstack/react-router';
import { SavedLinks } from '@/components/app/SavedLinks';
export const Route=createFileRoute('/_authenticated/admin/saved')({ staticData: { sitemap: false },head:()=>({meta:[{title:'Saved · Postnobill'},{name:'description',content:'Your bookmarked Postnobill links on this device.'},{property:'og:title',content:'Saved links · Postnobill'},{property:'og:description',content:'Return to your bookmarked links.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),component:()=> <SavedLinks savedOnly/>});

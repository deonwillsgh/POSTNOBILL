import { createFileRoute } from '@tanstack/react-router';
import { SavedLinks } from '@/components/app/SavedLinks';
export const Route=createFileRoute('/_authenticated/admin/search')({ staticData: { sitemap: false },head:()=>({meta:[{title:'Search · Postnobill'},{name:'description',content:'Find and bookmark your Postnobill links.'},{property:'og:title',content:'Search your links · Postnobill'},{property:'og:description',content:'Find the links in your creator workspace.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),component:()=> <SavedLinks/>});

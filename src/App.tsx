import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Shell, PageLoader } from './components/layout/Shell';
import Home from './pages/Home';

const NewsList = lazy(() => import('./pages/News').then((m) => ({ default: m.NewsList })));
const NewsDetail = lazy(() => import('./pages/News').then((m) => ({ default: m.NewsDetail })));
const EventsPage = lazy(() => import('./pages/Events').then((m) => ({ default: m.EventsPage })));
const EventPropose = lazy(() => import('./pages/EventPropose').then((m) => ({ default: m.EventPropose })));
const EventDetail = lazy(() => import('./pages/Events').then((m) => ({ default: m.EventDetail })));
const Agenda = lazy(() => import('./pages/Agenda'));
const Tourism = lazy(() => import('./pages/Tourism').then((m) => ({ default: m.Tourism })));
const PlaceDetail = lazy(() => import('./pages/Tourism').then((m) => ({ default: m.PlaceDetail })));
const ItineraryDetail = lazy(() => import('./pages/Tourism').then((m) => ({ default: m.ItineraryDetail })));
const Businesses = lazy(() => import('./pages/Businesses').then((m) => ({ default: m.Businesses })));
const BusinessDetail = lazy(() => import('./pages/Businesses').then((m) => ({ default: m.BusinessDetail })));
const BusinessRegister = lazy(() => import('./pages/Businesses').then((m) => ({ default: m.BusinessRegister })));
const MapPage = lazy(() => import('./pages/MapPage'));
const Weather = lazy(() => import('./pages/Weather'));
const Reports = lazy(() => import('./pages/Reports').then((m) => ({ default: m.Reports })));
const ReportNew = lazy(() => import('./pages/Reports').then((m) => ({ default: m.ReportNew })));
const ReportDetail = lazy(() => import('./pages/Reports').then((m) => ({ default: m.ReportDetail })));
const Assistant = lazy(() => import('./pages/Assistant'));
const ComuniList = lazy(() => import('./pages/Comuni').then((m) => ({ default: m.ComuniList })));
const ComuneDetail = lazy(() => import('./pages/Comuni').then((m) => ({ default: m.ComuneDetail })));
const Explore = lazy(() => import('./pages/Explore'));
const SearchPage = lazy(() => import('./pages/Search'));
const Notices = lazy(() => import('./pages/Notices'));
const Login = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Login })));
const Register = lazy(() => import('./pages/Auth').then((m) => ({ default: m.Register })));
const Profile = lazy(() => import('./pages/Profile'));
const Privacy = lazy(() => import('./pages/Info').then((m) => ({ default: m.Privacy })));
const Accessibility = lazy(() => import('./pages/Info').then((m) => ({ default: m.Accessibility })));
const Sources = lazy(() => import('./pages/Info').then((m) => ({ default: m.Sources })));
const Integrations = lazy(() => import('./pages/Info').then((m) => ({ default: m.Integrations })));
const NotFound = lazy(() => import('./pages/Info').then((m) => ({ default: m.NotFound })));
const AdminApp = lazy(() => import('./pages/admin/AdminApp'));

export default function App() {
  return (
    <Routes>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<PageLoader />}>
            <AdminApp />
          </Suspense>
        }
      />
      <Route element={<Shell />}>
        <Route index element={<Home />} />
        <Route path="notizie" element={<NewsList />} />
        <Route path="notizie/:id" element={<NewsDetail />} />
        <Route path="eventi" element={<EventsPage />} />
        <Route path="eventi/proponi" element={<EventPropose />} />
        <Route path="eventi/:id" element={<EventDetail />} />
        <Route path="agenda" element={<Agenda />} />
        <Route path="turismo" element={<Tourism />} />
        <Route path="turismo/luoghi/:id" element={<PlaceDetail />} />
        <Route path="turismo/itinerari/:id" element={<ItineraryDetail />} />
        <Route path="attivita" element={<Businesses />} />
        <Route path="attivita/registra" element={<BusinessRegister />} />
        <Route path="attivita/:id" element={<BusinessDetail />} />
        <Route path="mappa" element={<MapPage />} />
        <Route path="meteo" element={<Weather />} />
        <Route path="segnalazioni" element={<Reports />} />
        <Route path="segnalazioni/nuova" element={<ReportNew />} />
        <Route path="segnalazioni/:code" element={<ReportDetail />} />
        <Route path="assistente" element={<Assistant />} />
        <Route path="comuni" element={<ComuniList />} />
        <Route path="comuni/:slug" element={<ComuneDetail />} />
        <Route path="esplora" element={<Explore />} />
        <Route path="cerca" element={<SearchPage />} />
        <Route path="avvisi" element={<Notices />} />
        <Route path="accedi" element={<Login />} />
        <Route path="registrati" element={<Register />} />
        <Route path="profilo" element={<Profile />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="accessibilita" element={<Accessibility />} />
        <Route path="fonti" element={<Sources />} />
        <Route path="integrazioni" element={<Integrations />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

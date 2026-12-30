import { AppProvider, useApp } from './store';
import { AdminScreen } from './screens/AdminScreen';
import { BillFormatScreen } from './screens/BillFormatScreen';
import { BillsScreen } from './screens/BillsScreen';
import { DirectoryScreen } from './screens/DirectoryScreen';
import { DocumentsScreen } from './screens/DocumentsScreen';
import { HomeDashboardScreen } from './screens/HomeDashboardScreen';
import { LandingScreen } from './screens/LandingScreen';
import { NewBillScreen } from './screens/NewBillScreen';
import { PhotoScanScreen } from './screens/PhotoScanScreen';
import { RecordsScreen } from './screens/RecordsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SignInOnboardingScreen } from './screens/SignInOnboardingScreen';

function ScreenRouter() {
  const { activeScreen, toast } = useApp();

  let screen = <LandingScreen />;
  switch (activeScreen) {
    case 'landing':
      screen = <LandingScreen />;
      break;
    case 'auth':
      screen = <SignInOnboardingScreen />;
      break;
    case 'home':
      screen = <HomeDashboardScreen />;
      break;
    case 'records':
      screen = <RecordsScreen />;
      break;
    case 'new-bill':
      screen = <NewBillScreen />;
      break;
    case 'photo-scan':
      screen = <PhotoScanScreen />;
      break;
    case 'bills':
      screen = <BillsScreen />;
      break;
    case 'directory':
      screen = <DirectoryScreen />;
      break;
    case 'settings':
      screen = <SettingsScreen />;
      break;
    case 'admin':
      screen = <AdminScreen />;
      break;
    case 'documents':
      screen = <DocumentsScreen />;
      break;
    case 'bill-format':
      screen = <BillFormatScreen />;
      break;
  }

  return (
    <>
      {screen}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-on-surface text-surface px-4 py-2.5 rounded-md font-label text-label-md font-semibold shadow-sm whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <ScreenRouter />
    </AppProvider>
  );
}

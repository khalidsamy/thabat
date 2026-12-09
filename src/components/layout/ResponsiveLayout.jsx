import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import ChatAssistant from '../ChatAssistant';
import ErrorBoundary from '../ErrorBoundary';
import Sidebar from '../Sidebar';
import Navbar from '../Navbar';
import MobileTabBar from './MobileTabBar';

// Phone shell: a compact top bar, the page, a docked tab bar and the assistant.
// Nothing else floats over the content. On desktop the sidebar carries navigation
// and the tab bar is hidden.
const ResponsiveLayout = () => {
  const { pathname } = useLocation();
  // Screens that dock a player above the tab bar need extra room at the bottom.
  const hasDockedPlayer =
    pathname.startsWith('/dashboard/listen') || pathname.startsWith('/dashboard/recite');

  return (
    <div className="page-shell flex min-h-dvh overflow-hidden bg-background">
      <Sidebar />

      <div className="relative flex min-h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        <Navbar />

        <main className="relative h-full flex-1 overflow-y-auto overflow-x-hidden">
          <div
            className={`mx-auto w-full max-w-[1600px] px-4 py-3 sm:px-6 sm:py-6 lg:px-10 lg:py-8 ${
              hasDockedPlayer ? 'page-safe-bottom page-safe-bottom--player' : 'page-safe-bottom'
            }`}
          >
            <Suspense
              fallback={
                <div className="flex min-h-[50dvh] items-center justify-center" role="status" aria-live="polite">
                  <div className="h-7 w-7 animate-spin rounded-full border-2 border-[color:var(--theme-border-strong)] border-t-[color:var(--theme-accent)]" />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </div>
        </main>

        <MobileTabBar />
        <ErrorBoundary silent>
          <ChatAssistant />
        </ErrorBoundary>
      </div>
    </div>
  );
};

export default ResponsiveLayout;

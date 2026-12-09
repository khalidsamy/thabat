import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import ChatAssistant from '../ChatAssistant';
import ErrorBoundary from '../ErrorBoundary';
import Sidebar from '../Sidebar';
import Navbar from '../Navbar';
import FloatingAssistantMenu from '../FloatingAssistantMenu';

// FloatingFAB removed — FloatingAssistantMenu is the sole mobile navigation surface.
// Having two floating buttons on screen at once creates a confusing UX hierarchy.
const ResponsiveLayout = () => (
  <div className="page-shell flex min-h-dvh overflow-hidden bg-background">
    <Sidebar />

    <div className="relative flex min-h-dvh min-w-0 flex-1 flex-col overflow-hidden">
      <Navbar />

      <main className="relative h-full flex-1 overflow-y-auto overflow-x-hidden">
        <div className="page-safe-bottom mx-auto w-full max-w-[1600px] px-4 py-4 sm:px-6 sm:py-6 lg:px-12 lg:py-8">
          <Suspense
            fallback={
              <div className="flex min-h-[50dvh] items-center justify-center" role="status" aria-live="polite">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </div>
      </main>

      <FloatingAssistantMenu />
      <ErrorBoundary silent>
        <ChatAssistant />
      </ErrorBoundary>
    </div>
  </div>
);

export default ResponsiveLayout;

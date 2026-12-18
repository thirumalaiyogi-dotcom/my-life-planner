import Nav from "@/components/Nav";
import AddMenu from "@/components/AddMenu";
import ClientOnly from "@/components/ClientOnly";
import { ToastProvider } from "@/components/Toast";
import { ConfirmProvider } from "@/components/Confirm";
import OfflineBanner from "@/components/OfflineBanner";
import PageTransition from "@/components/PageTransition";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <Nav />
        <ClientOnly><AddMenu /></ClientOnly>
        <main className="pb-32 md:pb-12 md:pl-[17rem]">
          <OfflineBanner />
          <div className="mx-auto w-full max-w-2xl lg:max-w-3xl px-3 min-[360px]:px-4 sm:px-6 pt-6 sm:pt-8">
            <ClientOnly><PageTransition>{children}</PageTransition></ClientOnly>
          </div>
        </main>
      </ConfirmProvider>
    </ToastProvider>
  );
}

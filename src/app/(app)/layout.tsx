import Nav from "@/components/Nav";
import ClientOnly from "@/components/ClientOnly";
import { ToastProvider } from "@/components/Toast";
import OfflineBanner from "@/components/OfflineBanner";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <Nav />
      <main className="pb-28 md:pb-10 md:pl-56">
        <OfflineBanner />
        <div className="mx-auto w-full max-w-3xl px-5 pt-7"><ClientOnly>{children}</ClientOnly></div>
      </main>
    </ToastProvider>
  );
}

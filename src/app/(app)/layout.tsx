import Nav from "@/components/Nav";
import ClientOnly from "@/components/ClientOnly";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Nav />
      <main className="pb-28 md:pb-10 md:pl-56">
        <div className="mx-auto w-full max-w-3xl px-5 pt-7"><ClientOnly>{children}</ClientOnly></div>
      </main>
    </>
  );
}

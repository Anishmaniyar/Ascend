import Footer from "@/components/layout/Footer";

export default function MarketingLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";

export default function MarketingLayout({ children }) {
  return (
    <div className="lb-page">
      <Navbar />
      <main>{children}</main>
      <Footer />
    </div>
  );
}

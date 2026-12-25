import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  variable: "--font-poppins",
  display: "swap",
  weight: ["300", "400", "500", "600"],
});

export const metadata = {
  title: "Ascend — Practice with purpose",
  description:
    "A focused aptitude practice platform for mastering topics, company tests, and the skills that matter.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={poppins.variable}>
      <head />
      <body>{children}</body>
    </html>
  );
}

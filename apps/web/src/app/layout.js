import { Poppins } from "next/font/google";
import "./globals.css";

/* Poppins — the single typeface for the Snap editorial console.
   Tight negative tracking on headings is applied in styles/base.css. */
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

const themeScript = `(function () {
  try {
    var stored = localStorage.getItem("theme");
    var dark =
      stored === "dark" ||
      (!stored && window.matchMedia("(prefers-color-scheme: dark)").matches);
    if (dark) document.documentElement.classList.add("dark");
  } catch (e) {}
})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={poppins.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}

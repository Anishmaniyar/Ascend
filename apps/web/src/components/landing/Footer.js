import Link from "next/link";
import Brand from "./Brand";

const ASCII = String.raw`
 █████╗ ███████╗ ██████╗███████╗███╗   ██╗██████╗ 
██╔══██╗██╔════╝██╔════╝██╔════╝████╗  ██║██╔══██╗
███████║███████╗██║     █████╗  ██╔██╗ ██║██║  ██║
██╔══██║╚════██║██║     ██╔══╝  ██║╚██╗██║██║  ██║
██║  ██║███████║╚██████╗███████╗██║ ╚████║██████╔╝
╚═╝  ╚═╝╚══════╝ ╚═════╝╚══════╝╚═╝  ╚═══╝╚═════╝ 
`;

const COLUMNS = [
  {
    heading: "Product",
    links: [
      { label: "How it works", href: "#how-it-works" },
      { label: "For learners", href: "#learners" },
      { label: "For placement cells", href: "#teams" },
      { label: "The loop", href: "#loop" },
    ],
  },
  {
    heading: "Practice",
    links: [
      { label: "Topics", href: "/register" },
      { label: "Company sheets", href: "/register" },
      { label: "Contests", href: "/register" },
      { label: "Leaderboards", href: "/register" },
    ],
  },
  {
    heading: "Account",
    links: [
      { label: "Sign in", href: "/login" },
      { label: "Create account", href: "/register" },
      { label: "Placement console", href: "/admin-login" },
      { label: "Dashboard", href: "/dashboard" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="lb-footer">
      <div className="lb-container lb-footer__inner">
        <div className="lb-footer__top">
          <div className="lb-footer__brand">
            <Brand />
            <p>
              A calm aptitude preparation workspace for learners and placement
              cells — topic practice, company sheets, timed contests and
              progress in one place.
            </p>
          </div>

          <div className="lb-footer__cols">
            {COLUMNS.map((column) => (
              <div key={column.heading} className="lb-footer__col">
                <h3>{column.heading}</h3>
                <ul>
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href}>{link.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="lb-footer__bottom">
          <span>© 2026 Ascend</span>
          <div className="lb-footer__legal">
            <a href="#top">Privacy</a>
            <a href="#top">Terms</a>
            <a href="mailto:hello@ascend.app">Contact</a>
          </div>
          <a href="#top" className="lb-footer__toplink">
            Back to top ↑
          </a>
        </div>

        <pre className="lb-footer__ascii" aria-hidden="true">
          {ASCII}
        </pre>
      </div>
    </footer>
  );
}

import { useLocation } from "react-router-dom";
import Team from "./Team.jsx";

export default function Footer() {
  const { pathname } = useLocation();

  // the login page already shows the team under the logo, so it only gets a thin line
  if (pathname === "/login") {
    return <footer className="footer slim"><p className="footer-copy">© 2026 Autowise Motors</p></footer>;
  }

  return (
    <footer className="footer">
      <img className="footer-logo" src="/images/logo-sm.png" alt="Autowise Motors" width="200" height="153" loading="lazy" />
      <p className="footer-by">Made by</p>
      <Team />
      <p className="footer-copy">© 2026 Autowise Motors · Cars · Service · Trading · Test drive</p>
    </footer>
  );
}

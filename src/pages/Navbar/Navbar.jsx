import { BiEnvelope, BiLogoGithub, BiLogoLinkedin } from "react-icons/bi";
import playStockSync from "../../playStockSync.js";
import "./Navbar.css";

export default function Navbar() {
  return (
    <nav className="navbar" aria-label="Navegação principal">
      <div className="navContent">
        <a className="navLogo" href="#inicio" aria-label="Erik Ferreira, início">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="32" height="32" />
        </a>

        <div className="navLinks">
          <a href="#inicio">Início</a>
          <a href="#sobre">Sobre</a>
          <a href="#projetos" onClick={playStockSync}>Projetos</a>
          <a href="#contato">Contato</a>
        </div>

        <div className="navLinksSocial">
          <a href="https://github.com/ErikFerreira1" target="_blank" rel="noreferrer" aria-label="GitHub">
            <BiLogoGithub />
          </a>
          <a href="https://www.linkedin.com/in/erik-ferreira-b2287a285/" target="_blank" rel="noreferrer" aria-label="LinkedIn">
            <BiLogoLinkedin />
          </a>
          <a href="mailto:erikferreira03@outlook.com" aria-label="E-mail">
            <BiEnvelope />
          </a>
        </div>
      </div>
    </nav>
  );
}

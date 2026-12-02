import { useLayoutEffect, useState } from "react";
import { BiEnvelope, BiLogoGithub, BiLogoLinkedin, BiUpArrowAlt } from "react-icons/bi";
import Navbar from "./pages/Navbar/Navbar.jsx";
import Background from "./components/Background.jsx";
import Home from "./pages/Home/Home.jsx";
import About from "./pages/About/About.jsx";
import Projects from "./pages/Projects/Projects.jsx";
import "./App.css";

const previousSections = {
  "#/": "inicio",
  "#/projects": "projetos",
  "#/about": "sobre",
};

export default function App() {
  const [loading, setLoading] = useState(true);
  useLayoutEffect(() => {
    function restorePreviousSection() {
      const previousSection = previousSections[window.location.hash.toLowerCase()];
      if (!previousSection) return false;

      window.history.replaceState(null, "", `#${previousSection}`);
      document.getElementById(previousSection)?.scrollIntoView({ behavior: "instant" });
      return true;
    }

    if (!restorePreviousSection()) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    }
    window.addEventListener("hashchange", restorePreviousSection);
    return () => window.removeEventListener("hashchange", restorePreviousSection);
  }, []);

  return (
    <>
      <Background onLoadingChange={setLoading} />
      <div className="portfolioContent" inert={loading ? "" : undefined} aria-hidden={loading || undefined}>
      <Navbar />
      <main>
        <Home />
        <About />
        <Projects />
      </main>
      <footer id="contato" className="portfolioContact">
        <div className="contactPanel">
          <div className="contactIntro">
            <h2>Contato</h2>
            <a className="contactEmail" href="mailto:erikferreira03@outlook.com">
              <BiEnvelope aria-hidden="true" />
              erikferreira03@outlook.com
            </a>
          </div>
          <div className="contactProfiles">
            <a href="https://github.com/ErikFerreira1" target="_blank" rel="noreferrer">
              <BiLogoGithub aria-hidden="true" /> GitHub
            </a>
            <a href="https://www.linkedin.com/in/erik-ferreira-b2287a285/" target="_blank" rel="noreferrer">
              <BiLogoLinkedin aria-hidden="true" /> LinkedIn
            </a>
          </div>
        </div>
        <a className="contactTop" href="#inicio">Voltar ao início <BiUpArrowAlt aria-hidden="true" /></a>
        <p className="planetCredits">Texturas: <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noreferrer">Solar System Scope</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> · adaptadas</p>
      </footer>
      </div>
    </>
  );
}

import { BiChevronDown } from "react-icons/bi";
import playStockSync from "../../playStockSync.js";
import "./Home.css";

export default function Home() {
  return (
    <section id="inicio" className="homeSpotlight" aria-labelledby="intro-title">
      <header className="homeSpotlightIntro">
        <div className="homeIntroText">
          <p className="homeWelcome">Bem-vindo ao meu portfólio!</p>
          <h1 id="intro-title">Me chamo <strong className="textShine">Erik Ferreira.</strong></h1>
          <p className="homeSpecialty">Desenvolvedor <strong className="textShine">back-end Java.</strong></p>
        </div>
        <a className="featuredProjectLink" href="#stocksync" onClick={playStockSync}>
          Projeto de destaque
          <span className="featuredProjectIcon" aria-hidden="true"><BiChevronDown /></span>
        </a>
      </header>
    </section>
  );
}

import type { ReactNode } from 'react';
import { CardsIcon, JoinIcon } from './Icons';
import PracticeHand from './PracticeHand';

interface LandingHeroProps {
  onCreate?: () => void;
  onJoin?: () => void;
  children?: ReactNode;
}

export function LandingHero({ onCreate, onJoin, children }: LandingHeroProps) {
  const createLabel = <><CardsIcon className="size-5" />Crear mesa</>;
  const joinLabel = <><JoinIcon className="size-5" />Unirme con código</>;

  return <div className="trucardo-landing">
    <header className="landing-masthead">
      <a className="landing-logo" href="/" aria-label="Trucardo, inicio">
        <span className="landing-logo-mark"><CardsIcon /></span>
        <span>TRUCARDO</span>
      </a>
      <a className="landing-nav" href="#guia-de-truco">Cómo se juega <span aria-hidden="true">↘</span></a>
    </header>
    <main>
      <div className="landing-hero">
        <div className="landing-intro">
          <p className="landing-kicker">TRUCO ARGENTINO ONLINE</p>
          <h1>El truco de siempre, <em>con tus amigos.</em></h1>
          <p className="landing-description">Armá una mesa, compartí el enlace y repartí. Cada quien juega desde su celular. Sin cuenta ni descargas.</p>
          <div className="landing-actions">
            {onCreate
              ? <button type="button" className="landing-action landing-action-primary" onClick={onCreate}>{createLabel}</button>
              : <a className="landing-action landing-action-primary" href="/?crear=1">{createLabel}</a>}
            {onJoin
              ? <button type="button" className="landing-action landing-action-secondary" onClick={onJoin}>{joinLabel}</button>
              : <a className="landing-action landing-action-secondary" href="/?unirme=1">{joinLabel}</a>}
          </div>
          <a className="landing-practice-link" href="#mano-de-prueba"><span aria-hidden="true">↘</span> Probar una mano sin código</a>
        </div>
        <div id="mano-de-prueba" className="landing-demo">
          <PracticeHand />
          <noscript><p>Activá JavaScript para jugar la mano de prueba.</p></noscript>
        </div>
      </div>
      <div id="guia-de-truco" className="landing-learning">{children}</div>
    </main>
    <footer className="landing-footer"><b>TRUCARDO</b><span>Sin registro · Sin anuncios</span></footer>
  </div>;
}

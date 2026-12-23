'use client';
import { useRef } from 'react';
import { useVisible } from '../motion';
import { AiWordCycle } from './ai-words';
import { FootageToggle, SkyFootage, useFootagePlaying } from './footage';

export function HomeTop() {
  const hero = useRef<HTMLElement>(null);
  const visible = useVisible(hero, 0.01);
  const { playing, toggle } = useFootagePlaying();

  return (
    <section
      className="m-film m-hero m-real-hero"
      data-scene
      data-tone="film"
      ref={hero}
      aria-labelledby="m-title"
    >
      <div className="m-film-media" aria-hidden="true">
        <SkyFootage playing={playing && visible} />
        <span className="m-film-scrim" />
      </div>
      <div className="m-film-content">
        <div className="m-real-copy">
          <h1 id="m-title" className="m-mark" lang="en">
            Molis AI
          </h1>
          <AiWordCycle />
        </div>
        <div className="m-real-foot">
          <FootageToggle playing={playing} toggle={toggle} />
        </div>
      </div>
    </section>
  );
}

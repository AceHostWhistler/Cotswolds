import React, { useState } from 'react';
import { Play } from 'lucide-react';
import ResponsivePhoto from './ResponsivePhoto';

type Props = {
  /** Reel shortcode, e.g. "DOHZs2BksAZ". */
  reelId: string;
  poster: string;
  title: string;
  subtitle?: string;
  credit?: string;
};

/**
 * A clean poster card for an Instagram reel. Clicking play swaps in Instagram's
 * player, cropped so its header, likes and comments don't show.
 */
export default function InstagramReelCard({ reelId, poster, title, subtitle, credit }: Props) {
  const [playing, setPlaying] = useState(false);
  const permalink = `https://www.instagram.com/reel/${reelId}/`;

  return (
    <figure className="reel-card">
      <div className="reel-card__frame">
        {playing ? (
          <div className="reel-card__crop">
            <iframe
              src={`https://www.instagram.com/reel/${reelId}/embed/?autoplay=1`}
              title={title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              scrolling="no"
              className="reel-card__iframe"
            />
          </div>
        ) : (
          <button type="button" className="reel-card__poster" onClick={() => setPlaying(true)} aria-label={`Play: ${title}`}>
            <ResponsivePhoto
              src={poster}
              alt=""
              className="absolute inset-0 w-full h-full"
              imgClassName="absolute inset-0 w-full h-full object-cover"
              layout="content"
            />
            <span className="reel-card__shade" aria-hidden="true" />
            <span className="reel-card__play" aria-hidden="true">
              <Play size={30} strokeWidth={1.5} fill="currentColor" />
            </span>
            <span className="reel-card__caption">
              <span className="reel-card__title">{title}</span>
              {subtitle && <span className="reel-card__subtitle">{subtitle}</span>}
            </span>
          </button>
        )}
      </div>
      <figcaption className="reel-card__credit">
        {credit && <span>{credit}</span>}
        <a href={permalink} target="_blank" rel="noopener noreferrer">
          Watch on Instagram
        </a>
      </figcaption>
    </figure>
  );
}

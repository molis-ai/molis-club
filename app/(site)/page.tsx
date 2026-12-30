import { homeFilm } from '../../content/site/home-film';
import { pageMetadata } from '../../lib/site';
import { HomeFilm } from '../_site/home/film-home';

export const metadata = pageMetadata(
  homeFilm.meta.title,
  homeFilm.meta.description,
  '/',
);

export default function Home() {
  return <HomeFilm />;
}

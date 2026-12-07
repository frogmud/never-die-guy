import comicContent from 'virtual:ndg-wiki';
import { Navigate, useParams } from 'react-router-dom';
import { ComicArticle } from './comic/ComicWiki';
import { WikiNotFound } from './templates/WikiNotFound';
import { listName } from './comic/groups';
import { PAGE_TITLES, inDiepedia, usePageTitle } from '../../data/page-titles';

export function WikiEntity() {
  const { category, id } = useParams();
  const article = comicContent.articles.find(
    (a) => a.id === id && a.category === category
  );
  // The article's own name, as its heading shows it (a redirect below sets
  // this for a moment before the page it lands on sets its own).
  usePageTitle(article ? inDiepedia(listName(article)) : PAGE_TITLES.notFound);
  if (category === 'reading-paths') return <Navigate to="/wiki/issues" replace />;
  if (category === 'reference' && id === 'supporting-appearances') return <Navigate to="/wiki/reference" replace />;
  // Keyed on the route so a new article mounts fresh: no image, scroll or
  // toggle state carries over from the one before.
  if (article) return <ComicArticle key={`${category}/${id}`} article={article} />;
  // A category rename (characters to reference, factions to organizations)
  // leaves old links behind. When exactly one article carries the id under
  // another category, that is where the link meant to go.
  const moved = comicContent.articles.filter((a) => a.id === id);
  if (moved.length === 1) return <Navigate to={moved[0].route} replace />;
  return <WikiNotFound slug={id} category={category} />;
}

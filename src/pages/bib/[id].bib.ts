import type { APIRoute, GetStaticPaths } from 'astro';
import { bibtex, works, type Work } from '../../data/works';

export const getStaticPaths = (() => works.filter(bibtex).map(work => ({
  params: { id: work.id }, props: { work },
}))) satisfies GetStaticPaths;

export const GET: APIRoute<{ work: Work }> = ({ props: { work } }) =>
  new Response(bibtex(work), {
    headers: {
      'Content-Type': 'application/x-bibtex; charset=utf-8',
      'Content-Disposition': `attachment; filename="${work.id}.bib"`,
    },
  });

import { tracks } from '../catalog'
const raws = import.meta.glob<string>('../lessons/*.mdx', {
  query: '?raw',
  import: 'default',
  eager: true,
})
export function GET() {
  return new Response(
    JSON.stringify(
      tracks.flatMap((t) => [
        { label: t.name, href: t.href, track: 'Parcours ' + t.id.toUpperCase(), text: '' },
        ...t.items.map((l) => ({
          label: l.title,
          href: l.href,
          track: t.name + ' › ' + l.module,
          text: raws['../lessons/' + l.id + '.mdx'],
        })),
      ]),
    ),
  )
}

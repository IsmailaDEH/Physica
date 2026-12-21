type Entry = { id: string; title: string; href: string; position: string; info: string }
const lesson = document.querySelector<HTMLTemplateElement>('#lesson-template')!
const cards = document.querySelector<HTMLTemplateElement>('#track-template')!
const catalogue: Entry[] = JSON.parse(lesson.dataset.catalogue!)
const cardList = document.getElementById('saved-tracks')!
const lessonList = document.getElementById('saved-lessons')!

function markSaved(row: Element, id: string, name: string) {
  const button = row.querySelector<HTMLButtonElement>('.save')!
  button.dataset.fav = id
  button.ariaPressed = 'true'
  button.title = 'Retirer des favoris'
  button.setAttribute('aria-label', button.title + ' · ' + name)
}

// Only the user's selection enters the live document. Templates never load images.
export function render(favorites: string[], done: string[]) {
  const ids = new Set(favorites)
  const tracks = document.createDocumentFragment()
  const lessons = document.createDocumentFragment()
  for (const card of cards.content.querySelectorAll('.card')) {
    const id = card.querySelector<HTMLElement>('[data-fav]')!.dataset.fav!
    if (!ids.has(id)) continue
    const copy = document.importNode(card, true)
    markSaved(copy, id, card.querySelector('h3')!.textContent!)
    tracks.append(copy)
  }
  for (const entry of catalogue) {
    if (!ids.has(entry.id)) continue
    const row = document.importNode(lesson.content.firstElementChild!, true) as HTMLElement
    row.dataset.lesson = entry.id
    row.classList.toggle('done', done.includes(entry.id))
    row.querySelector('a')!.href = entry.href
    row.querySelector('.num span')!.textContent = entry.position
    row.querySelector('.grow')!.prepend(entry.title)
    row.querySelector('small')!.textContent = entry.info
    markSaved(row, entry.id, entry.title)
    lessons.append(row)
  }
  cardList.replaceChildren(tracks)
  lessonList.replaceChildren(lessons)
  document.getElementById('empty')!.hidden = !!(
    cardList.childElementCount || lessonList.childElementCount
  )
}

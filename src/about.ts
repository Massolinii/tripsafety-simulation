/** The name of the game. The page title in index.html is the only other place that has it. */
export const NAME = { title: 'Panic Passport', subtitle: 'Bon Voyage!', about: 'A pixel art game about keeping business travellers safe' }

export const AUTHOR = { name: 'Massimiliano Esposito', nick: 'massolinii', site: 'https://massolinii.it', code: 'https://github.com/Massolinii/tripsafety-simulation' }

/** Hello to whoever opens the console. */
export function sign() {
  const letters = [
    '█▄ ▄█ █▀▀',
    '█ ▀ █ █▀▀',
    '▀   ▀ ▀▀▀',
  ].join('\n')
  console.log(`%c${letters}\n%cDrawn and coded by ${AUTHOR.name}\n${AUTHOR.site}\n\nPsst: type my nickname while you play.`, 'color:#ffcf57;font:16px/1 monospace', 'color:#84e7bf;font:14px monospace')
}

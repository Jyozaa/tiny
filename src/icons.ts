const paths = {
  menu: 'M3 5h18M3 12h18M3 19h18',
  down: 'M6 9l6 6 6-6',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  sound: 'M3 9h4l6-5v16l-6-5H3z M16 8q4 4 0 8M19 5q6 7 0 14',
  mute: 'M3 9h4l6-5v16l-6-5H3z M17 9l6 6m0-6-6 6',
  hour: 'M4 2h16M4 22h16M6 2v3c0 4 6 5 6 7s-6 3-6 7v3m12-20v3c0 4-6 5-6 7s6 3 6 7v3M9 7h6m-6 11h6',
  undo: 'M8 4 3 9l5 5M4 9h11a5.5 5.5 0 1 1 0 11h-4',
  redo: 'M16 4l5 5-5 5m4-5H9a5.5 5.5 0 1 0 0 11h4',
  help: 'M6.8 7a5.2 5 0 1 1 7.3 4.5Q12 12.5 12 15m0 5v.3',
  pointer: 'M3 2 21 12l-8 1 4.5 7-3.6 2-4.3-7-4.6 6z',
  close: 'M5 5l14 14M5 19 19 5',
  copy: 'M9 8h11v13H9zM5 16H3V3h12v2',
  delete: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  play: 'M6 3 21 12 6 21z',
  pause: 'M8 5v14m8-14v14',
  reset: 'M4 11a8 8 0 1 1 2 6M4 4v7h7',
  skip: 'M4 5l12 7-12 7zM19 5v14',
  settings: 'M3 6h7m4 0h7M3 12h2m4 0h12M3 18h11m4 0h3M10 4v4m-1 2v4m5 2v4',
  eye: 'M2 12Q12-3 22 12 12 27 2 12M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
  camera: 'M3 6h5l2-3h4l2 3h5v14H3zM16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  back: 'M10 5l-7 7 7 7M3 12h18',
  repeat: 'M4 11V8q0-3 3-3h13m-4-3 4 3-4 4M20 13v3q0 3-3 3H4m4-4-4 4 4 3',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
}
export type Icon = keyof typeof paths
export function icon(name: Icon) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${['pointer', 'play'].includes(name) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${name === 'pointer' ? 1 : 2.1}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}

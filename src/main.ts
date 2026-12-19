import '@fontsource/lora/latin-600.css'
import '@fontsource/nunito/latin-700.css'
import './style.css'
import { Library } from './storage'
import { Editor } from './editor'
import { ui } from './ui'

const library = new Library()
const world = await library.open()
const canvas = document.querySelector('canvas')!
if (!canvas.getContext('webgl2', { antialias: true, alpha: false })) {
  document.querySelector('main')!.innerHTML =
    '<output class="surface">Enable WebGL 2 and reload to open Briar Glen.</output>'
} else ui(new Editor(library, world, canvas))

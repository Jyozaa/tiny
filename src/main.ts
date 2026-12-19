import {Stage} from './scene'
import {createWorld} from './world'
import './style.css'
new Stage(document.querySelector('canvas')!,createWorld())

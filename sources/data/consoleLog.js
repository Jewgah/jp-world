import * as THREE from 'three/webgpu'

const text = `
╔═ Jordan Perez ════════╗
║ Thanks for opening the console, fellow developer!
║ I'm Jordan, a full stack engineer. This drivable world is my playground portfolio.
╚═══════════════════════╝

╔═ Links ═══════════════╗
║ Site     : https://jordanperez.dev
║ GitHub   : https://github.com/Jewgah
║ LinkedIn : https://www.linkedin.com/in/jordan-buddy-perez/
║ Mail     : jordanlloydperez@gmail.com
╚═══════════════════════╝

╔═ Credits ═════════════╗
║ World engine by Bruno Simon (folio-2025, MIT): https://github.com/brunosimon/folio-2025
║ The world, physics, art and music come from his project. I swapped in my own content.
║ Three.js (release: ${THREE.REVISION}) : https://threejs.org/
║ Rapier (physics)     : https://rapier.rs/
║ Howler.js (audio)    : https://howlerjs.com/
║ Music by Kounine (CC0): https://linktr.ee/Kounine
╚═══════════════════════╝

╔═ Debug ═══════════════╗
║ Add #debug at the end of the URL and reload to open the debug mode.
║ Press [V] to toggle the free camera.
╚═══════════════════════╝
`
let finalText = ''
let finalStyles = []
const stylesSet = {
    letter: 'color: #ffffff; font: 400 1em monospace;',
    pipe: 'color: #D66FFF; font: 400 1em monospace;',
}
let currentStyle = null
for(let i = 0; i < text.length; i++)
{
    const char = text[i]

    const style = char.match(/[╔║═╗╚╝╔╝]/) ? 'pipe' : 'letter'
    if(style !== currentStyle)
    {
        currentStyle = style
        finalText += '%c'

        finalStyles.push(stylesSet[currentStyle])
    }
    finalText += char
}

export default [finalText, ...finalStyles]
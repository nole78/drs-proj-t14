/**
 * Drops one water ring into `layer` at (x, y), in px from the layer's top left corner. The ring is
 * styled by `className` in index.css (`.pointer-ripple`), spreads, fades and removes itself; past
 * `max` rings the oldest goes first.
 */
export function dropRipple(layer: HTMLElement, x: number, y: number, size: number, className = 'pointer-ripple', max = 18) {
  const ring = document.createElement('span')
  ring.className = className
  ring.style.left = `${x}px`
  ring.style.top = `${y}px`
  ring.style.width = `${size}px`
  ring.style.height = `${size}px`
  ring.addEventListener('animationend', () => ring.remove(), { once: true })
  layer.append(ring)
  while (layer.childElementCount > max) layer.firstElementChild?.remove()
}

/**
 * The coin.
 *
 * Drawn as a path with none of its arcs quite matching, so it reads as
 * something inked by hand in a margin rather than as an icon. Inline SVG
 * rather than a glyph because there is no font here to take one from.
 */
export function coinMark(size = 18): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 22 22');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.style.flex = '0 0 auto';
  svg.style.opacity = '0.9';

  const rim = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  // Four asymmetric arcs. A perfect circle here is instantly a UI icon.
  rim.setAttribute(
    'd',
    'M11 2.2 C15.6 2.1 19.9 5.9 19.8 11.2 C19.7 16.1 15.9 19.9 10.8 19.8 C6.1 19.7 2.2 15.8 2.3 10.9 C2.4 6.2 6.3 2.3 11 2.2 Z',
  );
  rim.setAttribute('fill', '#e3ab45');
  rim.setAttribute('stroke', '#6b431c');
  rim.setAttribute('stroke-width', '1.7');
  rim.setAttribute('stroke-linecap', 'round');

  const face = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  face.setAttribute('d', 'M8.4 11.4 C9.6 8.6 12.6 8.4 13.8 10.6 C12.9 13.6 9.6 13.9 8.4 11.4 Z');
  face.setAttribute('fill', '#6b431c');

  svg.appendChild(rim);
  svg.appendChild(face);
  return svg;
}

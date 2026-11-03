import gsap from "gsap";

/*!
 * Adapted from Codrops RapidLayersAnimation, Revealer.createTimeline().
 * Copyright (c) 2009 - 2020 Codrops (https://tympanus.net/codrops)
 * https://github.com/codrops/RapidLayersAnimation/blob/master/src/js/revealer.js
 * Fullscreen layers and the final content reveal, adapted to the site's materials.
 *
 * MIT License
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
type ImageLayer = { el: HTMLElement; image: HTMLElement };

export function createPageReveal(layers: ImageLayer[], items: HTMLElement[], base: HTMLElement) {
  const timeline = gsap.timeline({ paused: true });
  const duration = 1;
  const panelDelay = .15;
  for (let index = 0; index < layers.length; index++) {
    timeline.to([layers[index].el, layers[index].image], {
      duration, ease: "power2.inOut", y: 0,
    }, panelDelay * index);
  }
  const last = layers[layers.length - 1];
  timeline.addLabel("halfway", panelDelay * (layers.length - 1) + duration)
    .set([...layers.slice(0, -1).map(layer => layer.el), base], { opacity: 0 }, "halfway")
    .to([last.el, last.image], {
      duration, ease: "expo.inOut", y: index => index ? "101%" : "-101%",
    }, "halfway")
    .fromTo(items, { y: () => 80 + Math.random() * 100, opacity: 0 }, {
      immediateRender: false,
      duration: duration * 2, ease: "expo.out", y: 0, opacity: 1, stagger: { amount: .16 },
    }, "halfway");
  return timeline;
}

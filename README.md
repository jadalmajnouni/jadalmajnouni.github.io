# jadalmajnouni.github.io

Source for my personal site: three project write-ups with interactive figures, built from plain HTML, CSS and a small SVG chart library.

- `src/` page sources (`{{HEAD}}`, `{{BAR}}`, `{{FOOT}}` are filled from the `_*.html` partials)
- `assets/` stylesheet, chart helpers, Game of Life background, page motion
- `data/` figure data exported by the project repos

Build with `python build.py`. It writes the pages to the repo root, where GitHub Pages serves them at https://jadalmajnouni.github.io. Fonts are served from `assets/fonts` under the SIL Open Font License.

Projects: [stochastic-viral-dynamics](https://github.com/jadalmajnouni/stochastic-viral-dynamics) · [antibiotic-immune-dosing](https://github.com/jadalmajnouni/antibiotic-immune-dosing) · [radiotherapy-fractionation](https://github.com/jadalmajnouni/radiotherapy-fractionation)

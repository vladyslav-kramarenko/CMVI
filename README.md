# CMVI — Numerical Methods

The repository preserves the 2017 Java source and adds a standalone, dependency-free browser port in `web/`.

## Local preview

```sh
python3 -m http.server 8080 --directory web
```

Open http://localhost:8080. No backend or secrets are needed.

## Cloudflare

Production: branch `master`, Worker `numerical`, custom domain `numerical.kramarenko.info` (attach in Cloudflare after first production deploy). Development: branch `web`, Worker `cmvi`, existing workers.dev URL. Keep the Workers separate. The legacy Java-only state is retained in `legacy-java` and the original `dev` branch is unchanged.

Both Workers use repository root `/`, empty build command, deploy command `npx wrangler deploy`. The root Wrangler configuration selects the Worker. When promoting future changes, merge `web` into `master`, preserving the production Worker name in `wrangler.jsonc`.

## Scope

Implemented: Gaussian elimination, Jacobi, Gauss–Seidel, determinant, inverse matrix, Newton, fixed-point iteration, Lagrange interpolation, trapezoidal and Simpson integration, and finite-difference sweep for linear second-order boundary-value problems. Krylov uses an orthonormal restarted Krylov (Arnoldi) basis, Hessenberg characteristic polynomial recurrence, shifted complex QR eigenvalues and verified eigenvectors for matrices up to 10 × 10. Repeated and close eigenvalues can be ill-conditioned; multiplicities are numerical estimates. The web methods use independent JavaScript implementations of the same mathematical algorithms, not a line-by-line Java translation. Newton accepts an optional supplied derivative (otherwise a central difference) and uses separate absolute-step and residual tolerances. Fixed-point iteration includes a local derivative diagnostic, not a certified contraction bound. Trapezoidal and Simpson rules offer fixed or adaptive grids with conditional Runge error estimates. Sweep uses first-order Robin boundary discretization. Legacy file import and parity with the original Java examples remain to be completed. JSON result export, on-page solution reports, self-contained HTML report export and browser print/PDF are available. Reports include row operations, iteration histories, quadrature nodes, Lagrange terms and expanded coefficients, sweep tables and Krylov basis, characteristic polynomial, eigenvalues and verified eigenvectors. Large problems can produce long reports. Expressions use an explicit parser, not eval.

## Validation

The numerical engine was smoke-tested on known examples for all implemented method categories. Browser UI, edge cases, and original Java parity still need testing.

Run the Krylov numerical regression suite: `node --test tests/krylov.test.cjs`.

Root and quadrature regression tests: `node --test tests/root-integration.test.cjs`.

All 12 methods include theory and data-dependent applicability diagnostics. Sufficient convergence conditions, numerical diagnostics, and hard requirements are distinguished. Sampling cannot certify smoothness or absence of singularities. Run `node --test tests/applicability.test.cjs` for the diagnostic regression suite.

Method visualization: matrix transformation playback, 2D linear-system geometry, determinant/inverse area transformations, iteration residuals and trajectories, Lagrange basis curves, quadrature refinement, finite-difference mesh and sweep pivots, and complex eigenvalue plots. Visuals use actual calculation data and are included in HTML/print reports; higher-dimensional systems use matrix/iteration views. Run `node --test tests/visualization.test.cjs`.

## Multilingual static site

The site contains 85 static pages (six languages, 13 calculator routes plus a catalog per language, and one English Jacobi walkthrough). Edit the standalone lesson in `site/jacobi-guide.html` and its styles in `web/jacobi-guide.css`. The first Jacobi preset must match the lesson. English uses unprefixed URLs; other languages use /ru/, /fr/, /uk/, /de/, /es/. The URL fixes the language and the switcher links to the matching translated page. The mathematical engine and styles remain shared. Production canonical URLs and sitemap use https://numerical.kramarenko.info; configure the domain before submitting the sitemap. Regenerate after content changes with `node scripts/build-site.cjs`; generated pages are committed so the existing Cloudflare build configuration does not change. Run `node --test tests/site.test.cjs` to validate routes and metadata.

Language navigation preserves current calculator inputs in tab-scoped session storage when available and recomputes unchanged previously solved input. Direct links remain language-specific; there is no forced language redirect.

Numerical robustness: row-scaled determinant with binary exponent tracking; scaled backward errors and relative steps for stationary iterations; inverse residual and condition estimate; barycentric interpolation; independent grid discrepancy for adaptive quadrature; tighter close-eigenvalue handling; discrete boundary/interior residuals for sweep. None of these diagnostics is a universal forward-error certificate. Run `node --test tests/numerical-robustness.test.cjs`.

Additional diagnostics: estimated augmented rank for rank-deficient systems, conditional local fixed-point error indicator and sweep mesh comparison. The rank and error estimates are not symbolic proofs.

Educational pages use native MathML for their principal formulas and report formula headers, with multi-step worked examples and verified reading links. Method comparison uses the same inputs and explicit fixed-point mappings or fixed quadrature grids; each algorithm retains its own convergence status. Comparison is an on-page diagnostic; the single-method report remains independent.

## Academic examples

`site/examples.json` is the shared source for example inputs, mathematical statements, reference answers, citations, translated explanatory notes and regression assertions. `node scripts/build-site.cjs` generates localized static example cards and `web/examples.js`. Select an example or click Load example to populate the calculator; Solve computes the result. Some advanced examples intentionally fail applicability or convergence. `node --test tests/examples.test.cjs` verifies each published example, including intermediate iteration values. External problems are independently paraphrased; TU Delft node values are independently calculated for the published problem.

Analytics: `/analytics.js` uses GA4 G-R991NWN37F on the exact public hostname only. Optional analytics require affirmative consent (shared across the three public kramarenko.info hosts); advertising consent is denied. Custom calculator events use only allowlisted method IDs, example categories and export formats. No input values or calculation outputs are passed by these events. Keep Enhanced Measurement form interactions and site search disabled in the GA4 stream; redact sensitive query keys if used in share links.

Jacobian matrix: real multivariable expressions (1–8 variables/components), formal symbolic differentiation, forward-mode AD, central finite differences, numerical rank and square determinant, and a 2D linear map visualization. Domain/cusp checks are conservative and not a differentiability proof. Run `node --test tests/jacobian.test.cjs`.

Jacobian finite differences refine the step when necessary near domain boundaries and display the selected step per entry. Symbolic evaluation overflow is reported separately when automatic differentiation remains available. Formal symbolic output is bounded to protect browser responsiveness.

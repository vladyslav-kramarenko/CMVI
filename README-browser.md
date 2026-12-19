# Local Chrome checks

From the repository root on macOS or Linux with Python 3.10+ and venv, run
`bash scripts/browser-check.sh`. First run installs Playwright into a dedicated
user cache. It uses existing Google Chrome or Chromium, or Playwright's cached
Chromium headless shell if neither is available. Set CHROME_BIN to an absolute
browser executable path to override discovery. Linux may need Playwright OS dependencies.
The first setup requires network access. No Cloudflare credentials are used.

Tests use committed web files. After changing site sources, run
`node scripts/build-site.cjs` before testing. Run `node --test tests/*.test.cjs`
for numerical regressions. The two viewports simulate mobile touch and desktop.
Real Android browser and WebView checks still require device testing.

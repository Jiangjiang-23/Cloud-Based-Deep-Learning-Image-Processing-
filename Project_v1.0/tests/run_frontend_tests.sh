#!/usr/bin/env bash
# Simple wrapper to run frontend tests from tests directory

set -euo pipefail

# Go to project root (one level up from tests/)
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
echo "1111$PROJECT_ROOT"
cd "$PROJECT_ROOT"
npm i -D @testing-library/user-event @testing-library/react @testing-library/jest-dom jsdom whatwg-fetch vitest
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom jsdom

# Run the npm test script defined in package.json
npm run test

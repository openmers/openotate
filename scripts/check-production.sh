#!/bin/sh
# Builds the playground and fails if anything of Openotate is in the site it would publish.
set -e
pnpm --filter playground build
test -f playground/dist/index.html
if grep -rlE 'data-ot-|openotate' playground/dist; then
  echo "Openotate leaked into the production build (files above)."
  exit 1
fi

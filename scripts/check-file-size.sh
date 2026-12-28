#!/bin/sh
# Fails if a source file is over 250 lines.
MAX=${MAX:-250}; bad=0
for f in $(git ls-files -co --exclude-standard '*.ts' '*.tsx' '*.astro'); do
  n=$(wc -l < "$f")
  if [ "$n" -gt "$MAX" ]; then echo "$n lines: $f"; bad=1; fi
done
exit $bad

#!/bin/zsh
cd "$(dirname "$0")"
if [ ! -f "dist/index.html" ]; then
  echo "Budowanie gry Wrota Nawii..."
  npm run build
fi
open "dist/index.html"

#!/bin/sh
# What Cloudflare Pages runs to publish the app (its "Build command").
# Copies ONLY the files the app needs into dist/, so the notes in this repo
# (CLAUDE.md, README.md, DESIGN.md) are never served. A new file the app loads
# must be added here, or it will be missing from the live site.
set -e
rm -rf dist
mkdir dist
cp index.html apple-touch-icon.png dist/

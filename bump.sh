#!/bin/bash
# New version of the site: run this after any change under www/, before copying it to the server.
# Adds one to VERSION in sw.js and puts the same number on every script and stylesheet link (?v=N),
# so phones and tablets load the new files instead of old saved ones.
set -e
cd "$(dirname "$0")/www"
old=$(sed -nE "s/^const VERSION = 'kg-v([0-9]+)';.*/\1/p" sw.js)
[ -n "$old" ] || { echo "Can't find VERSION in www/sw.js" >&2; exit 1; }
new=$((old + 1))
sed -i -E "s/^(const VERSION = 'kg-v)[0-9]+/\1$new/" sw.js
# our own links only: anything with http(s): in it is left alone
find . -name '*.html' -exec sed -i -E "s/(<script[^>]* src=\"[^\":?]+\.js|<link[^>]* href=\"[^\":?]+\.css)(\?v=[0-9]+)?\"/\1?v=$new\"/g" {} +
sed -i -E "s/(new Worker\('[^':?]+\.js|importScripts\('[^':?]+\.js)(\?v=[0-9]+)?'/\1?v=$new'/" games/*/*.js
echo "kg-v$old -> kg-v$new"

cd /root/work/font; mkdir -p /root/work/g/game/assets/fonts; cat /root/work/g/game/js/*.js /root/work/g/game/index.html > all.txt
pyftsubset gb.ttf --text-file=all.txt --unicodes="U+0020-007E,U+00B7,U+2026,U+3000-3015" --flavor=woff2 --layout-features='*' --output-file=/root/work/g/game/assets/fonts/title.woff2 && ls -la /root/work/g/game/assets/fonts

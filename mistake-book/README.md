# Mistake Book

Physics / Chemistry / Biology ki galat questions ka mock test + padhne wala PDF view.

## Setup (ek baar)
1. Firebase console -> Create project -> **Realtime Database** -> Create (test mode).
2. Rules: `{ "rules": { ".read": true, ".write": true } }` (personal use). URL copy karo (`https://xxxx-default-rtdb.firebaseio.com`).
3. Test Generator tool -> MQAST -> question likho, answer chuno -> **📕** dabao -> pehli baar Firebase URL daalo.
4. Mistake Book app kholo -> ⚙ -> wahi URL daalo.

## Update
Generator mein koi fix aaye to: `python3 mistake-book/make_mistake_book.py` (index.html dobara banta hai) aur is folder ko repo mein push karo.

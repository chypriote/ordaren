# The books of Ordaren

The world as the people who live there tell it. Nobody here knows everything, and some of them are wrong.

The books are the Markdown files in [`books/`](books/00-ordaren.md). You can read them on GitHub, or as a website.

## The website

`index.html`, `style.css` and `site.js` show the books. There is nothing to install and nothing to build: change a book and reload the page. To look at it on your own computer, start a small web server in this folder and open http://localhost:8000.

```sh
python -m http.server
```

GitHub puts this folder online at https://chypriote.github.io/ordaren/ each time it changes on `main`. Nothing outside this folder goes there. The folder also works alone on any other web host.

## How to change a book

- `##` starts a part, and the line in italics below it says who tells it. `###` starts an entry.
- Link with `[Lumera](06-the-places.md#lumera)`.
- Pictures are copies in `pictures/`, in one folder for each book.
- To add a book, also write its name in the list at the top of `site.js`.

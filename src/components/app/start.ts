/**
 * Runs before anything is shown. The app keeps the text and pictures of every page but only one
 * complete HTML file, the home page, so a page loaded by its address starts there and is opened
 * from it (AppShell). An address that has already failed once is dropped, or it would go round for ever.
 */
export const APP_START = `try{var l=location,p=l.pathname+l.search+l.hash;if(l.pathname!=="/"){if(sessionStorage.getItem("app:went")!==p){sessionStorage.setItem("app:went",p);sessionStorage.setItem("app:go",p)}l.replace("/")}}catch(e){}`;

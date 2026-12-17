const num = (key) => Number(localStorage.getItem(key) || 0);

export const bookTime = (id) => num(`sr_book_${id}`);
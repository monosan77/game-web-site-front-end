// 画面の部品の見た目。砂をかぶった鉄の計器盤。角は丸めず、細い罫線で区切る
export const PLATE = "bg-[#26241f] text-[#ded7c8] ring-1 ring-[#55514a]";
export const MUTED = "text-[#b3aa99]";
export const ACCENT = "text-[#ff9a5c]";
const PRESS =
  "cursor-pointer touch-manipulation font-extrabold outline-offset-2 focus-visible:outline-3 focus-visible:outline-[#ffc48a] disabled:cursor-default";
// 押せるもの。主役・ふつう・選んでいるもの
export const PRIMARY = `${PRESS} bg-[#e0671c] text-[#16130f] not-disabled:hover:bg-[#f07a2e] active:bg-[#c95a16] disabled:bg-[#3a3731] disabled:text-[#a59c8b]`;
export const PLAIN = `${PRESS} bg-[#37342d] text-[#ded7c8] ring-1 ring-inset ring-[#625d54] not-disabled:hover:bg-[#444037] active:bg-[#2c2a25] disabled:text-[#a59c8b]`;
export const CHOSEN = `${PRESS} bg-[#4a2d18] text-[#ffe9d6] ring-2 ring-inset ring-[#e0671c]`;

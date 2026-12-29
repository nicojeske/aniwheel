import localFont from "next/font/local";

const display = localFont({
    src: "./DelaGothicOne-latin.woff2",
    variable: "--font-display",
    weight: "400",
});
const body = localFont({
    src: [
        {path: "./ZenKakuGothicNew-500-latin.woff2", weight: "500"},
        {path: "./ZenKakuGothicNew-700-latin.woff2", weight: "700"},
    ],
    variable: "--font-body",
});

/** Goes on every body element */
export const fontVariables = `${display.variable} ${body.variable}`;

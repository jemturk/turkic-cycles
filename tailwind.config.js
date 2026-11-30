/** @type {import('tailwindcss').Config} */
module.exports = {
  // constants/ is included too: some class strings (e.g. circle-topic badge colors)
  // live only in a constants file, not repeated verbatim in any app/component file --
  // Tailwind's JIT scanner only generates CSS for a class name it finds in a scanned
  // file, so those had no CSS generated at all until this file was in scope.
  content: [
    "./src/app/**/*.{js,jsx,ts,tsx}",
    "./src/components/**/*.{js,jsx,ts,tsx}",
    "./src/constants/**/*.{js,ts}",
  ],
  presets: [require("nativewind/preset")],
  // "class" avoids a NativeWind web bug where the default "media" strategy throws
  // "Cannot manually set color scheme" on first load (react-native-css-interop's
  // stylesheet-injection race unconditionally calls colorScheme.set()).
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // "Bosphorus" palette: emerald primary, Citron highlight, Paper ground,
        // emerald-tint, cool neutral Ink. (Was the manrope-blue Cobalt experiment;
        // retheme to the "01 Bosphorus" emerald, layout unchanged.)
        //
        // primary: buttons, selected states, links, icons. 50 is the Paper page ground
        // and 100 the emerald-tint hairline/tile. 500 is held at WCAG AA (>=4.5:1) for
        // white button text and link text on the Paper ground.
        primary: {
          50: "#F6F5F1",
          100: "#D6EEDF",
          400: "#3DBB89",
          500: "#0D7A52",
          600: "#0A6042",
        },
        // accent: unread dots, errors, warnings and destructive actions.
        accent: {
          50: "#FFEFE6",
          100: "#FFC8A9",
          400: "#FF8A65",
          500: "#E5482B",
          600: "#C23A20",
        },
        // Citron: the bright highlight -- "you have something in common" chips,
        // the check-in button, the meet-or-talk prompt. Always with ink text.
        citron: {
          100: "#F2FDD0",
          300: "#DCFA76",
          600: "#5E7A0E",
        },
        // Trust and success (verified, confirmations, checkmarks).
        teal: {
          50: "#E7F6EE",
          100: "#C4EBD5",
          400: "#4CC38A",
          500: "#1F9D63",
          600: "#177A4C",
        },
        // Circle-topic badges only.
        gold: {
          100: "#FFE3CF",
          600: "#A2542A",
        },
        ink: {
          950: "#121216",
          900: "#202126",
          800: "#2A2B31",
          700: "#44454D",
          400: "#6B6C75",
          300: "#A0A1AA",
          200: "#C8C9D0",
          100: "#E4E4E8",
          50: "#F3F3F5",
        },
      },
      fontFamily: {
        // Manrope everywhere; Text.tsx picks the weight's own font file.
        display: ["Manrope_800ExtraBold"],
        body: ["Manrope_400Regular"],
      },
    },
  },
  plugins: [],
};

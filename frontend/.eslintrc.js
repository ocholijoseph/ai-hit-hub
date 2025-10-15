module.exports = {
  extends: [
    "next/core-web-vitals"
  ],
  rules: {
    "no-unused-vars": "warn",
    "prefer-const": "warn",
    "no-var": "error"
  },
  overrides: [
    {
      files: ["*.test.ts", "*.test.tsx"],
      env: {
        jest: true
      }
    }
  ]
};
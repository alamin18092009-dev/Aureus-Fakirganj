
export const LANGUAGES = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'csharp', label: 'C#' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'ruby', label: 'Ruby' },
  { value: 'php', label: 'PHP' },
  { value: 'kotlin', label: 'Kotlin' },
  { value: 'swift', label: 'Swift' },
  { value: 'sql', label: 'SQL' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
];

export const PLACEHOLDER_CODE = `function factorial(n) {
  // A simple recursive factorial function
  if (n < 0) {
    // Negative numbers don't have factorials
    return "Error: Number must be non-negative";
  }
  if (n === 0) {
    return 1;
  } else {
    // This could cause a stack overflow for large numbers
    return n * factorial(n - 1);
  }
}

// Let's test it with a number
const result = factorial(5);
console.log('The factorial is: ' + result);
`;

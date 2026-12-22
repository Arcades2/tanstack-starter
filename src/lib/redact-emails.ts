export function redactEmails(text: string): string {
  return text.replace(emailPattern, "[redacted]");
}

const emailPattern = /[^\s@,;:<>()"']+@[^\s@,;:<>()"']+\.[^\s@,;:<>()"']+/g; // an address inside a sentence

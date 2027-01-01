type Mail = { to: string; subject: string; text: string };

const outbox: Mail[] = [];

export function send(mail: Mail): void {
  outbox.push(mail);
}

export async function flush(): Promise<void> {
  const url = process.env.LENDERY_MAIL_URL;
  while (url && outbox.length > 0) {
    const response = await fetch(url, { method: "POST", body: JSON.stringify(outbox[0]) });
    if (!response.ok) return;
    outbox.shift();
  }
}

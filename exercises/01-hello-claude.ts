import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

async function main() {
  const response = await client.messages.create({
    model: 'claude-haiku-4-5',
    max_tokens: 256,
    messages: [
      {
        role: 'user',
        content: '¿Qué es la IA generativa? Responde en 2 frases.',
      },
    ],
  });

  for (const block of response.content) {
    if (block.type === 'text') {
      console.log(block.text);
    }
  }
}

main().catch(console.error);

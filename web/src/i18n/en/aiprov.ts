import type { Catalog } from '../registry';

export default {
  "Anderes Modell (Freitext) …": "Other model (enter ID) …",
  "Modell-ID, z. B. gpt-5": "Model ID, e.g. gpt-5",
  "Schlüssel der Agentur": "agency key",
  "Schlüssel des Servers (PGHL_OPENAI_API_KEY)": "server key (PGHL_OPENAI_API_KEY)",
  "OpenAI-API-Schlüssel": "OpenAI API key",
  "Bekommst du unter": "Get a key at",
  ". Er wird verschlüsselt gespeichert und nie wieder angezeigt; die Kosten laufen über dein OpenAI-Konto.": ". Your key is stored encrypted and is never displayed again. Usage is billed to your OpenAI account.",
  "Ersetzen": "Replace",
  "OpenAI-Schlüssel entfernen?": "Remove the OpenAI key?",
  "KI-Anbieter": "AI provider",
  "OpenAI-Modell": "OpenAI model",
  "GPT-5 mini reicht für fast alles; eigene Modell-IDs (auch feinjustierte) gehen als Freitext.": "GPT-5 mini suits most tasks. You can enter a custom model ID, including a fine-tuned model.",
  "Anbieter speichern": "Save provider",
  "OpenAI testen": "Test OpenAI",
  "KI-Anbieter (Standard für alle Sub-Accounts)": "AI provider (default for all sub-accounts)",
  "Gilt für den KI-Assistenten jedes Sub-Accounts, der unter Einstellungen → KI-Assistent nichts Eigenes gewählt hat. Ein Agentur-Schlüssel für OpenAI wird dann von allen genutzt – Limits und Protokoll bleiben je Sub-Account.": "Applies to the AI Assistant in every sub-account without its own selection under Settings → AI Assistant. These sub-accounts share the agency's OpenAI key, with separate limits and logs for each sub-account.",
  "Anbieter": "Provider",
  'Standard ({model})': 'Default ({model})',
  'leer = {key}': 'Leave blank to use the {key}',
  'hinterlegt {key}': 'Saved {key}',
  'Ohne eigenen Schlüssel wird der {key} genutzt.': 'If you leave this blank, the {key} is used.',
  'Verbindung ok – {model} erreichbar': 'Connection successful. {model} is available.',
  'Wie die Agentur ({provider})': 'Use agency default ({provider})',
  '„Wie die Agentur“ folgt dem Standard der Agentur (gerade: {provider}). Vorschläge, Chat-Bot, Workflows, Telefonagent, Video-Recycling und App-Diktat nutzen alle diesen Anbieter.':
    '“Use agency default” follows the agency setting (currently {provider}). Suggestions, the chatbot, workflows, the phone agent, video repurposing and in-app dictation all use this provider.',
  'Schnelle KI-Texte laufen gerade über': 'Quick AI text currently uses',
  '(Einstellungen → KI-Anbieter → „Wofür welches Modell?“). Die Wahl hier gilt wieder, sobald die Zuordnung dort entfernt wird.':
    '(Settings → AI Providers → Model routing). This setting takes effect again when you remove that routing rule.',
  'platform.openai.com → API keys': 'platform.openai.com → API keys',
} satisfies Catalog;

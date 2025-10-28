import { ChatOpenAI } from '@langchain/openai'
import { z } from 'zod'
import { ClassificationResultSchema, AI_CONFIG } from './types'

// Classifier LLM instance (only if API key is available)
export const classifierLLM = process.env.OPENAI_API_KEY ? new ChatOpenAI({
  modelName: AI_CONFIG.classifier.model,
  temperature: AI_CONFIG.classifier.temperature,
  openAIApiKey: process.env.OPENAI_API_KEY
}) : null

// Draft writer LLM instance (only if API key is available)
export const draftWriterLLM = process.env.OPENAI_API_KEY ? new ChatOpenAI({
  modelName: AI_CONFIG.draftWriter.model,
  temperature: AI_CONFIG.draftWriter.temperature,
  openAIApiKey: process.env.OPENAI_API_KEY
}) : null

// Classification prompt
export const CLASSIFICATION_PROMPT = `
Du bist ein E-Mail-Klassifikationssystem. Analysiere die eingehende E-Mail und klassifiziere sie in eine der folgenden Kategorien:

Kategorien:
- "Rechnung": Rechnungen, Zahlungsaufforderungen, Finanzdokumente
- "Bewerbung": Bewerbungsschreiben, Jobangebote, Karriere-relevante E-Mails
- "Newsletter": Marketing-E-Mails, Newsletter, Werbung
- "Support": Kundensupport, technische Hilfe, Anfragen
- "Privat": Persönliche E-Mails, private Korrespondenz
- "Spam": Spam, unerwünschte E-Mails
- "Sonstiges": Andere geschäftliche E-Mails
- "Unklar": Wenn die Kategorie nicht eindeutig bestimmbar ist

Antworte NUR mit einem JSON-Objekt im Format:
{
  "label": "Kategorie",
  "confidence": 0.95
}

E-Mail-Details:
Absender: {from}
Betreff: {subject}
Inhalt: {content}

Wichtig:
- confidence sollte zwischen 0.0 und 1.0 liegen
- Bei Unsicherheit (confidence < 0.6) verwende "Unklar"
- Analysiere den Inhalt sorgfältig für eine präzise Klassifikation
`

// Draft generation prompt
export const DRAFT_PROMPT = `
Du erstellst höfliche, kurze Antwortentwürfe für E-Mails. 

Regeln:
- Maximal 120 Wörter
- Verwende die gleiche Sprache wie die ursprüngliche E-Mail
- Sei höflich und professionell
- Erfinde KEINE Termine, Versprechen oder spezifische Details
- Verwende allgemeine, hilfreiche Formulierungen
- Bei Support-Anfragen: Danke für die Nachricht, bestätige Erhalt, verspreche zeitnahe Antwort
- Bei Bewerbungen: Danke für das Interesse, bestätige Erhalt der Bewerbung
- Bei Privaten E-Mails: Freundliche, persönliche Antwort

Original-E-Mail:
Absender: {from}
Betreff: {subject}
Inhalt: {content}
Kategorie: {label}

Antwortentwurf:
`

// Classification function
export async function classifyEmail(
  from: string,
  subject: string,
  content: string
): Promise<{ label: string; confidence: number }> {
  try {
    if (!classifierLLM) {
      console.log('OpenAI API key not available, using fallback classification')
      return {
        label: 'Unklar',
        confidence: 0.1
      }
    }

    const prompt = CLASSIFICATION_PROMPT
      .replace('{from}', from)
      .replace('{subject}', subject)
      .replace('{content}', content)

    const response = await classifierLLM.invoke(prompt)
    const jsonStr = response.content as string
    
    // Parse JSON response
    const parsed = JSON.parse(jsonStr)
    const result = ClassificationResultSchema.parse(parsed)
    
    return result
  } catch (error) {
    console.error('Classification error:', error)
    
    // Fallback: return "Unklar" with low confidence
    return {
      label: 'Unklar',
      confidence: 0.1
    }
  }
}

// Draft generation function
export async function generateDraft(
  from: string,
  subject: string,
  content: string,
  label: string
): Promise<string> {
  try {
    if (!draftWriterLLM) {
      console.log('OpenAI API key not available, using fallback draft')
      return `Vielen Dank für Ihre E-Mail. Ich werde mich zeitnah bei Ihnen melden.\n\nMit freundlichen Grüßen`
    }

    const prompt = DRAFT_PROMPT
      .replace('{from}', from)
      .replace('{subject}', subject)
      .replace('{content}', content)
      .replace('{label}', label)

    const response = await draftWriterLLM.invoke(prompt)
    return response.content as string
  } catch (error) {
    console.error('Draft generation error:', error)
    
    // Fallback: simple acknowledgment
    return `Vielen Dank für Ihre E-Mail. Ich werde mich zeitnah bei Ihnen melden.\n\nMit freundlichen Grüßen`
  }
}

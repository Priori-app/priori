export interface ReviewRequest {
  projectId: string
  purpose: 'clarity' | 'methodology'
  excerpts: { documentId: string; page: number; text: string }[]
}
export interface Suggestion {
  text: string
  citations: ReviewRequest['excerpts']
}
export default {
  fetch() {
    return Response.json(
      { error: 'Provedor de IA não configurado neste ambiente' },
      { status: 503 },
    )
  },
}

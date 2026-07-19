import type { OfferElement } from "@/lib/supabase/database.types";

export const elementLabels: Record<string, string> = {
  nicho: "Nicho",
  subnicho: "Subnicho",
  persona: "Persona",
  dor: "Dor",
  desejo: "Desejo",
  pensamento_interno: "Pensamento interno",
  resultado_final: "Resultado final",
  mecanismo_solucao: "Mecanismo da solução",
  formato: "Formato",
  promessa: "Promessa",
  nome_produto_principal: "Nome do produto principal",
  composicao_produto_principal: "O que compõe o produto principal",
  vantagens: "Vantagens",
  bonus: "Bônus",
  valor_venda: "Valor de venda",
  beneficios: "Benefícios",
  copy: "Copy (comunicação)",
  conteudo: "Conteúdo",
  visual: "Visual",
  experiencia_consumo: "Experiência de consumo",
  entrega: "Entrega",
};

export const pillarInfo = {
  1: {
    shortTitle: "Concepção",
    title: "Pilar 1 · Concepção da Oferta",
    description:
      "Defina com precisão quem compra, qual transformação procura e como a solução será percebida.",
  },
  2: {
    shortTitle: "Oferta",
    title: "Pilar 2 · Oferta",
    description:
      "Transforme a concepção em uma proposta clara, valiosa e comunicável.",
  },
  3: {
    shortTitle: "Produto",
    title: "Pilar 3 · Produto",
    description:
      "Estruture conteúdo, visual, experiência e entrega para sustentar a promessa.",
  },
} as const;

export function hasRichTextContent(content: string) {
  return content
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;|&#160;/g, " ")
    .trim().length > 0;
}

export function getMissingElements(elements: OfferElement[]) {
  return elements.filter((element) => element.status !== "validado");
}

export function getCompletionScore(elements: OfferElement[]) {
  if (!elements.length) return 0;
  return Math.round(
    (elements.filter((element) => element.status === "validado").length /
      elements.length) *
      100,
  );
}

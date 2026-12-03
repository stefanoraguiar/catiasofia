import { PrismaClient } from "@prisma/client"
import { lisbonInputToUtc, toLisbonInputValue } from "../lib/dates"

const prisma = new PrismaClient()

async function main() {
  const day = toLisbonInputValue(new Date(Date.now() + 21 * 24 * 60 * 60 * 1000)).slice(0, 10)
  await prisma.event.upsert({
    where: { slug: "evento-exemplo" },
    update: {},
    create: {
      title: "Evento exemplo — Retiro à beira do rio",
      slug: "evento-exemplo",
      subtitle: "Conteúdo de demonstração. Substitui cada campo por um encontro real.",
      type: "retiro",
      status: "published",
      statusNote: "",
      isExample: true,
      startAt: lisbonInputToUtc(`${day}T10:00`),
      endAt: lisbonInputToUtc(`${day}T18:00`),
      allDay: false,
      format: "presencial",
      venueName: "Quinta do Exemplo",
      venueAddress: "Rua das Flores 12",
      venueCity: "Porto",
      onlineLink: "https://exemplo.catiasofiarituais.com/encontro",
      heroImageUrl: "/brand/hero-exemplo.svg",
      heroImageAlt: "Ilustração de exemplo: flores e um círculo coral sobre azul.",
      shortPitch:
        "Um dia para abrandar e voltar ao corpo. Esta frase é um exemplo do convite curto — substitui-a pela tua.",
      about:
        "Este texto é um exemplo do bloco «Sobre o evento». Quando criares um encontro real, escreve aqui, na primeira pessoa, o que vamos viver.\n\nImagina um dia lento à beira do rio, com tempo para chegar, para respirar e para estar em círculo. Não é uma aula. É um ritual de presença, feito de palavra, silêncio e pequenos gestos.\n\nNo final, levas menos pressa e um pouco mais de chão. Apaga este texto e escreve o teu.",
      programme: [
        {
          time: "10:00",
          title: "Chegada e chá",
          description: "Entramos devagar. Este momento é só um exemplo.",
        },
        {
          time: "11:00",
          title: "Círculo de abertura",
          description: "Uma ronda de nomes e de intenções. Exemplo.",
        },
        {
          time: "16:30",
          title: "Encerramento",
          description: "Fechamos o círculo e partimos. Exemplo.",
        },
      ],
      whatToBring: "Um caderno\nÁgua\nUma manta, se quiseres sentar-te no chão\n\nEsta lista é de exemplo.",
      facilitators: [
        {
          name: "Cátia Sofia (exemplo)",
          photoUrl: "/brand/retrato-exemplo.svg",
          bio: "Celebrante e facilitadora de rituais. Esta bio é um modelo — substitui-a por duas ou três linhas tuas.",
        },
      ],
      priceLabel: "Oferta consciente — exemplo",
      priceDetails:
        "Neste modelo a inscrição é gratuita, para poderes experimentar o formulário. Num encontro real, o valor de troca pode ser um bilhete, um donativo ou uma ligação externa.",
      priceAmountCents: 4500,
      donationMinCents: 1500,
      donationMaxCents: 6000,
      capacity: 18,
      ctaLabel: "Inscreve-te aqui!",
      registrationMode: "free",
      externalUrl: "",
      gallery: [
        { url: "/brand/galeria-1.svg", alt: "Imagem de exemplo: um círculo coral e um ramo." },
        { url: "/brand/galeria-2.svg", alt: "Imagem de exemplo: uma flor sobre azul." },
      ],
      testimonials: [
        {
          quote: "Este testemunho é fictício e serve apenas para mostrar o bloco. Substitui-o depois do encontro.",
          author: "Nome Exemplo",
          detail: "Porto",
        },
      ],
      seoTitle: "Evento exemplo — Retiro",
      seoDescription: "Página de demonstração de um encontro da Cátia Sofia. Não é um evento real.",
      ogImageUrl: "",
    },
  })
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })

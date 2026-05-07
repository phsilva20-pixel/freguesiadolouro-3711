import { useLocation } from "wouter"
import Panel from "@/components/Panel"
import PageHero from "@/components/PageHero"

const SECTIONS = [
  {
    title: "1. Objeto e Âmbito",
    items: [
      "O presente regulamento define as condições de utilização da carrinha municipal da Junta de Freguesia do Louro, disponível para aluguer a residentes e associações locais.",
      "A carrinha destina-se exclusivamente a fins lícitos, com carácter social, cultural, desportivo ou de interesse comunitário.",
    ]
  },
  {
    title: "2. Requisitos do Requisitante",
    items: [
      "Podem solicitar o aluguer: (a) Residentes na Freguesia do Louro maiores de 18 anos; (b) Associações, coletividades e entidades com sede ou atividade na Freguesia.",
      "O requisitante é responsável pelo correto preenchimento de todos os dados do formulário de reserva.",
      "Será exigida a apresentação de documento de identificação no momento do levantamento.",
    ]
  },
  {
    title: "3. Requisitos do Condutor",
    items: [
      "O condutor designado deve ser titular de carta de condução válida e adequada ao tipo de veículo.",
      "O condutor deve apresentar a carta de condução no momento do levantamento da viatura.",
      "A condução sob o efeito de álcool ou substâncias psicoativas é expressamente proibida.",
    ]
  },
  {
    title: "4. Processo de Reserva",
    items: [
      "As reservas são efetuadas exclusivamente através desta plataforma, mediante preenchimento completo do formulário disponível.",
      "Cada pedido fica em estado Pendente até ser analisado e decidido pelos serviços da Junta.",
      "Após aprovação, o requisitante recebe o estado Aceite e pode proceder ao levantamento na data acordada.",
      "Os períodos pendentes e aceites ficam automaticamente bloqueados para novos pedidos sobrepostos.",
      "A Junta de Freguesia reserva-se o direito de recusar pedidos sem necessidade de justificação.",
    ]
  },
  {
    title: "5. Levantamento e Entrega",
    items: [
      "O levantamento e a entrega da viatura devem ocorrer nas instalações da Junta de Freguesia do Louro, dentro do horário de funcionamento.",
      "O veículo deve ser entregue nas mesmas condições em que foi recebido: limpo, com o mesmo nível de combustível e sem danos.",
      "Qualquer dano ou incidente deve ser comunicado imediatamente à Junta.",
    ]
  },
  {
    title: "6. Responsabilidades",
    items: [
      "O requisitante e o condutor são solidariamente responsáveis pelo veículo e por quaisquer danos causados durante o período de utilização.",
      "Os custos de combustível, portagens e estacionamento são da exclusiva responsabilidade do requisitante.",
      "Qualquer multa ou contraordenação ocorrida durante o período de utilização é da responsabilidade do condutor.",
      "A Junta de Freguesia não se responsabiliza por objetos deixados no interior do veículo.",
    ]
  },
  {
    title: "7. Cancelamentos e Penalizações",
    items: [
      "O cancelamento de uma reserva aceite deve ser comunicado com pelo menos 48 horas de antecedência.",
      "O incumprimento reiterado das condições de utilização pode resultar na suspensão do acesso ao serviço.",
      "A não comparência sem aviso prévio pode ser motivo de suspensão temporária do serviço.",
    ]
  },
  {
    title: "8. Disposições Finais",
    items: [
      "A Junta de Freguesia do Louro pode alterar o presente regulamento a qualquer momento, com publicação no site oficial.",
      "Os casos omissos serão decididos pela Junta de Freguesia, ouvidos os interessados.",
      "Dúvidas ou reclamações podem ser dirigidas ao email: geral@freguesiadolouro.com",
    ]
  },
]

export default function Rules() {
  const [, navigate] = useLocation()

  return (
    <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-6">
      <PageHero
        title="Regulamento de Utilização"
        subtitle="Condições gerais de utilização da carrinha municipal da Junta de Freguesia do Louro."
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-5 items-start">
        <Panel title="Regulamento de Aluguer da Carrinha Municipal" subtitle="Junta de Freguesia do Louro — versão vigente">
          <div className="prose prose-sm max-w-none space-y-6">
            {SECTIONS.map((sec, i) => (
              <div key={i} id={sec.title}>
                <h3 className="text-base font-semibold text-foreground mb-2 border-b border-border pb-1.5">{sec.title}</h3>
                <ul className="space-y-1.5">
                  {sec.items.map((item, j) => (
                    <li key={j} className="text-sm text-muted-foreground leading-relaxed flex gap-2">
                      <span className="text-green-600 dark:text-green-400 font-bold flex-shrink-0 mt-0.5">·</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Panel>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-[64px]">
          <Panel title="Índice">
            <ul className="space-y-1">
              {SECTIONS.map(sec => (
                <li key={sec.title}>
                  <a href={`#${sec.title}`} className="text-xs text-muted-foreground hover:text-foreground leading-relaxed block py-0.5 transition">
                    {sec.title}
                  </a>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel>
            <div className="text-sm font-semibold text-foreground mb-2">Contactos</div>
            <div className="space-y-1.5 text-xs text-muted-foreground">
              <div>📧 <a href="mailto:geral@freguesiadolouro.com" className="text-green-700 dark:text-green-400 font-medium hover:underline">geral@freguesiadolouro.com</a></div>
              <div>🏛️ Junta de Freguesia do Louro</div>
            </div>
          </Panel>

          <button onClick={() => navigate("/")}
            className="w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-green-700 hover:bg-green-600 transition">
            Fazer uma Reserva →
          </button>
        </aside>
      </div>
    </div>
  )
}

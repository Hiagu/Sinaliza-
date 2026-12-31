import type { IconName } from '../../lib/icons';
import type { Status } from '../../types';

/**
 * Guia "Como usar", em linguagem simples. A mesma lista alimenta o tutorial da primeira
 * visita e a tela de ajuda, para os dois nunca ficarem diferentes.
 */
export interface GuideStep {
  icon: IconName;
  /** Titulo curto (vira o titulo do passo no tutorial) */
  title: string;
  text: string[];
  /** Mostra a lista do que quer dizer cada situacao */
  statuses?: boolean;
}

export const GUIDE: GuideStep[] = [
  {
    icon: 'map',
    title: 'O mapa',
    text: [
      'Cada marcador é um problema que alguém avisou. Os círculos com número juntam vários problemas perto um do outro: toque neles para aproximar.',
      'Problemas já consertados aparecem com um sinal de “feito” por 30 dias e depois saem do mapa.',
      'Use “Abertos”, “Resolvidos” e “Bairro” para escolher o que aparece. O botão “Atualizar” busca os avisos mais novos.',
    ],
  },
  {
    icon: 'add',
    title: '1. Toque em “Reportar problema”',
    text: ['O botão azul fica no canto de baixo do mapa. Em seguida, escolha o tipo de problema: buraco, luz apagada, lixo, calçada, dengue ou outro.'],
  },
  {
    icon: 'photo_camera',
    title: '2. Tire as fotos',
    text: [
      'Uma foto de longe mostra a rua; uma de perto mostra o problema. Assim a equipe acha o lugar mais rápido.',
      'Se não der para tirar, pode seguir sem foto. Evite mostrar rostos e placas de carro.',
    ],
  },
  {
    icon: 'location_on',
    title: '3. Marque o local',
    text: ['O app tenta achar onde você está. Se o pino não estiver no lugar certo, pesquise o nome da rua ou toque no mapa para mudar.'],
  },
  {
    icon: 'check',
    title: '4. Envie e guarde o protocolo',
    text: [
      'No fim aparece um código chamado protocolo. Copie ou anote: com ele você acompanha o conserto.',
      'Sem internet? Pode enviar assim mesmo. O relato fica guardado no celular e vai sozinho quando a internet voltar.',
    ],
  },
  {
    icon: 'visibility',
    title: 'O problema já está no mapa?',
    text: ['Toque nele e aperte “Também vi isso”. Não precisa relatar de novo: cada apoio mostra à prefeitura que o problema afeta mais gente.'],
  },
  {
    icon: 'search',
    title: 'Acompanhe o conserto',
    text: ['Digite o protocolo na busca da tela inicial para ver em que pé está:'],
    statuses: true,
  },
  {
    icon: 'lock',
    title: 'Seus dados',
    text: [
      'Não pedimos nome, telefone nem CPF.',
      'A foto, o local e o texto que você enviar ficam visíveis no mapa para todo mundo.',
    ],
  },
];

export const STATUS_TEXT: Record<Status, string> = {
  recebido: 'A prefeitura recebeu o aviso.',
  em_analise: 'A prefeitura já está cuidando do problema.',
  resolvido: 'A prefeitura disse que consertou. Se passar no local, conte se ficou bom.',
};

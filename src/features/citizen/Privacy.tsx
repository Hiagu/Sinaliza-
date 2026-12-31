import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Card } from '../../components/m3/Card';
import type { IconName } from '../../lib/icons';

const SECTIONS: { icon: IconName; title: string; items: string[] }[] = [
  {
    icon: 'lock',
    title: 'O que não pedimos',
    items: [
      'Não pedimos nome, telefone, e-mail ou CPF para relatar.',
      'O protocolo (ex.: SNZ-7K3M-Q9PA) é gerado ao acaso e não está ligado a você.',
      'Os relatos não guardam o endereço IP de quem enviou.',
    ],
  },
  {
    icon: 'visibility',
    title: 'O que fica público',
    items: [
      'Tipo de problema, ponto no mapa, bairro, data e situação.',
      'As fotos e a descrição que você enviar podem ser vistas por qualquer pessoa no mapa.',
      'A quantidade de apoios “Também vi isso” e de respostas “Ficou bom” ou “Voltou”.',
    ],
  },
  {
    icon: 'photo_camera',
    title: 'Fotos',
    items: [
      'Evite rostos, placas de carro, fachadas com número e documentos.',
      'Antes do envio, a foto é reduzida e os dados escondidos do arquivo (EXIF, como o GPS do celular e o modelo do aparelho) são apagados.',
    ],
  },
  {
    icon: 'cloud_upload',
    title: 'O que fica no seu aparelho',
    items: [
      'Relatos feitos sem internet ficam guardados no navegador até serem enviados.',
      'O navegador lembra quais relatos você já apoiou ou avaliou, para não contar duas vezes. Limpar os dados do site apaga essas informações.',
    ],
  },
  {
    icon: 'info',
    title: 'Para que usamos',
    items: [
      'Os dados servem só para a prefeitura encontrar, priorizar e resolver os problemas, e para a população acompanhar o andamento (LGPD, Lei 13.709/2018).',
      'O prazo de guarda dos relatos é definido pela prefeitura responsável. Para pedir a remoção de uma foto ou descrição, informe o protocolo à prefeitura.',
    ],
  },
];

/** Aviso de privacidade em linguagem simples (LGPD). */
export default function Privacy() {
  return (
    <div className="mx-auto min-h-dvh max-w-xl bg-surface">
      <header className="sticky top-0 z-10 bg-surface pt-[env(safe-area-inset-top)]">
        <div className="flex h-16 items-center gap-1 px-1">
          <Link to="/" className="state-layer grid size-12 place-items-center rounded-full text-on-surface-variant" aria-label="Voltar ao mapa" title="Voltar ao mapa">
            <Icon name="arrow_back" />
          </Link>
          <h1 className="type-title-large-emphasized">Privacidade</h1>
        </div>
      </header>
      <main className="space-y-4 px-4 pt-2 pb-10">
        <p className="type-body-large text-on-surface-variant">O Sinaliza foi feito para você relatar problemas da cidade sem se identificar.</p>
        {SECTIONS.map((s) => (
          <Card key={s.title} className="p-4">
            <h2 className="mb-3 flex items-center gap-3 type-title-medium-emphasized">
              <span className="grid size-10 place-items-center rounded-corner-md bg-secondary-container text-on-secondary-container">
                <Icon name={s.icon} size={22} />
              </span>
              {s.title}
            </h2>
            <ul className="list-disc space-y-2 pl-6 type-body-large marker:text-on-surface-variant">
              {s.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </Card>
        ))}
      </main>
    </div>
  );
}

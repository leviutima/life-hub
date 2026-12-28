export interface SkillParameter {
  name: string;
  title: string;
  kind: 'text' | 'day' | 'time';
  required?: boolean;
}

export interface SkillDefinition {
  name: string;
  title: string;
  request: string;
  risk: 'read' | 'undo' | 'confirm';
  asks?: string;
  phrases: string[];
  parameters?: SkillParameter[];
}

const day = (required = false): SkillParameter => ({
  name: 'dia',
  title: 'o dia',
  kind: 'day',
  required,
});

const title = (label: string, required = false): SkillParameter => ({
  name: 'titulo',
  title: label,
  kind: 'text',
  required,
});

export const SKILLS = [
  {
    name: 'day.show',
    title: 'Ver o dia',
    request: 'resumo_do_dia',
    risk: 'read',
    phrases: [
      'como está meu dia',
      'o que tenho para hoje',
      'quais são minhas tarefas de hoje',
      'quais as tarefas de hoje',
      'mostra minhas tarefas',
      'o que tenho para {dia}',
      'como está meu dia {dia}',
      'quais são as tarefas de {dia}',
      'o que tenho para fazer hoje',
      'minhas tarefas',
      'o que tem {dia}',
      'o que tem para {dia}',
      'o que tenho {dia}',
      'tem alguma coisa para {dia}',
      'tem algo para {dia}',
      'minha agenda de {dia}',
    ],
    parameters: [day()],
  },
  {
    name: 'day.left',
    title: 'Ver o que falta hoje',
    request: 'o_que_falta',
    risk: 'read',
    phrases: [
      'o que falta hoje',
      'o que falta',
      'quanto falta',
      'ainda tem coisa para fazer',
      'falta alguma coisa',
      'o que ainda falta fazer',
      'falta muita coisa',
      'sobrou alguma coisa',
      'sobrou algo',
      'o que sobrou hoje',
    ],
  },
  {
    name: 'task.create',
    title: 'Criar tarefa',
    request: 'criar_tarefa',
    risk: 'undo',
    phrases: [
      'cria uma tarefa para {titulo}',
      'criar tarefa {titulo}',
      'cria a tarefa {titulo}',
      'nova tarefa {titulo}',
      'cria uma tarefa',
      'anota {titulo}',
      'anota para mim {titulo}',
      'me lembra de {titulo}',
      'coloca {titulo} nas tarefas',
      'adiciona {titulo} nas tarefas',
      'preciso {titulo} {dia}',
      'tarefa nova {titulo}',
      'adiciona {titulo}',
      'adiciona {titulo} na lista',
      'coloca {titulo} na lista',
      'coloca para eu {titulo}',
      'tenho que {titulo} {dia}',
      'não me deixa esquecer de {titulo}',
    ],
    parameters: [
      title('o nome da tarefa', true),
      day(),
      { name: 'horario', title: 'o horário', kind: 'time' },
    ],
  },
  {
    name: 'task.complete',
    title: 'Concluir tarefa',
    request: 'concluir_tarefa',
    risk: 'undo',
    phrases: [
      'terminei {titulo}',
      'já fiz {titulo}',
      'marca {titulo} como feita',
      'marca {titulo} como feito',
      'marca {titulo} como concluída',
      'conclui {titulo}',
      'conclui a tarefa {titulo}',
      'acabei {titulo}',
      'finalizei {titulo}',
      'feito {titulo}',
      'já paguei {titulo}',
      'já comprei {titulo}',
      'já mandei {titulo}',
      'marca como feita {titulo}',
    ],
    parameters: [title('a tarefa', true)],
  },
  {
    name: 'task.postpone',
    title: 'Adiar tarefas',
    request: 'adiar_tarefas',
    risk: 'undo',
    phrases: [
      'adia tudo para {dia}',
      'joga tudo para {dia}',
      'passa tudo para {dia}',
      'joga o que sobrou para {dia}',
      'passa o que sobrou para {dia}',
      'passa o resto para {dia}',
      'passa as tarefas para {dia}',
      'adia as tarefas para {dia}',
      'deixa o resto para {dia}',
      'adia {titulo} para {dia}',
      'deixa {titulo} para {dia}',
      'passa {titulo} para {dia}',
      'muda {titulo} para {dia}',
      'deixa tudo para {dia}',
      'move tudo para {dia}',
      'move {titulo} para {dia}',
      'remarca {titulo} para {dia}',
      'joga {titulo} para {dia}',
      'joga para {dia} o que sobrou',
      'não vou conseguir hoje passa tudo para {dia}',
    ],
    parameters: [day(true), title('a tarefa')],
  },
  {
    name: 'habit.check',
    title: 'Marcar hábito',
    request: 'marcar_habito',
    risk: 'undo',
    phrases: [
      'marca o hábito {habito}',
      'fiz {habito} hoje',
      'já fiz o hábito {habito}',
      'marca o hábito de {habito}',
    ],
    parameters: [
      { name: 'habito', title: 'o hábito', kind: 'text', required: true },
    ],
  },
  {
    name: 'goal.show',
    title: 'Ver metas',
    request: 'ver_metas',
    risk: 'read',
    phrases: [
      'como estão minhas metas',
      'mostra minhas metas',
      'mostra as metas',
      'como está a meta {titulo}',
      'quanto falta para {titulo}',
      'minhas metas',
      'como está minha meta de {titulo}',
      'estou perto da meta {titulo}',
      'quanto falta para a meta {titulo}',
    ],
    parameters: [title('a meta')],
  },
  {
    name: 'server.show',
    title: 'Ver o servidor',
    request: 'estado_servidor',
    risk: 'read',
    phrases: [
      'como está o servidor',
      'o servidor está bem',
      'está tudo no ar',
      'está tudo funcionando',
      'está tudo rodando certo',
      'caiu alguma coisa',
      'caiu algo',
      'como está a memória do servidor',
      'está tudo certo no servidor',
      'o servidor está de boa',
      'tem algo errado no servidor',
      'tem alguma coisa errada no servidor',
      'quanto de memória o servidor está usando',
      'quanto de disco o servidor está usando',
    ],
  },
  {
    name: 'application.show',
    title: 'Ver uma aplicação',
    request: 'estado_aplicacao',
    risk: 'read',
    phrases: [
      'como está o {aplicacao}',
      '{aplicacao} está no ar',
      '{aplicacao} está funcionando',
      '{aplicacao} caiu',
      'por que o {aplicacao} parou',
      '{aplicacao} está de pé',
      '{aplicacao} está rodando',
      '{aplicacao} está fora do ar',
      'por que o {aplicacao} caiu',
    ],
    parameters: [
      { name: 'aplicacao', title: 'a aplicação', kind: 'text', required: true },
    ],
  },
  {
    name: 'backup.show',
    title: 'Ver o backup',
    request: 'estado_backup',
    risk: 'read',
    phrases: [
      'quando foi o último backup',
      'o backup está em dia',
      'o backup está ok',
      'o backup rodou',
      'como está o backup',
      'último backup',
      'fez backup hoje',
      'fez o backup',
      'está fazendo backup',
      'está tudo certo com o backup',
    ],
  },
  {
    name: 'computer.show',
    title: 'Ver o computador',
    request: 'estado_computador',
    risk: 'read',
    phrases: [
      'o computador está ligado',
      'o computador está desligado',
      'como está o computador',
      'desde quando o computador está ligado',
      'deixei o computador ligado',
      'o computador está on',
    ],
  },
  {
    name: 'computer.on',
    title: 'Ligar o computador',
    request: 'ligar_computador',
    risk: 'undo',
    phrases: [
      'liga o computador',
      'liga meu computador',
      'liga o computador para mim',
      'acorda o computador',
    ],
  },
  {
    name: 'computer.off',
    title: 'Desligar o computador',
    request: 'desligar_computador',
    risk: 'confirm',
    asks: 'confirmar_desligar',
    phrases: [
      'desliga o computador',
      'desliga meu computador',
      'desliga o computador para mim',
      'estou saindo desliga o computador',
      'vou dormir desliga o computador',
      'desliga tudo estou indo dormir',
      'esqueci o computador ligado desliga',
    ],
  },
  {
    name: 'computer.restart',
    title: 'Reiniciar o computador',
    request: 'reiniciar_computador',
    risk: 'confirm',
    asks: 'confirmar_reiniciar',
    phrases: [
      'reinicia o computador',
      'reinicia meu computador',
      'dá um restart no computador',
      'dá um reboot no computador',
    ],
  },
] as const satisfies readonly SkillDefinition[];

export type SkillName = (typeof SKILLS)[number]['name'];

export function definitionOf(name: string): SkillDefinition | undefined {
  return SKILLS.find((skill) => skill.name === name);
}

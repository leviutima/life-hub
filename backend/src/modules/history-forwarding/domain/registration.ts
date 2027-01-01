import { ANSWERS } from '../../assistant-skills/domain/answers.js';
import { SKILLS } from '../../assistant-skills/domain/skills.js';

export const EVENT_TITLES = {
  'computer.on': 'Computador ligou',
  'computer.off': 'Computador desligou',
  'task.created': 'Tarefa criada',
  'task.changed': 'Tarefa alterada',
  'task.completed': 'Tarefa concluída',
  'task.deleted': 'Tarefa apagada',
  'habit.created': 'Hábito criado',
  'habit.changed': 'Hábito alterado',
  'habit.deleted': 'Hábito apagado',
  'habit.checked': 'Hábito feito',
  'habit.unchecked': 'Hábito desmarcado',
  'habit.skipped': 'Hábito pulado',
  'habit.unskipped': 'Hábito não está mais pulado',
  'day_off.marked': 'Dia de folga',
  'day_off.unmarked': 'Dia deixou de ser folga',
  'goal.created': 'Meta criada',
  'goal.changed': 'Meta alterada',
  'goal.completed': 'Meta concluída',
  'goal.deleted': 'Meta apagada',
  'book.created': 'Livro adicionado',
  'book.changed': 'Livro alterado',
  'book.completed': 'Livro terminado',
  'book.deleted': 'Livro apagado',
  'book.progressed': 'Leitura avançou',
  'book.progress_cleared': 'Progresso de leitura apagado',
} as const;

export type HistoryEventType = keyof typeof EVENT_TITLES;

export const MEASUREMENTS = {
  'cpu.used': { title: 'Processador', unit: '%' },
  'memory.used': { title: 'Memória', unit: '%' },
  'disk.used': { title: 'Disco', unit: '%' },
  'system.load': { title: 'Carga', unit: '' },
  'network.received': { title: 'Rede recebida', unit: 'bytes/s' },
  'network.sent': { title: 'Rede enviada', unit: 'bytes/s' },
  temperature: { title: 'Temperatura', unit: '°C' },
  'battery.level': { title: 'Bateria', unit: '%' },
  'battery.charging': { title: 'Bateria carregando', unit: '' },
  'backup.age': { title: 'Idade do último backup', unit: 'horas' },
  'application.running': { title: 'Aplicação no ar', unit: '' },
  'application.memory': { title: 'Memória da aplicação', unit: 'bytes' },
} as const;

export type MeasurementName = keyof typeof MEASUREMENTS;

export const REGISTRATION = {
  title: 'Life Hub',
  events: Object.entries(EVENT_TITLES).map(([type, title]) => ({
    type,
    title,
  })),
  measurements: Object.entries(MEASUREMENTS).map(([name, definition]) => ({
    name,
    ...definition,
  })),
  skills: SKILLS,
  answers: ANSWERS,
};

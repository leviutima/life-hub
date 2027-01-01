import { readdirSync, readFileSync } from 'node:fs';
import { ANSWERS } from './answers.js';
import { SKILLS } from './skills.js';

const FROM_THE_ASSISTANT = ['nada_para_desfazer', 'desfeito'];

describe('skills', () => {
  it('has the slots of every phrase among the parameters', () => {
    for (const skill of SKILLS) {
      const names: string[] =
        'parameters' in skill ? skill.parameters.map(({ name }) => name) : [];
      for (const phrase of skill.phrases) {
        for (const [, slot] of phrase.matchAll(/\{(\w+)\}/g)) {
          expect(names, phrase).toContain(slot);
        }
      }
    }
  });

  it('has an answer for every situation', () => {
    const folder = new URL('.', import.meta.url);
    const code = [
      ...readdirSync(folder)
        .filter((name) => name.endsWith('-skills.ts'))
        .map((name) => new URL(name, folder)),
      new URL('../application/use-cases/run-skill.use-case.ts', folder),
    ]
      .map((file) => readFileSync(file, 'utf8'))
      .join('\n');
    const situations = [
      ...code.matchAll(/situation: '(\w+)'/g),
      ...code.matchAll(
        /'((?:tarefa|habito|meta|aplicacao|backup|ligando|desligando|reiniciando)s?_\w+)'/g,
      ),
    ].map(([, name]) => name!);
    expect(situations.length).toBeGreaterThan(30);
    for (const name of situations) {
      if (!FROM_THE_ASSISTANT.includes(name) && name !== 'confirmar_varias') {
        expect(Object.keys(ANSWERS)).toContain(name);
      }
    }
  });
});

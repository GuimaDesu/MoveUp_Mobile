export const muscleGroups = ['Todos', 'Peito', 'Costas', 'Pernas', 'Ombros', 'Tríceps'] as const;

export type EquipmentExercise = {
  id: string;
  name: string;
  group: Exclude<(typeof muscleGroups)[number], 'Todos'>;
  muscles: string[];
  equipment: string;
  steps: string[];
};

export const exerciseCatalog: EquipmentExercise[] = [
  { id: 'bench-press', name: 'Supino reto', group: 'Peito', muscles: ['Peitoral', 'Tríceps', 'Deltóide'], equipment: 'Barra', steps: ['Apoia os pés no chão e mantém as omoplatas apoiadas.', 'Desce a barra com controlo em direção ao peito.', 'Empurra a barra para cima sem perder a posição.'] },
  { id: 'squat', name: 'Agachamento', group: 'Pernas', muscles: ['Quadríceps', 'Glúteos', 'Isquiotibiais'], equipment: 'Barra', steps: ['Fica com os pés bem apoiados.', 'Flete os joelhos e a anca com controlo.', 'Regressa à posição inicial mantendo o equilíbrio.'] },
  { id: 'shoulder-press', name: 'Press de ombros', group: 'Ombros', muscles: ['Deltóide anterior', 'Tríceps'], equipment: 'Máquina', steps: ['Ajusta o banco para iniciar com as pegas à altura dos ombros.', 'Empurra as pegas para cima mantendo as costas apoiadas.', 'Volta lentamente à posição inicial.'] },
  { id: 'lat-pulldown', name: 'Puxada à frente', group: 'Costas', muscles: ['Grande dorsal', 'Bíceps', 'Rombóides'], equipment: 'Máquina', steps: ['Ajusta o apoio das coxas para ficares estável.', 'Puxa a barra em direção à parte superior do peito.', 'Estende os braços com controlo.'] },
  { id: 'leg-press', name: 'Leg Press 45°', group: 'Pernas', muscles: ['Quadríceps', 'Glúteos', 'Gémeos'], equipment: 'Máquina', steps: ['Posiciona os pés à largura dos ombros.', 'Mantém as costas encostadas ao banco.', 'Flete os joelhos com controlo e empurra a plataforma.'] },
  { id: 'lateral-raise', name: 'Elevações laterais', group: 'Ombros', muscles: ['Deltóide lateral'], equipment: 'Halteres', steps: ['Mantém os cotovelos ligeiramente fletidos.', 'Eleva os braços lateralmente até à altura dos ombros.', 'Baixa os halteres de forma controlada.'] },
  { id: 'triceps-pushdown', name: 'Tríceps na polia', group: 'Tríceps', muscles: ['Tríceps'], equipment: 'Polia', steps: ['Mantém os cotovelos junto ao tronco.', 'Estende os braços, empurrando a pega para baixo.', 'Deixa a pega subir com controlo.'] },
];

export const equipmentCodePrefix = 'moveup:';

export function findEquipment(value: string) {
  const code = value.trim().toLowerCase();
  if (!code.startsWith(equipmentCodePrefix)) return undefined;
  return exerciseCatalog.find((exercise) => code === equipmentCodePrefix + exercise.id);
}

export function searchExercises(query: string, group: (typeof muscleGroups)[number]) {
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);
  return exerciseCatalog.filter((exercise) => {
    const searchable = normalize([exercise.name, exercise.group, exercise.equipment, ...exercise.muscles].join(' '));
    return (group === 'Todos' || exercise.group === group) && terms.every((term) => searchable.includes(term));
  });
}

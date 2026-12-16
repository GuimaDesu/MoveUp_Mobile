import type { VideoSource } from 'expo-video';
import type { ImageSourcePropType } from 'react-native';

export const muscleGroups = ['Todos', 'Peito', 'Costas', 'Pernas', 'Ombros', 'Tríceps', 'Bíceps'] as const;

export type EquipmentExercise = {
  id: string;
  name: string;
  group: string;
  muscles: string[];
  equipment: string;
  description: string;
  steps: string[];
  // Use bundled assets for offline access, or direct URLs for hosted media.
  media?: {
    image?: ImageSourcePropType;
    video?: NonNullable<VideoSource>;
  };
};

export type ScannedEquipment = {
  name: string;
  instructions: string;
  exercises: EquipmentExercise[];
};

export const exerciseCatalog: EquipmentExercise[] = [
  {
    id: 'bench-press', name: 'Supino reto', group: 'Peito',
    muscles: ['Peitoral', 'Tríceps', 'Deltoide'], equipment: 'Barra',
    description: 'Deitado no banco, empurra a barra para trabalhar o peito, os tríceps e os ombros.',
    steps: ['Apoia os pés no chão e mantém as omoplatas apoiadas.', 'Desce a barra com controlo em direção ao peito.', 'Empurra a barra para cima sem perder a posição.'],
  },
  {
    id: 'squat', name: 'Agachamento', group: 'Pernas',
    muscles: ['Quadríceps', 'Glúteos', 'Isquiotibiais'], equipment: 'Barra',
    description: 'Flete os joelhos e a anca para baixar o corpo e volta a subir. Trabalha as coxas e os glúteos.',
    steps: ['Fica com os pés bem apoiados.', 'Flete os joelhos e a anca com controlo.', 'Regressa à posição inicial mantendo o equilíbrio.'],
  },
  {
    id: 'shoulder-press', name: 'Press de ombros', group: 'Ombros',
    muscles: ['Deltoide anterior', 'Tríceps'], equipment: 'Máquina',
    description: 'Empurra as pegas acima da cabeça para trabalhar os ombros e os tríceps.',
    steps: ['Ajusta o banco para iniciar com as pegas à altura dos ombros.', 'Empurra as pegas para cima mantendo as costas apoiadas.', 'Volta lentamente à posição inicial.'],
  },
  {
    id: 'lat-pulldown', name: 'Puxada à frente', group: 'Costas',
    muscles: ['Grande dorsal', 'Bíceps', 'Romboides'], equipment: 'Máquina',
    description: 'Puxa a barra de cima para baixo, em direção ao peito, para trabalhar as costas e os bíceps.',
    steps: ['Ajusta o apoio das coxas para ficares estável.', 'Puxa a barra em direção à parte superior do peito.', 'Estende os braços com controlo.'],
  },
  {
    id: 'leg-press', name: 'Leg Press 45°', group: 'Pernas',
    muscles: ['Quadríceps', 'Glúteos', 'Gémeos'], equipment: 'Máquina',
    description: 'Empurra a plataforma com os pés para trabalhar sobretudo os quadríceps e os glúteos.',
    steps: ['Posiciona os pés à largura dos ombros.', 'Mantém as costas encostadas ao banco.', 'Flete os joelhos com controlo e empurra a plataforma.'],
  },
  {
    id: 'lateral-raise', name: 'Elevações laterais', group: 'Ombros',
    muscles: ['Deltoide lateral'], equipment: 'Halteres',
    description: 'Levanta os halteres para os lados, até à altura dos ombros, para trabalhar a parte lateral do ombro.',
    steps: ['Mantém os cotovelos ligeiramente fletidos.', 'Eleva os braços lateralmente até à altura dos ombros.', 'Baixa os halteres de forma controlada.'],
  },
  {
    id: 'triceps-pushdown', name: 'Tríceps na polia', group: 'Tríceps',
    muscles: ['Tríceps'], equipment: 'Polia',
    description: 'Estende os cotovelos e empurra a pega para baixo para trabalhar a parte de trás dos braços.',
    steps: ['Mantém os cotovelos junto ao tronco.', 'Estende os braços, empurrando a pega para baixo.', 'Deixa a pega subir com controlo.'],
  },
  {
    id: 'seated-row', name: 'Remada sentada', group: 'Costas',
    muscles: ['Grande dorsal', 'Romboides', 'Bíceps'], equipment: 'Polia',
    description: 'Sentado, puxa a pega em direção ao abdómen para trabalhar as costas e os bíceps.',
    steps: ['Apoia os pés e mantém os joelhos ligeiramente fletidos.', 'Puxa a pega para o abdómen, com os cotovelos junto ao tronco.', 'Estende os braços devagar, mantendo o tronco estável.'],
  },
  {
    id: 'biceps-curl', name: 'Curl de bíceps', group: 'Bíceps',
    muscles: ['Bíceps', 'Braquial'], equipment: 'Halteres',
    description: 'Flete os cotovelos para elevar os halteres e trabalhar a parte da frente dos braços.',
    steps: ['Começa com os braços ao lado do tronco e as palmas viradas para a frente.', 'Sobe os halteres sem balançar o corpo.', 'Baixa os halteres devagar.'],
  },
  {
    id: 'leg-extension', name: 'Extensão de pernas', group: 'Pernas',
    muscles: ['Quadríceps'], equipment: 'Máquina',
    description: 'Estende os joelhos contra o rolo da máquina para trabalhar a parte da frente das coxas.',
    steps: ['Ajusta o banco e coloca o rolo acima dos tornozelos.', 'Levanta o rolo estendendo os joelhos com controlo.', 'Baixa o rolo devagar até à posição inicial.'],
  },
  {
    id: 'leg-curl', name: 'Flexão de pernas', group: 'Pernas',
    muscles: ['Isquiotibiais'], equipment: 'Máquina',
    description: 'Flete os joelhos contra a resistência da máquina para trabalhar a parte de trás das coxas.',
    steps: ['Ajusta a máquina para alinhar os joelhos com o eixo do rolo.', 'Flete os joelhos com controlo e mantém a anca apoiada.', 'Volta à posição inicial devagar.'],
  },
];

export const equipmentCodePrefix = 'moveup:';

export function findEquipment(value: string) {
  const code = value.trim().toLowerCase();
  if (!code.startsWith(equipmentCodePrefix)) return undefined;
  return exerciseCatalog.find((exercise) => code === equipmentCodePrefix + exercise.id);
}

export function searchExercises(query: string, group: string, catalog = exerciseCatalog) {
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);
  return catalog.filter((exercise) => {
    const searchable = normalize([exercise.name, exercise.group, exercise.equipment, ...exercise.muscles].join(' '));
    return (group === 'Todos' || exercise.group === group) && terms.every((term) => searchable.includes(term));
  });
}

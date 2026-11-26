// Contenu des cours.
// Mots : [mot dans la langue cible, traduction française, [alternatives acceptées]]
// Phrases : [phrase dans la langue cible, traduction française]
window.COURSES = {
  en: {
    name: 'Anglais',
    flag: '🇬🇧',
    lang: 'en-GB',
    units: [
      {
        title: 'Les bases',
        desc: 'Saluer, se présenter, compter',
        color: '#6c4cf5',
        lessons: [
          {
            title: 'Salutations', icon: '👋',
            words: [['hello', 'bonjour', ['hi']], ['goodbye', 'au revoir', ['bye']], ['yes', 'oui'], ['no', 'non'], ['thank you', 'merci', ['thanks']], ['please', "s'il vous plaît"]],
            sentences: [['Hello, I am Paul.', 'Bonjour, je suis Paul.'], ['Thank you very much.', 'Merci beaucoup.'], ['Goodbye and thank you.', 'Au revoir et merci.']]
          },
          {
            title: 'Se présenter', icon: '🙂',
            words: [['I', 'je'], ['you', 'tu'], ['man', 'homme'], ['woman', 'femme'], ['boy', 'garçon'], ['girl', 'fille']],
            sentences: [['My name is Anna.', "Je m'appelle Anna."], ['I am a woman.', 'Je suis une femme.'], ['You are a boy.', 'Tu es un garçon.']]
          },
          {
            title: 'Les nombres', icon: '🔢',
            words: [['one', 'un'], ['two', 'deux'], ['three', 'trois'], ['four', 'quatre'], ['five', 'cinq'], ['six', 'six']],
            sentences: [['I have two cats.', "J'ai deux chats."], ['She is five.', 'Elle a cinq ans.'], ['We are three.', 'Nous sommes trois.']]
          }
        ]
      },
      {
        title: 'À table',
        desc: 'Nourriture et restaurant',
        color: '#0fa882',
        lessons: [
          {
            title: 'Nourriture', icon: '🍎',
            words: [['bread', 'pain'], ['water', 'eau'], ['apple', 'pomme'], ['milk', 'lait'], ['cheese', 'fromage'], ['coffee', 'café']],
            sentences: [['I eat an apple.', 'Je mange une pomme.'], ['She drinks water.', "Elle boit de l'eau."], ['The bread is good.', 'Le pain est bon.']]
          },
          {
            title: 'Au restaurant', icon: '🍽️',
            words: [['fish', 'poisson'], ['chicken', 'poulet'], ['rice', 'riz'], ['soup', 'soupe'], ['tea', 'thé'], ['the bill', "l'addition", ['bill', 'the check', 'check']]],
            sentences: [['I would like a tea, please.', "Je voudrais un thé, s'il vous plaît."], ['The soup is hot.', 'La soupe est chaude.'], ['We eat chicken and rice.', 'Nous mangeons du poulet et du riz.']]
          }
        ]
      },
      {
        title: 'Chez moi',
        desc: 'Famille et maison',
        color: '#e8590c',
        lessons: [
          {
            title: 'La famille', icon: '👨‍👩‍👧',
            words: [['mother', 'mère', ['mom', 'mum']], ['father', 'père', ['dad']], ['sister', 'sœur'], ['brother', 'frère'], ['son', 'fils'], ['grandmother', 'grand-mère', ['grandma']]],
            sentences: [['I have a brother.', "J'ai un frère."], ['My sister is tall.', 'Ma sœur est grande.'], ['This is my father.', "C'est mon père."]]
          },
          {
            title: 'La maison', icon: '🏠',
            words: [['house', 'maison'], ['cat', 'chat'], ['dog', 'chien'], ['table', 'table'], ['bed', 'lit'], ['door', 'porte']],
            sentences: [['The dog is under the table.', 'Le chien est sous la table.'], ['The cat sleeps on the bed.', 'Le chat dort sur le lit.'], ['The house is big.', 'La maison est grande.']]
          }
        ]
      },
      {
        title: 'En voyage',
        desc: 'Se déplacer et décrire',
        color: '#d6336c',
        lessons: [
          {
            title: 'Voyager', icon: '✈️',
            words: [['train', 'train'], ['plane', 'avion', ['airplane']], ['hotel', 'hôtel'], ['ticket', 'billet'], ['beach', 'plage'], ['city', 'ville', ['town']]],
            sentences: [['Where is the hotel?', "Où est l'hôtel ?"], ['I take the train.', 'Je prends le train.'], ['The beach is beautiful.', 'La plage est belle.']]
          },
          {
            title: 'Les couleurs', icon: '🎨',
            words: [['red', 'rouge'], ['blue', 'bleu'], ['green', 'vert'], ['black', 'noir'], ['white', 'blanc'], ['yellow', 'jaune']],
            sentences: [['The car is red.', 'La voiture est rouge.'], ['I like the blue sea.', "J'aime la mer bleue."], ['The cat is black and white.', 'Le chat est noir et blanc.']]
          }
        ]
      }
    ]
  },

  es: {
    name: 'Espagnol',
    flag: '🇪🇸',
    lang: 'es-ES',
    units: [
      {
        title: 'Los básicos',
        desc: 'Saluer, se présenter, compter',
        color: '#6c4cf5',
        lessons: [
          {
            title: 'Salutations', icon: '👋',
            words: [['hola', 'bonjour'], ['adiós', 'au revoir'], ['sí', 'oui'], ['no', 'non'], ['gracias', 'merci'], ['por favor', "s'il vous plaît"]],
            sentences: [['Hola, soy Pablo.', 'Bonjour, je suis Pablo.'], ['Muchas gracias.', 'Merci beaucoup.'], ['Adiós y gracias.', 'Au revoir et merci.']]
          },
          {
            title: 'Se présenter', icon: '🙂',
            words: [['yo', 'je'], ['tú', 'tu'], ['hombre', 'homme'], ['mujer', 'femme'], ['niño', 'garçon'], ['niña', 'fille']],
            sentences: [['Me llamo Ana.', "Je m'appelle Ana."], ['Soy una mujer.', 'Je suis une femme.'], ['Tú eres un niño.', 'Tu es un garçon.']]
          },
          {
            title: 'Les nombres', icon: '🔢',
            words: [['uno', 'un'], ['dos', 'deux'], ['tres', 'trois'], ['cuatro', 'quatre'], ['cinco', 'cinq'], ['seis', 'six']],
            sentences: [['Tengo dos gatos.', "J'ai deux chats."], ['Ella tiene cinco años.', 'Elle a cinq ans.'], ['Somos tres.', 'Nous sommes trois.']]
          }
        ]
      },
      {
        title: 'A la mesa',
        desc: 'Nourriture et restaurant',
        color: '#0fa882',
        lessons: [
          {
            title: 'Nourriture', icon: '🍎',
            words: [['pan', 'pain'], ['agua', 'eau'], ['manzana', 'pomme'], ['leche', 'lait'], ['queso', 'fromage'], ['café', 'café']],
            sentences: [['Como una manzana.', 'Je mange une pomme.'], ['Ella bebe agua.', "Elle boit de l'eau."], ['El pan es bueno.', 'Le pain est bon.']]
          },
          {
            title: 'Au restaurant', icon: '🍽️',
            words: [['pescado', 'poisson'], ['pollo', 'poulet'], ['arroz', 'riz'], ['sopa', 'soupe'], ['té', 'thé'], ['la cuenta', "l'addition", ['cuenta']]],
            sentences: [['Quiero un té, por favor.', "Je voudrais un thé, s'il vous plaît."], ['La sopa está caliente.', 'La soupe est chaude.'], ['Comemos pollo con arroz.', 'Nous mangeons du poulet avec du riz.']]
          }
        ]
      },
      {
        title: 'En casa',
        desc: 'Famille et maison',
        color: '#e8590c',
        lessons: [
          {
            title: 'La famille', icon: '👨‍👩‍👧',
            words: [['madre', 'mère', ['mamá']], ['padre', 'père', ['papá']], ['hermana', 'sœur'], ['hermano', 'frère'], ['hijo', 'fils'], ['abuela', 'grand-mère']],
            sentences: [['Tengo un hermano.', "J'ai un frère."], ['Mi hermana es alta.', 'Ma sœur est grande.'], ['Este es mi padre.', "C'est mon père."]]
          },
          {
            title: 'La maison', icon: '🏠',
            words: [['casa', 'maison'], ['gato', 'chat'], ['perro', 'chien'], ['mesa', 'table'], ['cama', 'lit'], ['puerta', 'porte']],
            sentences: [['El perro está debajo de la mesa.', 'Le chien est sous la table.'], ['El gato duerme en la cama.', 'Le chat dort sur le lit.'], ['La casa es grande.', 'La maison est grande.']]
          }
        ]
      },
      {
        title: 'De viaje',
        desc: 'Se déplacer et décrire',
        color: '#d6336c',
        lessons: [
          {
            title: 'Voyager', icon: '✈️',
            words: [['tren', 'train'], ['avión', 'avion'], ['hotel', 'hôtel'], ['billete', 'billet'], ['playa', 'plage'], ['ciudad', 'ville']],
            sentences: [['¿Dónde está el hotel?', "Où est l'hôtel ?"], ['Tomo el tren.', 'Je prends le train.'], ['La playa es bonita.', 'La plage est belle.']]
          },
          {
            title: 'Les couleurs', icon: '🎨',
            words: [['rojo', 'rouge'], ['azul', 'bleu'], ['verde', 'vert'], ['negro', 'noir'], ['blanco', 'blanc'], ['amarillo', 'jaune']],
            sentences: [['El coche es rojo.', 'La voiture est rouge.'], ['Me gusta el mar azul.', "J'aime la mer bleue."], ['El gato es negro y blanco.', 'Le chat est noir et blanc.']]
          }
        ]
      }
    ]
  }
};

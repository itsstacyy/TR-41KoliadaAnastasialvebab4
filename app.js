// ====================================================================
// 1. БАЗОВІ КЛАСИ ТА УТИЛІТИ
// ====================================================================


class Question {
    constructor(id, text, type, level, points = 1) {
        this.id = id;
        this.text = text;
        this.type = type; 
        this.level = level;
        this.points = points;
    }

    checkAnswer(userAnswer) {
        throw new Error(`Метод checkAnswer() не реалізовано для типу ${this.type}!`);
    }

    render() {
        return `<div class="question-item" data-id="${this.id}">
                    <p>${this.id}. ${this.text}</p>
                    <div class="question-content">
                        </div>
                </div>`;
    }

    // Статичний метод для перемішування масиву (використовується для питань та відповідей)
    static shuffleArray(array) {
        const arr = [...array]; 
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]]; 
        }
        return arr;
    }
}

// ====================================================================
// 2. СПЕЦІАЛІЗОВАНІ КЛАСИ ДЛЯ ТИПІВ ЗАВДАНЬ (НАСЛІДУВАННЯ)
// ====================================================================

/** Запитання з однією правильною відповіддю (radio buttons) */
class RadioQuestion extends Question {
    constructor(id, text, level, options, correctAnswer) {
        super(id, text, 'radio', level);
        this.options = Question.shuffleArray(options); 
        this.correctAnswer = correctAnswer;
    }

    checkAnswer(userAnswer) {
        return userAnswer === this.correctAnswer;
    }
    
    render() {
        let html = super.render().replace('</div>', 
            this.options.map((option) => 
                `<label><input type="radio" name="q_${this.id}" value="${option}"> ${option}</label><br>`
            ).join('') + '</div>'
        );
        return html;
    }
}

/** Запитання з кількома правильними відповідями (checkboxes) */
class CheckboxQuestion extends Question {
    constructor(id, text, level, options, correctAnswers) {
        super(id, text, 'checkbox', level, correctAnswers.length); 
        this.options = Question.shuffleArray(options); 
        this.correctAnswers = correctAnswers.sort();
    }

    checkAnswer(userAnswers) {
        if (!userAnswers || userAnswers.length !== this.correctAnswers.length) return false;
        
        const sortedUserAnswers = userAnswers.sort();
        return sortedUserAnswers.every((val, index) => val === this.correctAnswers[index]);
    }

    render() {
        let html = super.render().replace('</div>', 
            this.options.map((option) => 
                `<label><input type="checkbox" name="q_${this.id}" value="${option}"> ${option}</label><br>`
            ).join('') + '</div>'
        );
        return html;
    }
}

/** Запитання з вибором відповіді з випадаючого списку (select) 
 * ВИПРАВЛЕНО: Додано "Оберіть відповідь" як disabled/selected опцію, щоб її не можна було вибрати як відповідь.
*/
class SelectQuestion extends Question {
    constructor(id, text, level, options, correctAnswer) {
        super(id, text, 'select', level);
        this.options = Question.shuffleArray(options); 
        this.correctAnswer = correctAnswer;
    }

    checkAnswer(userAnswer) {
        return userAnswer === this.correctAnswer;
    }

    render() {
        // Додаємо стартовий елемент окремо з disabled та selected
        let selectOptions = `<option value="" disabled selected>Оберіть відповідь</option>`;
        
        selectOptions += this.options.map((option) => 
            `<option value="${option}">${option}</option>`
        ).join('');

        let html = super.render().replace('</div>', 
            `<select name="q_${this.id}">${selectOptions}</select>` + '</div>'
        );
        return html;
    }
}

/** Завдання на заповнення пропусків у коді (fill-in-the-blank) */
class FillBlankQuestion extends Question {
    constructor(id, text, level, codeTemplate, correctWords) {
        super(id, text, 'blank', level, correctWords.length);
        this.codeTemplate = codeTemplate; 
        this.correctWords = correctWords.map(w => w.toLowerCase());
    }

    checkAnswer(userAnswers) {
        if (!userAnswers || userAnswers.length !== this.correctWords.length) return false;
        return userAnswers.every((ans, index) => ans.trim().toLowerCase() === this.correctWords[index]);
    }
    
    render() {
        const placeholders = this.codeTemplate.split('___');
        let renderedCode = placeholders.map((part, index) => {
            if (index < placeholders.length - 1) {
                return `${part}<input type="text" name="q_${this.id}_${index}" size="15" class="blank-input" placeholder="Пропуск ${index+1}">`;
            }
            return part;
        }).join('');

        let html = super.render().replace('</div>', 
            `
            <p>Заповніть пропуски у коді (___) правильними методами/ключами:</p>
            <pre><code>${renderedCode}</code></pre>
            ` + '</div>'
        );
        return html;
    }
}

/** Завдання на встановлення відповідності (Drag & Drop) 
 * ВИПРАВЛЕНО: Відображення визначень у цілях для перетягування
*/
class MatchQuestion extends Question {
    constructor(id, text, level, pairs) {
        super(id, text, 'match', level, pairs.length);
        this.pairs = pairs; 
        
        // Робота з масивами: map
        this.terms = Question.shuffleArray(pairs.map(p => p.term));
        this.definitions = Question.shuffleArray(pairs.map(p => p.definition));
    }

    checkAnswer(userMatches) {
        let correctCount = 0;
        this.pairs.forEach(pair => {
            // Перевіряємо, чи термін з пари співпадає з визначенням, куди його перетягнули
            if (userMatches[pair.term] === pair.definition) {
                correctCount++;
            }
        });
        return correctCount === this.pairs.length;
    }
    
    render() {
        let termsHtml = this.terms.map(term => 
            `<div class="dnd-item" draggable="true" data-term="${term}">${term}</div>`
        ).join('');
        
        // Включаємо визначення у ціль для перетягування
        let dropsHtml = this.definitions.map(def => 
            `<div class="dnd-drop-target" data-definition="${def}">
                <p class="dnd-definition-text">${def}</p> 
                <span class="dnd-placeholder">[Перетягніть сюди]</span>
            </div>`
        ).join('');
        
        let html = super.render().replace('</div>', 
            `
            <p>Перетягніть метод (ліворуч) до його правильного опису (праворуч):</p>
            <div class="dnd-container">
                <div class="dnd-list dnd-source" id="dnd-source-${this.id}">
                    ${termsHtml}
                </div>
                <div class="dnd-list dnd-targets" id="dnd-targets-${this.id}">
                    ${dropsHtml}
                </div>
            </div>
            ` + '</div>'
        );
        return html;
    }
}


// ====================================================================
// 3. КЛАС-КОНТРОЛЕР ТЕСТУ (Quiz)
// ====================================================================

class Quiz {
    constructor(questions, maxQuestions = 10) {
        this.allQuestions = questions;
        this.maxQuestions = maxQuestions;
        this.currentQuestions = [];
        this.score = 0;
        this.maxPossibleScore = 0;
        this.userName = '';
        this.userGroup = '';
        this.currentLevel = '';
        this.answers = {}; // Збереження відповідей користувача
    }

    selectQuestions(level) {
        // 1. Фільтрація за рівнем складності
        const levelQuestions = this.allQuestions.filter(q => q.level === level);
        // 2. Перемішування та вибір 10 випадкових питань
        this.currentQuestions = Question.shuffleArray(levelQuestions)
            .slice(0, this.maxQuestions);
        // 3. Розрахунок максимального можливого балу (reduce)
        this.maxPossibleScore = this.currentQuestions.reduce((sum, q) => sum + q.points, 0);
    }
    
    start(name, group, level) {
        this.userName = name;
        this.userGroup = group;
        this.currentLevel = level;
        this.score = 0;
        this.answers = {};
        
        this.selectQuestions(level);
        this.renderHeader();
        this.renderQuiz();
    }
    
    renderHeader() {
        const headerInfo = document.querySelector('.header-info');
        const headerTitle = document.querySelector('header h1');
        headerInfo.innerHTML = `**Група:** ${this.userGroup} | **ПІБ:** ${this.userName}`;
        headerTitle.innerHTML = `ТЕМА: РОБОТА З МАСИВАМИ: МЕТОДИ ТА ІТЕРАЦІЇ (${this.currentLevel.toUpperCase()})`;
    }

    renderQuiz() {
        const questionsList = document.getElementById('questions-list');
        questionsList.innerHTML = ''; 
        
        this.currentQuestions.forEach(question => {
            questionsList.innerHTML += question.render();
        });
        
        this.setupDragAndDrop();
    }
    
    submitQuiz(event) {
        event.preventDefault();
        this.score = 0;
        
        this.currentQuestions.forEach(question => {
            const userAnswer = this.getUserAnswer(question.id, question.type); 
            if (question.checkAnswer(userAnswer)) {
                this.score += question.points;
                this.answers[question.id] = { isCorrect: true, points: question.points };
            } else {
                 this.answers[question.id] = { isCorrect: false, points: 0 };
            }
        });
        
        this.showResult();
        this.saveResult(); 
    }

    getUserAnswer(id, type) {
        const form = document.getElementById('quiz-form');
        
        switch (type) {
            case 'radio':
            case 'select':
            case 'debug':
                // Для SelectQuestion, ми не хочемо брати disabled елемент
                const singleElement = form.querySelector(`[name="q_${id}"]:checked, [name="q_${id}"]:not([disabled])`);
                return singleElement ? singleElement.value : '';
                
            case 'checkbox':
                const checked = Array.from(form.querySelectorAll(`[name="q_${id}"]:checked`));
                return checked.map(el => el.value);
                
            case 'blank':
                const blankInputs = Array.from(form.querySelectorAll(`[name^="q_${id}_"]`));
                return blankInputs.map(el => el.value);

            case 'match':
                const matches = {};
                const targetContainer = document.getElementById(`dnd-targets-${id}`);
                if (!targetContainer) return {};

                Array.from(targetContainer.children).forEach(target => {
                    const termElement = target.querySelector('.dnd-item');
                    // Значення - це data-definition цільового елемента
                    const definition = target.dataset.definition;
                    if (termElement) {
                        // Ключ - це data-term перетягнутого елемента
                        matches[termElement.dataset.term] = definition;
                    }
                });
                return matches;

            default:
                return null;
        }
    }

    showResult() {
        document.getElementById('quiz-container').style.display = 'none';
        document.getElementById('results-screen').style.display = 'block';
        
        const finalScore = document.getElementById('final-score');
        finalScore.innerHTML = `Ви набрали ${this.score} з ${this.maxPossibleScore} балів!`;
        
    }
    
    saveResult() {
        const result = { 
            name: this.userName, 
            group: this.userGroup, 
            level: this.currentLevel, 
            score: this.score, 
            maxScore: this.maxPossibleScore,
            date: new Date().toLocaleString('uk-UA')
        };
        
        let results = JSON.parse(localStorage.getItem('quizResults') || '[]');
        results.push(result);
        localStorage.setItem('quizResults', JSON.stringify(results));
        
        this.renderHistory(results);
    }
    
    renderHistory(results) {
        const historyList = document.getElementById('history-list');
        historyList.innerHTML = results.map(r => 
            `<li>[${r.date}] ${r.name} (${r.group}, ${r.level}): **${r.score}/${r.maxScore}**</li>`
        ).join('');
    }

    setupDragAndDrop() {
        const dndItems = document.querySelectorAll('.dnd-source .dnd-item');
        const dndTargets = document.querySelectorAll('.dnd-drop-target');
        
        const matchQuestions = this.currentQuestions.filter(q => q.type === 'match');
        const matchQuestionId = matchQuestions.length > 0 ? matchQuestions[0].id : null;

        dndItems.forEach(item => {
            item.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', e.target.dataset.term);
                e.target.classList.add('dragging');
            });
            item.addEventListener('dragend', (e) => {
                e.target.classList.remove('dragging');
            });
        });

        dndTargets.forEach(target => {
            target.addEventListener('dragover', (e) => {
                e.preventDefault(); // Дозволяє drop
                e.currentTarget.classList.add('drop-target');
            });

            target.addEventListener('dragleave', (e) => {
                e.currentTarget.classList.remove('drop-target');
            });

            target.addEventListener('drop', (e) => {
                e.preventDefault();
                e.currentTarget.classList.remove('drop-target');
                
                const term = e.dataTransfer.getData('text/plain');
                // Шукаємо елемент по його data-term
                const draggedItem = document.querySelector(`.dnd-item[data-term="${term}"]`);

                // Логіка повернення
                const existingItem = e.currentTarget.querySelector('.dnd-item');
                if (existingItem) {
                    if (matchQuestionId) {
                        const sourceList = document.getElementById(`dnd-source-${matchQuestionId}`);
                        if (sourceList) {
                             sourceList.appendChild(existingItem);
                        }
                    }
                }
                
                // Вставка нового елемента. CSS приховає визначення.
                e.currentTarget.appendChild(draggedItem);
            });
        });
    }
}


// ====================================================================
// 4. БАНК ПИТАНЬ ТА ІНІЦІАЛІЗАЦІЯ
// ====================================================================

/** * Створення банку питань*/
const questionBank = [ 
    // --- ПОЧАТКОВИЙ РІВЕНЬ  ---
    new RadioQuestion(1, "Який метод створює **новий** масив, застосовуючи функцію до кожного елемента?", 'beginner', ['forEach', 'map', 'filter', 'reduce'], 'map'),
    new RadioQuestion(2, "Який метод **додає** один або більше елементів у **кінець** масиву та повертає його нову довжину?", 'beginner', ['unshift', 'pop', 'push', 'splice'], 'push'),
    new CheckboxQuestion(3, "Які ключові слова використовуються для оголошення змінних у JavaScript?", 'beginner', ['var', 'val', 'let', 'const', 'array'], ['var', 'let', 'const']),
    new SelectQuestion(4, "Який оператор використовується для перевірки **рівності значення та типу** (суворе порівняння)?", 'beginner', ['=', '==', '===', '!='], '==='),
    new FillBlankQuestion(5, "Вкажіть назву методу для проходження по всіх елементах масиву, який **не повертає** нового масиву.", 'beginner', 'const arr = [1, 2]; arr.____((item) => console.log(item));', ['forEach']),
    new RadioQuestion(6, "Який метод масиву **видаляє** останній елемент і повертає його?", 'beginner', ['shift', 'pop', 'slice', 'splice'], 'pop'),
    new RadioQuestion(7, "Що виведе `typeof null`?", 'beginner', ['object', 'null', 'undefined', 'number'], 'object'),
    new CheckboxQuestion(8, "Які з цих типів даних є **примітивними**?", 'beginner', ['object', 'string', 'number', 'boolean', 'array'], ['string', 'number', 'boolean']),
    new SelectQuestion(9, "Який цикл є найкращим для ітерації по елементах масиву?", 'beginner', ['for..in', 'for', 'while', 'do..while'], 'for'),
    new RadioQuestion(10, "Як отримати довжину масиву `arr`?", 'beginner', ['arr.length()', 'arr.size', 'arr.length', 'arr.count'], 'arr.length'),
    new FillBlankQuestion(11, "Заповніть пропуск: `const arr = [1, 2]; const newArr = [0, ___arr]; // newArr = [0, 1, 2]`", 'beginner', 'const arr = [1, 2]; const newArr = [0, ___arr];', ['...']),
    new RadioQuestion(12, "Що виведе `const x = 5; console.log(x + '5')`?", 'beginner', ['10', '55', 'NaN', 'Error'], '55'),
    new SelectQuestion(13, "Який метод об'єднує два масиви?", 'beginner', ['join', 'merge', 'concat', 'push'], 'concat'),

    // --- СЕРЕДНІЙ РІВЕНЬ ---
    new RadioQuestion(14, "Який метод масиву застосовує функцію-редюсер до масиву для зведення його до одного значення?", 'intermediate', ['map', 'filter', 'reduce', 'some'], 'reduce'),
    new MatchQuestion(15, "Встановіть відповідність між методом та його функцією.", 'intermediate', [
        {term: 'Map', definition: 'Створює новий масив після обробки кожного елемента.'},
        {term: 'Filter', definition: 'Створює новий масив з елементами, що задовольняють умову.'},
        {term: 'Reduce', definition: 'Застосовує функцію для зведення масиву до одного значення.'},
    ]),
    new CheckboxQuestion(16, "Які з цих методів **змінюють вихідний масив** (мутують)?", 'intermediate', ['map', 'filter', 'push', 'sort', 'concat'], ['push', 'sort']),
    new FillBlankQuestion(17, "Заповніть пропуск для пошуку першого елемента, що задовольняє умову.", 'intermediate', 'const arr = [10, 20]; const found = arr.____((n) => n > 15); // found = 20', ['find']),
    new RadioQuestion(18, "Що виведе `const arr = [1, 2, 3]; console.log(arr.includes(2))`?", 'intermediate', ['true', 'false', 'undefined', '2'], 'true'),
    new SelectQuestion(19, "Який метод перевіряє, чи **хоча б один** елемент масиву задовольняє умову?", 'intermediate', ['every', 'some', 'find', 'includes'], 'some'),
    new RadioQuestion(20, "Який метод повертає **новий масив**, що є копією частини вихідного масиву?", 'intermediate', ['splice', 'slice', 'concat', 'pop'], 'slice'),
    new CheckboxQuestion(21, "Які параметри приймає **функція зворотного виклику** (callback) у методі `forEach`?", 'intermediate', ['element', 'index', 'array', 'length', 'result'], ['element', 'index', 'array']),
    new SelectQuestion(22, "Який метод **додає/видаляє** елементи, змінюючи вихідний масив, і може повертати видалені елементи?", 'intermediate', ['slice', 'splice', 'pop', 'push'], 'splice'),
    new FillBlankQuestion(23, "Заповніть пропуск. `const obj = {a: 1, b: 2}; const {a, ___} = obj;` (Деструктуризація)", 'intermediate', 'const obj = {a: 1, b: 2}; const {a, ___} = obj;', ['b']),
    new RadioQuestion(24, "Яке значення поверне `map` якщо callback-функція не має оператора `return`?", 'intermediate', ['порожній масив', 'оригінальний масив', 'масив з `undefined`', 'помилку'], 'масив з `undefined`'),
    new SelectQuestion(25, "Який метод використовується для ітерації по масиву без можливості перервати цикл (на відміну від звичайного `for`)?", 'intermediate', ['map', 'forEach', 'reduce', 'filter'], 'forEach'),
    
    // --- СКЛАДНИЙ РІВЕНЬ ---
    new RadioQuestion(26, "Яку роль відіграє початкове значення (`initialValue`) у методі `reduce`?", 'advanced', ['Встановлює значення першого елемента масиву.', 'Встановлює початкове значення акумулятора.', 'Визначає тип елементів, що повертаються.', 'Воно завжди є необов\'язковим.'], 'Встановлює початкове значення акумулятора.'),
    new MatchQuestion(27, "Встановіть відповідність між JS-концепцією та її описом.", 'advanced', [
        {term: 'Closure', definition: 'Функція, яка пам\'ятає свої зовнішні змінні.'},
        {term: 'Prototype', definition: 'Механізм наслідування властивостей у JS.'},
        {term: 'Callback', definition: 'Функція, передана в іншу для виконання пізніше.'},
    ]),
    new CheckboxQuestion(28, "Які з цих тверджень про **стрілкові функції** є вірними?", 'advanced', ['Не мають власного `this`.', 'Не можуть бути використані як конструктори.', 'Завжди повертають значення.', 'Можуть бути використані для створення методів об\'єктів.'], ['Не мають власного `this`.', 'Не можуть бути використані як конструктори.']),
    new SelectQuestion(29, "Який метод використовується для створення **ітератора** для масиву?", 'advanced', ['values()', 'keys()', 'entries()', 'all()'], 'entries()'),
    new FillBlankQuestion(30, "Заповніть пропуски для реалізації **наслідування** в класах ES6.", 'advanced', 'class Animal {}; class Dog ___ Animal { ___ constructor() { super(); } }', ['extends', '{']),
    new RadioQuestion(31, "Що таке **наслідування** в контексті класів ES6?", 'advanced', ['Копіювання властивостей від одного об\'єкта до іншого.', 'Механізм, що дозволяє створювати клас на основі іншого класу.', 'Оголошення змінної за допомогою `const`.', 'Перевизначення властивостей об\'єкта.'], 'Механізм, що дозволяє створювати клас на основі іншого класу.'),
    new CheckboxQuestion(32, "Які з цих методів демонструють **деструктуризацію**?", 'advanced', ['const { a } = obj;', 'function f({ b }) {}', 'const [x] = arr;', 'arr.map(() => {})'], ['const { a } = obj;', 'function f({ b }) {}', 'const [x] = arr;']),
    new SelectQuestion(33, "Що таке **callback-функція**?", 'advanced', ['Функція, яка викликається лише один раз.', 'Функція, яка повертає іншу функцію.', 'Функція, що передається як аргумент до іншої функції.', 'Функція, яка має доступ лише до глобальних змінних.'], 'Функція, що передається як аргумент до іншої функції.'),
    new RadioQuestion(34, "Для чого використовується ключове слово `static` у класі?", 'advanced', ['Для оголошення властивостей, які можуть бути змінені.', 'Для оголошення методів, які викликаються на екземплярі класу.', 'Для оголошення методів, які викликаються безпосередньо на самому класі.', 'Для заборони наслідування класу.'], 'Для оголошення методів, які викликаються безпосередньо на самому класі.'),
    new SelectQuestion(35, "Що є основним недоліком використання `var` порівняно з `let` та `const`?", 'advanced', ['Не можна змінювати його значення.', 'Область видимості обмежена функцією, а не блоком.', 'Він не підтримує примітивні типи даних.', 'Не може бути оголошений у циклі.'], 'Область видимості обмежена функцією, а не блоком.'),
];


// ====================================================================
// 5. ЛОГІКА ЗАПУСКУ
// ====================================================================

const quiz = new Quiz(questionBank);

document.addEventListener('DOMContentLoaded', () => {
    const startForm = document.getElementById('start-form');
    const quizForm = document.getElementById('quiz-form');
    const historyList = document.getElementById('history-list');

    startForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const nameInput = document.getElementById('student-name');
        const groupInput = document.getElementById('student-group');
        const levelSelect = document.getElementById('quiz-level');
        
        if (nameInput.value.trim() === '' || groupInput.value.trim() === '') {
            alert('Будь ласка, заповніть усі поля ПІБ та Група.');
            return;
        }
        
        quiz.start(nameInput.value.trim(), groupInput.value.trim(), levelSelect.value);
        
        document.getElementById('start-screen').style.display = 'none';
        document.getElementById('quiz-container').style.display = 'block';
    });

    quizForm.addEventListener('submit', (e) => quiz.submitQuiz(e));
    
    const storedResults = JSON.parse(localStorage.getItem('quizResults') || '[]');
    quiz.renderHistory(storedResults);
});
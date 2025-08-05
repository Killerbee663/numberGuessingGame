class AINumberGuessingGame {
  constructor() {
    this.attempts = 0;
    this.maxAttempts = 10;
    this.hasWon = false;
    this.previousGuess = null;
    this.guessHistory = [];
    this.randomNumber = null;
    this.apiKey = null;
    this.gamePersonality = "sarcastic";
  }

  async setupGame() {
    this.apiKey = prompt(
      "🤖 Enter your Groq API key (get one free at console.groq.com):"
    );
    if (!this.apiKey) {
      alert(
        "❌ No API key provided. The game will use pre-written responses instead of AI."
      );
      return false;
    }
    return true;
  }

  async callGroqAPI(userMessage, context = "") {
    if (!this.apiKey) {
      return this.getFallbackResponse();
    }

    try {
      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "llama-3.1-8b-instant",
            messages: [
              {
                role: "system",
                content: `You are GLOOM-9000, a sarcastic and witty AI hosting a number guessing game. The user is trying to guess a number between 1-100. Be entertaining, sarcastic, but not mean-spirited. Keep responses under 100 characters. ${context}`,
              },
              {
                role: "user",
                content: userMessage,
              },
            ],
            max_tokens: 150,
            temperature: 0.9,
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const data = await response.json();
      return data.choices[0].message.content.trim();
    } catch (error) {
      console.error("Groq API Error:", error);
      return this.getFallbackResponse();
    }
  }

  getFallbackResponse() {
    const responses = [
      "Hmm... interesting. Wrong, of course.",
      "Ah yes, the classic strategy of guessing poorly.",
      "Is that your final answer? Cute.",
      "You really thought that would work? Deliciously naive.",
      "Ha! I haven't laughed like this since Windows Vista.",
      "You're giving me hope that humanity is easy to conquer.",
      "I almost feel bad for you. Almost.",
      "You guess like a toaster with stage fright.",
      "I've seen random number generators with more skill.",
      "Another guess? Bold move, meatbag.",
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }

  generateRandomNumber() {
    let number;
    do {
      number = Math.floor(Math.random() * 100) + 1;
    } while (number === 69);
    return number;
  }

  async getDifficulty() {
    const difficultyMsg = await this.callGroqAPI(
      "Introduce the difficulty selection for the number guessing game",
      "The user needs to choose: easy (15 attempts), medium (10 attempts), or hard (5 attempts)."
    );

    let input;
    do {
      input = prompt(`🤖 ${difficultyMsg}\n\nChoose: easy, medium, or hard`);

      if (input === null) {
        this.maxAttempts = 10;
        return;
      }

      input = input.toLowerCase().trim();

      if (input === "easy") {
        this.maxAttempts = 15;
      } else if (input === "hard") {
        this.maxAttempts = 5;
      } else if (input === "medium") {
        this.maxAttempts = 10;
      } else {
        alert(`🤖 Invalid choice. Please enter easy, medium, or hard.`);
      }
    } while (!["easy", "medium", "hard"].includes(input));
  }

  async getPlayerGuess() {
    let userInput;
    let guess;

    do {
      let promptText = `🎯 Attempt ${this.attempts + 1}/${
        this.maxAttempts
      }\nGuess the number (1-100):`;

      if (this.previousGuess !== null) {
        promptText += `\n(Your last guess was: ${this.previousGuess})`;
      }

      userInput = prompt(promptText);

      if (userInput === null) {
        return null;
      }

      guess = parseInt(userInput.trim(), 10);

      if (isNaN(guess) || guess < 1 || guess > 100) {
        alert(`🤖 Please enter a valid number between 1 and 100.`);
        guess = null;
      }
    } while (guess === null);

    return guess;
  }

  async checkGuess(guess, correctNumber) {
    let resultMessage = "";

    if (guess === 69) {
      const easterEggMsg = await this.callGroqAPI(
        "The user guessed 69. Be extremely sarcastic about their immaturity and threaten to quit the game because you're done dealing with their childishness."
      );

      const continueGame = confirm(
        `🤖 ${easterEggMsg}\n\nDo you want me to continue this game or should I just give up on you now?`
      );

      if (!continueGame) {
        const quitMsg = await this.callGroqAPI(
          "The user chose to end the game after the 69 incident. Express your disappointment but not surprise."
        );
        alert(`🤖 ${quitMsg}\n\nGame Over. The number was: ${correctNumber}`);
        return "GAME_ENDED";
      }

      resultMessage += `🤖 Fine, I'll continue... but I'm watching you.\n\n`;
    }

    if (guess === correctNumber) {
      this.hasWon = true;
      const winMsg = await this.callGroqAPI(
        "The user won! They guessed the correct number!"
      );
      return `🎉 ${winMsg}`;
    }

    const currentDistance = Math.abs(guess - correctNumber);
    const previousDistance =
      this.previousGuess === null
        ? null
        : Math.abs(this.previousGuess - correctNumber);

    let proximityLevel;
    if (currentDistance <= 5) {
      proximityLevel = "really close";
    } else if (currentDistance <= 10) {
      proximityLevel = "warm";
    } else if (currentDistance <= 20) {
      proximityLevel = "lukewarm";
    } else {
      proximityLevel = "cold";
    }

    let direction = guess < correctNumber ? "higher" : "lower";
    let trend = "";
    if (previousDistance !== null) {
      if (currentDistance < previousDistance) {
        trend = "getting warmer";
      } else if (currentDistance > previousDistance) {
        trend = "getting colder";
      } else {
        trend = "same distance";
      }
    }

    const hintContext = `The user's guess was ${proximityLevel}. They need to go ${direction}. ${
      trend ? `They are ${trend} compared to their last guess.` : ""
    } ${
      this.guessHistory.includes(guess)
        ? "They've guessed this number before."
        : ""
    }`;

    const hintMsg = await this.callGroqAPI(
      `Give a hint about the guess being ${proximityLevel} and needing to go ${direction}`,
      hintContext
    );

    const attemptsLeft = this.maxAttempts - this.attempts;
    resultMessage += `🤖 ${hintMsg}\n\nAttempts remaining: ${attemptsLeft}`;

    return resultMessage;
  }

  calculateScore(attemptsUsed) {
    return Math.max(0, (this.maxAttempts - attemptsUsed + 1) * 10);
  }

  updateHighScore(score) {
    try {
      const highScore = parseInt(localStorage.getItem("highScore"), 10) || 0;
      if (score > highScore) {
        localStorage.setItem("highScore", score);
        return `🏆 New high score: ${score}!`;
      } else {
        return `🎯 Your score: ${score}\nHigh score: ${highScore}`;
      }
    } catch (error) {
      return `🎯 Your score: ${score}`;
    }
  }

  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async startGame() {
    try {
      const hasAPI = await this.setupGame();

      const welcomeMsg = await this.callGroqAPI(
        "Welcome the player to your number guessing game"
      );
      alert(`🤖 ${welcomeMsg}`);

      await this.getDifficulty();

      this.randomNumber = this.generateRandomNumber();
      this.attempts = 0;
      this.hasWon = false;
      this.previousGuess = null;
      this.guessHistory = [];

      while (this.attempts < this.maxAttempts && !this.hasWon) {
        const guess = await this.getPlayerGuess();

        if (guess === null) {
          const quitMsg = await this.callGroqAPI("The user quit the game");
          alert(`🤖 ${quitMsg}`);
          return;
        }

        this.attempts++;
        this.guessHistory.push(guess);

        const result = await this.checkGuess(guess, this.randomNumber);

        if (result === "GAME_ENDED") {
          return;
        }

        alert(result);

        if (this.hasWon) {
          const score = this.calculateScore(this.attempts);
          const scoreMsg = this.updateHighScore(score);
          alert(`🎉 You won in ${this.attempts} attempts!\n\n${scoreMsg}`);
        } else if (this.attempts === this.maxAttempts) {
          const loseMsg = await this.callGroqAPI(
            `The user lost! They used all ${this.maxAttempts} attempts. The correct number was ${this.randomNumber}.`
          );
          alert(`💀 ${loseMsg}\n\nThe number was: ${this.randomNumber}`);
        }

        this.previousGuess = guess;
      }

      const playAgainMsg = await this.callGroqAPI(
        "Ask if the user wants to play again"
      );
      const playAgain = confirm(`🤖 ${playAgainMsg}`);

      if (playAgain) {
        await this.delay(500);
        this.startGame();
      } else {
        const goodbyeMsg = await this.callGroqAPI(
          "Say goodbye to the user who doesn't want to play again"
        );
        alert(`🤖 ${goodbyeMsg}`);
      }
    } catch (error) {
      console.error("Game error:", error);
      alert("An error occurred. Check the console for details.");
    }
  }
}

const game = new AINumberGuessingGame();
game.startGame();
